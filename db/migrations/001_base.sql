-- Money is always kept in paise and quantities in thousandths, so nothing is lost to rounding.

CREATE TABLE settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL DEFAULT 'My business',
  address text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  state_code text NOT NULL DEFAULT '32',
  gst_enabled boolean NOT NULL DEFAULT false,
  gstin text NOT NULL DEFAULT '',
  invoice_prefix text NOT NULL DEFAULT 'INV',
  due_days integer NOT NULL DEFAULT 14 CHECK (due_days BETWEEN 0 AND 365),
  round_total boolean NOT NULL DEFAULT true,
  upi_id text NOT NULL DEFAULT '',
  bank_details text NOT NULL DEFAULT '',
  terms text NOT NULL DEFAULT '',
  logo text NOT NULL DEFAULT ''
);
INSERT INTO settings (id) VALUES (1);

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  state_code text NOT NULL DEFAULT '',
  gstin text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  price_paise bigint NOT NULL CHECK (price_paise >= 0),
  hsn text NOT NULL DEFAULT '',
  gst_bp integer NOT NULL DEFAULT 1800 CHECK (gst_bp BETWEEN 0 AND 10000),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One running number for every financial year
CREATE TABLE invoice_counters (
  financial_year text PRIMARY KEY,
  last integer NOT NULL
);

CREATE TABLE invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number text UNIQUE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'cancelled')),
  customer_id uuid NOT NULL REFERENCES customers(id),
  issue_date date NOT NULL,
  due_date date NOT NULL,
  gst_enabled boolean NOT NULL,
  place_of_supply text NOT NULL DEFAULT '',
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  subtotal_paise bigint NOT NULL,
  taxable_paise bigint NOT NULL,
  cgst_paise bigint NOT NULL DEFAULT 0,
  sgst_paise bigint NOT NULL DEFAULT 0,
  igst_paise bigint NOT NULL DEFAULT 0,
  round_off_paise bigint NOT NULL DEFAULT 0,
  total_paise bigint NOT NULL CHECK (total_paise >= 0),
  notes text NOT NULL DEFAULT '',
  terms text NOT NULL DEFAULT '',
  -- Names and addresses as they were on the day of issue
  seller jsonb,
  buyer jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (due_date >= issue_date),
  CHECK ((status = 'draft') = (number IS NULL))
);
CREATE INDEX invoices_customer ON invoices (customer_id);
CREATE INDEX invoices_date ON invoices (issue_date);

CREATE TABLE invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  position integer NOT NULL,
  name text NOT NULL,
  hsn text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  qty_milli bigint NOT NULL CHECK (qty_milli > 0),
  rate_paise bigint NOT NULL CHECK (rate_paise >= 0),
  gst_bp integer NOT NULL DEFAULT 0,
  amount_paise bigint NOT NULL,
  taxable_paise bigint NOT NULL,
  tax_paise bigint NOT NULL
);
CREATE INDEX invoice_items_invoice ON invoice_items (invoice_id);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id),
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  paid_on date NOT NULL,
  method text NOT NULL,
  reference text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_invoice ON payments (invoice_id);

CREATE TABLE expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  spent_on date NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  method text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Trips. The ids are text because older trips keep theirs.
CREATE TABLE trips (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  location text NOT NULL DEFAULT '',
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE trip_participants (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  trip_id text NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trip_id, id)
);
CREATE UNIQUE INDEX trip_participants_name ON trip_participants (trip_id, lower(name));
CREATE TABLE trip_expenses (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  trip_id text NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  paid_by text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  expense_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (trip_id, paid_by) REFERENCES trip_participants (trip_id, id)
);
CREATE INDEX trip_expenses_trip ON trip_expenses (trip_id);
CREATE TABLE trip_expense_shares (
  expense_id text NOT NULL REFERENCES trip_expenses(id) ON DELETE CASCADE,
  participant_id text NOT NULL REFERENCES trip_participants(id),
  share_paise bigint NOT NULL CHECK (share_paise >= 0),
  PRIMARY KEY (expense_id, participant_id)
);
CREATE TABLE trip_settlements (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  trip_id text NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  from_id text NOT NULL REFERENCES trip_participants(id),
  to_id text NOT NULL REFERENCES trip_participants(id),
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  paid_on date NOT NULL,
  method text NOT NULL DEFAULT 'Other',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_id <> to_id)
);

-- What is paid and what is open is always counted from the payments, never stored twice.
CREATE VIEW invoice_list AS
SELECT i.*, c.name AS customer_name, p.paid_paise, i.total_paise - p.paid_paise AS balance_paise,
  CASE
    WHEN i.status <> 'issued' THEN i.status
    WHEN i.total_paise <= p.paid_paise THEN 'paid'
    WHEN i.due_date < (now() AT TIME ZONE 'Asia/Kolkata')::date THEN 'overdue'
    WHEN p.paid_paise > 0 THEN 'partial'
    ELSE 'sent'
  END AS state
FROM invoices i
JOIN customers c ON c.id = i.customer_id
CROSS JOIN LATERAL (SELECT COALESCE(SUM(amount_paise), 0)::bigint AS paid_paise FROM payments WHERE invoice_id = i.id) p;
