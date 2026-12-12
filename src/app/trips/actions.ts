
"use server";

import db from "@/lib/database";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

type ExpenseInput = {
  tripId: string;
  category: string;
  amount: string;
  description: string;
  payerId: string;
  participantIds: string[];
  expenseDate: string;
};

type UpdateExpenseInput = ExpenseInput & {
  expenseId: string;
};

function toPaise(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error("Enter a valid amount.");
  }

  const [rupees, fraction = ""] = value.split(".");
  const paise =
    Number(rupees) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new Error("Invalid expense amount.");
  }

  return paise;
}

function validateDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Select a valid expense date.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("Invalid calendar date.");
  }

  return value;
}

function validateExpenseParticipants(
  tripId: string,
  payerId: string,
  participantIds: string[]
) {
  const uniqueIds = [...new Set(participantIds)];

  if (!uniqueIds.length) {
    throw new Error("Select at least one participant.");
  }

  if (!uniqueIds.includes(payerId)) {
    throw new Error("The payer must be included in the split.");
  }

  const placeholders = uniqueIds.map(() => "?").join(",");

  const participants = db.prepare(`
    SELECT id FROM trip_participants
    WHERE trip_id = ?
    AND id IN (${placeholders})
  `).all(tripId, ...uniqueIds) as { id: string }[];

  if (participants.length !== uniqueIds.length) {
    throw new Error("Invalid trip participants.");
  }

  return uniqueIds;
}

function insertExpenseShares(
  expenseId: string,
  participantIds: string[],
  amountPaise: number
) {
  const baseShare = Math.floor(
    amountPaise / participantIds.length
  );

  const remainder = amountPaise % participantIds.length;

  const insertShare = db.prepare(`
    INSERT INTO trip_expense_shares (
      id,
      expense_id,
      participant_id,
      share_paise
    )
    VALUES (?, ?, ?, ?)
  `);

  participantIds.forEach((participantId, index) => {
    insertShare.run(
      randomUUID(),
      expenseId,
      participantId,
      baseShare + (index < remainder ? 1 : 0)
    );
  });
}

// ADD EXPENSE

