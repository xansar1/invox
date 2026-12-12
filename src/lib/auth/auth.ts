
import { betterAuth } from "better-auth";
import db from "../database";

export const auth = betterAuth({
  database: db,

  emailAndPassword: {
    enabled: true,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});
