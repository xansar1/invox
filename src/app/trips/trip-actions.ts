
"use server";

import db from "@/lib/database";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

export async function createTrip(input: {
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  participants: string[];
}) {
  try {
    const name = input.name.trim();
    const location = input.location.trim();

    const participants = [
      ...new Set(
        input.participants
          .map((person) => person.trim())
          .filter(Boolean)
      ),
    ];

    if (name.length < 2) {
      throw new Error("Enter a valid trip name.");
    }

    if (!participants.length) {
      throw new Error("Add at least one participant.");
    }

    if (
      !input.startDate ||
      !input.endDate ||
      input.endDate < input.startDate
    ) {
      throw new Error("Check your trip dates.");
    }

    const activeTrip = db.prepare(`
      SELECT id FROM trips WHERE status = 'active' LIMIT 1
    `).get();

    if (activeTrip) {
      throw new Error("Finish your current trip before creating another.");
    }

    const tripId = randomUUID();

    const save = db.transaction(() => {
      db.prepare(`
        INSERT INTO trips (
          id, name, location, start_date, end_date, status
        )
        VALUES (?, ?, ?, ?, ?, 'active')
      `).run(
        tripId,
        name,
        location || null,
        input.startDate,
        input.endDate
      );

      const insertParticipant = db.prepare(`
        INSERT INTO trip_participants (id, trip_id, name)
        VALUES (?, ?, ?)
      `);

      participants.forEach((person) => {
        insertParticipant.run(
          randomUUID(),
          tripId,
          person
        );
      });
    });

    save();

    revalidatePath("/trips");
    revalidatePath("/trips/history");

    return {
      success: true,
      tripId,
      message: "New trip created successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to create trip.",
    };
  }
}

export async function finishTrip(tripId: string) {
  try {
    const trip = db.prepare(`
      SELECT id, status FROM trips WHERE id = ?
    `).get(tripId) as
      { id: string; status: string } | undefined;

    if (!trip || trip.status !== "active") {
      throw new Error("Active trip not found.");
    }

    const expenseCount = db.prepare(`
      SELECT COUNT(*) AS total
      FROM trip_expenses
      WHERE trip_id = ?
    `).get(tripId) as { total: number };

    if (expenseCount.total === 0) {
      throw new Error("Add at least one expense before finishing.");
    }

    db.prepare(`
      UPDATE trips
      SET status = 'completed',
          completed_at = ?
      WHERE id = ? AND status = 'active'
    `).run(new Date().toISOString(), tripId);

    revalidatePath("/trips");
    revalidatePath("/trips/history");
    revalidatePath(`/trips/history/${tripId}`);

    return {
      success: true,
      message: "Trip completed successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to finish trip.",
    };
  }
}

