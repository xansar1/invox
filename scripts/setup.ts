import "./env";

import { createInterface } from "node:readline/promises";

import { betterAuth } from "better-auth";

import { authOptions } from "../src/lib/auth";
import { one, pool, rows } from "../src/lib/db";
import { migrate } from "./migrate";

/** Makes the owner's account, or gives it a new password. */
await migrate();

const terminal = createInterface({ input: process.stdin, output: process.stdout });
const lines = terminal[Symbol.asyncIterator]();
const ask = async (question: string) => { process.stdout.write(question); return String((await lines.next()).value ?? "").trim(); };

const owner = await one<{ id: string; email: string }>('SELECT id, email FROM "user" LIMIT 1');
const context = await betterAuth(authOptions(true)).$context;
let email = owner?.email;
if (owner) console.log(`The account ${owner.email} exists. Choose a new password for it.`);
else email = (await ask("Your email: ")).toLowerCase();
const password = await ask("Password (at least 10 characters): ");
terminal.close();

if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("This is not an email address.");
if (password.length < 10) throw new Error("The password is too short.");

if (owner) {
  await context.internalAdapter.updatePassword(owner.id, await context.password.hash(password));
  await rows('DELETE FROM "session"');
  console.log("The password is changed. Every device has to log in again.");
} else {
  await betterAuth(authOptions(true)).api.signUpEmail({ body: { email, password, name: "Owner" } });
  await rows('DELETE FROM "session"');
  console.log(`Done. Log in with ${email}.`);
}
await pool().end();
