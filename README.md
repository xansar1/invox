# INVOX

Invoices with GST, payments, expenses, reports and shared trip costs, for one owner.

Next.js 16, Postgres, Better Auth, Tailwind CSS 4, React PDF.

## Start

Needs Node.js 22.12 or newer and a Postgres database, for example a free one from Neon.

```bash
npm install
cp .env.example .env.local
npm run setup
npm run dev
```

Fill in `.env.local` before `npm run setup`. The setup makes the tables and asks for the email and password of the owner. Run it again to set a new password. Nobody can sign up on the website.

## Online on Vercel

1. Import the repository in Vercel.
2. Add `DATABASE_URL` and `BETTER_AUTH_SECRET` under Environment Variables. Add `BETTER_AUTH_URL` with the full address when you use your own domain.
3. Deploy. The tables are brought up to date before each build.

The owner's account lives in the database. When `.env.local` names the same database, `npm run setup` on your computer makes the account for the website too.

## Trips of the first version

They were kept in `data/invox.db`. `npm run import:trips` copies them. The old file is only read, and running it again adds nothing twice.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site on this computer |
| `npm test` | Checks the sums for GST, discounts, dates and trips |
| `npm run typecheck`, `npm run lint` | Check the code |
| `npm run db:migrate` | Brings the tables up to date |

## How it counts

- Money is kept in paise and quantities in thousandths, never as fractions.
- The server works out every sum again. The form uses the same function (`src/lib/invoice-math.ts`).
- An invoice gets its number when it is issued: `INV/26-27/001`. The number starts again on 1 April. An issued invoice cannot be changed, only cancelled and copied.
- Your state and the place of supply decide between CGST with SGST and IGST.

Not included: credit notes, e-invoices (IRN), reverse charge, export invoices, and filing of returns.