export async function addTripExpense(input: ExpenseInput) {
  try {
    const amountPaise = toPaise(input.amount);
    const expenseDate = validateDate(input.expenseDate);
    const category = input.category.trim();

    if (!category || category.length > 60) {
      throw new Error("Enter a valid expense category.");
    }

    const trip = db.prepare(`
      SELECT id FROM trips
      WHERE id = ? AND status = 'active'
    `).get(input.tripId);

    if (!trip) {
      throw new Error("Active trip not found.");
    }

    const participantIds = validateExpenseParticipants(
      input.tripId,
      input.payerId,
      input.participantIds
    );

    const expenseId = randomUUID();

    const saveExpense = db.transaction(() => {
      db.prepare(`
        INSERT INTO trip_expenses (
          id,
          trip_id,
          paid_by,
          category,
          description,
          amount_paise,
          expense_date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        expenseId,
        input.tripId,
        input.payerId,
        category,
        input.description.trim(),
        amountPaise,
        expenseDate
      );

      insertExpenseShares(
        expenseId,
        participantIds,
        amountPaise
      );
    });

    saveExpense();

    revalidatePath("/trips");

    return {
      success: true,
      expenseId,
      message: "Expense saved successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to save expense.",
    };
  }
}

// UPDATE EXPENSE

export async function updateTripExpense(
  input: UpdateExpenseInput
) {
  try {
    const amountPaise = toPaise(input.amount);
    const expenseDate = validateDate(input.expenseDate);
    const category = input.category.trim();

    if (!category || category.length > 60) {
      throw new Error("Enter a valid expense category.");
    }

    const trip = db.prepare(`
      SELECT id FROM trips
      WHERE id = ? AND status = 'active'
    `).get(input.tripId);

    if (!trip) {
      throw new Error("Active trip not found.");
    }

    const existing = db.prepare(`
      SELECT id FROM trip_expenses
      WHERE id = ? AND trip_id = ?
    `).get(input.expenseId, input.tripId);

    if (!existing) {
      throw new Error("Expense not found.");
    }

    const participantIds = validateExpenseParticipants(
      input.tripId,
      input.payerId,
      input.participantIds
    );

    const updateExpense = db.transaction(() => {
      db.prepare(`
        UPDATE trip_expenses
        SET
          paid_by = ?,
          category = ?,
          description = ?,
          amount_paise = ?,
          expense_date = ?
        WHERE id = ? AND trip_id = ?
      `).run(
        input.payerId,
        category,
        input.description.trim(),
        amountPaise,
        expenseDate,
        input.expenseId,
        input.tripId
      );

      // Remove old shares and calculate new shares.
      db.prepare(`
        DELETE FROM trip_expense_shares
        WHERE expense_id = ?
      `).run(input.expenseId);

      insertExpenseShares(
        input.expenseId,
        participantIds,
        amountPaise
      );
    });

    updateExpense();

    revalidatePath("/trips");

    return {
      success: true,
      message: "Expense updated successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to update expense.",
    };
  }
}

// DELETE EXPENSE

export async function deleteTripExpense(
  tripId: string,
  expenseId: string
) {
  try {
    const trip = db.prepare(`
      SELECT id FROM trips
      WHERE id = ? AND status = 'active'
    `).get(tripId);

    if (!trip) {
      throw new Error("Active trip not found.");
    }

    const expense = db.prepare(`
      SELECT id FROM trip_expenses
      WHERE id = ? AND trip_id = ?
    `).get(expenseId, tripId);

    if (!expense) {
      throw new Error("Expense not found.");
    }

    const removeExpense = db.transaction(() => {
      db.prepare(`
        DELETE FROM trip_expense_shares
        WHERE expense_id = ?
      `).run(expenseId);

      db.prepare(`
        DELETE FROM trip_expenses
        WHERE id = ? AND trip_id = ?
      `).run(expenseId, tripId);
    });

    removeExpense();

    revalidatePath("/trips");

    return {
      success: true,
      message: "Expense deleted successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to delete expense.",
    };
  }
}

// ADD PARTICIPANT

export async function addTripParticipant(
  tripId: string,
  name: string
) {
  try {
    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new Error("Name must contain 2–80 characters.");
    }

    const trip = db.prepare(`
      SELECT id FROM trips
      WHERE id = ? AND status = 'active'
    `).get(tripId);

    if (!trip) {
      throw new Error("Active trip not found.");
    }

    const existing = db.prepare(`
      SELECT id FROM trip_participants
      WHERE trip_id = ?
      AND lower(name) = lower(?)
    `).get(tripId, cleanName);

    if (existing) {
      throw new Error("This participant already exists.");
    }

    const id = randomUUID();

    db.prepare(`
      INSERT INTO trip_participants (id, trip_id, name)
      VALUES (?, ?, ?)
    `).run(id, tripId, cleanName);

    revalidatePath("/trips");

    return {
      success: true,
      message: `${cleanName} added.`,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to add participant.",
    };
  }
}

// REMOVE PARTICIPANT

export async function removeTripParticipant(
  tripId: string,
  participantId: string
) {
  try {
    const trip = db.prepare(`
      SELECT id FROM trips
      WHERE id = ? AND status = 'active'
    `).get(tripId);

    if (!trip) {
      throw new Error("Active trip not found.");
    }

    const participant = db.prepare(`
      SELECT id, name FROM trip_participants
      WHERE id = ? AND trip_id = ?
    `).get(participantId, tripId) as
      { id: string; name: string } | undefined;

    if (!participant) {
      throw new Error("Participant not found.");
    }

    const usage = db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM trip_expenses
         WHERE trip_id = ? AND paid_by = ?) +
        (SELECT COUNT(*)
         FROM trip_expense_shares s
         JOIN trip_expenses e ON e.id = s.expense_id
         WHERE e.trip_id = ? AND s.participant_id = ?) AS total
    `).get(
      tripId,
      participantId,
      tripId,
      participantId
    ) as { total: number };

    if (usage.total > 0) {
      throw new Error(
        "This participant has existing expenses. Keep their records intact."
      );
    }

    db.prepare(`
      DELETE FROM trip_participants
      WHERE id = ? AND trip_id = ?
    `).run(participantId, tripId);

    revalidatePath("/trips");

    return {
      success: true,
      message: `${participant.name} removed successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to remove participant.",
    };
  }
}


// ==========================================
// FINISH TRIP
// ==========================================

export async function finishTrip(tripId: string) {
  try {
    const finish = db.transaction(() => {
      const trip = db.prepare(`
        SELECT id, status FROM trips
        WHERE id = ?
      `).get(tripId) as
        { id: string; status: string } | undefined;

      if (!trip) {
        throw new Error("Trip not found.");
      }

      if (trip.status !== "active") {
        throw new Error("This trip is already completed.");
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
    });

    finish();

    revalidatePath("/trips");
    revalidatePath("/trips/history");
    revalidatePath("/");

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


// ==========================================
// GET CURRENT PARTICIPANT BALANCES
// ==========================================

function getTripBalances(tripId: string) {
  return db.prepare(`
    SELECT
      p.id,
      p.name,

      COALESCE((
        SELECT SUM(e.amount_paise)
        FROM trip_expenses e
        WHERE e.trip_id = p.trip_id
        AND e.paid_by = p.id
      ), 0)

      -

      COALESCE((
        SELECT SUM(s.share_paise)
        FROM trip_expense_shares s
        JOIN trip_expenses e
          ON e.id = s.expense_id
        WHERE e.trip_id = p.trip_id
        AND s.participant_id = p.id
      ), 0)

      +

      COALESCE((
        SELECT SUM(st.amount_paise)
        FROM trip_settlements st
        WHERE st.trip_id = p.trip_id
        AND st.from_participant_id = p.id
      ), 0)

      -

      COALESCE((
        SELECT SUM(st.amount_paise)
        FROM trip_settlements st
        WHERE st.trip_id = p.trip_id
        AND st.to_participant_id = p.id
      ), 0)

      AS balance_paise

    FROM trip_participants p
    WHERE p.trip_id = ?
    ORDER BY p.name
  `).all(tripId) as {
    id: string;
    name: string;
    balance_paise: number;
  }[];
}


// ==========================================
// RECORD SETTLEMENT PAYMENT
// ==========================================

type SettlementInput = {
  tripId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: string;
  paymentDate: string;
  paymentMethod?: string;
  notes?: string;
};

export async function recordTripSettlement(
  input: SettlementInput
) {
  try {
    const amountPaise = toPaise(input.amount);
    const paymentDate = validateDate(input.paymentDate);
    const notes = input.notes?.trim() ?? "";

    if (notes.length > 500) {
      throw new Error("Notes must be 500 characters or fewer.");
    }

    const paymentMethods = [
      "Cash",
      "UPI",
      "Bank Transfer",
      "Other",
    ];

    const method = input.paymentMethod || "Other";

    if (!paymentMethods.includes(method)) {
      throw new Error("Invalid payment method.");
    }

    if (
      input.fromParticipantId ===
      input.toParticipantId
    ) {
      throw new Error("Sender and receiver cannot be the same.");
    }

    const saveSettlement = db.transaction(() => {
      const trip = db.prepare(`
        SELECT id FROM trips
        WHERE id = ? AND status = 'completed'
      `).get(input.tripId);

      if (!trip) {
        throw new Error("Completed trip not found.");
      }

      const duplicate = db.prepare(`
        SELECT id
        FROM trip_settlements
        WHERE trip_id = ?
          AND from_participant_id = ?
          AND to_participant_id = ?
          AND amount_paise = ?
          AND payment_date = ?
          AND payment_method = ?
          AND COALESCE(notes, '') = ?
        LIMIT 1
      `).get(
        input.tripId,
        input.fromParticipantId,
        input.toParticipantId,
        amountPaise,
        paymentDate,
        method,
        notes
      );

      if (duplicate) {
        throw new Error("This settlement has already been recorded.");
      }

      const balances = getTripBalances(input.tripId);

      const sender = balances.find(
        p => p.id === input.fromParticipantId
      );

      const receiver = balances.find(
        p => p.id === input.toParticipantId
      );

      if (!sender || !receiver) {
        throw new Error("Invalid trip participants.");
      }

      if (sender.balance_paise >= 0) {
        throw new Error(
          "This participant does not owe money."
        );
      }

      if (receiver.balance_paise <= 0) {
        throw new Error(
          "This participant is not owed money."
        );
      }

      const maximumPayment = Math.min(
        -sender.balance_paise,
        receiver.balance_paise
      );

      if (amountPaise > maximumPayment) {
        throw new Error(
          "Payment exceeds the outstanding balance."
        );
      }

      db.prepare(`
        INSERT INTO trip_settlements (
          id,
          trip_id,
          from_participant_id,
          to_participant_id,
          amount_paise,
          payment_date,
          payment_method,
          notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        randomUUID(),
        input.tripId,
        input.fromParticipantId,
        input.toParticipantId,
        amountPaise,
        paymentDate,
        method,
        notes || null
      );
    });

    saveSettlement();

    revalidatePath("/trips");
    revalidatePath("/trips/history");
    revalidatePath(`/trips/history/${input.tripId}`);

    return {
      success: true,
      message: "Settlement payment recorded.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to record settlement.",
    };
  }
}
