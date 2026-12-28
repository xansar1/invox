import { betterAuth, type BetterAuthOptions } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { pool } from "./db";

/** INVOX has one owner. The account is made with `npm run setup`, so nobody can sign up on the website. */
export const authOptions = (allowSignUp = false) =>
  ({
    database: pool(),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined),
    trustedOrigins: process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : [],
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, minPasswordLength: 10 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    // Kept in the database, because every request on Vercel may reach another server.
    rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database" as const, customRules: { "/sign-in/email": { window: 300, max: 8 } } },
    plugins: [nextCookies()],
  }) satisfies BetterAuthOptions;

const make = () => betterAuth(authOptions());
let instance: ReturnType<typeof make> | undefined;
export const auth = () => (instance ??= make());
