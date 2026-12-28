import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { InputError, type Result } from "./form";
import { requireOwner } from "./session";

/** Every server action runs through here: first the login, then the work, then a clear answer. */
export async function act(work: () => Promise<{ ok?: string; to?: string } | void>): Promise<Result> {
  await requireOwner();
  let done: { ok?: string; to?: string } | void;
  try {
    done = await work();
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    console.error(error);
    return { error: "This could not be saved. Please try again." };
  }
  revalidatePath("/", "layout");
  if (done?.to) redirect(done.to);
  return { ok: done?.ok || "Saved." };
}
