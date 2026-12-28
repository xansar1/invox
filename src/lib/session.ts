import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "./auth";

const session = cache(async () => auth().api.getSession({ headers: await headers() }));

/** Call this first in every page, action and route. Without a login it goes to the login page. */
export async function requireOwner() {
  const found = await session();
  if (!found) redirect("/login");
  return found.user;
}
