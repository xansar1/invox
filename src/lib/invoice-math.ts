export type Line = { qtyMilli: number; ratePaise: number; gstBp: number };

export type Totals = {
  lines: { amount: number; taxable: number; tax: number }[];
  subtotal: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  total: number;
};

/**
 * All sums of an invoice, in paise. The form and the server use the same function.
 * The discount is spread over the lines by their size, because each line can have its own GST rate.
 */
export function calculate(lines: Line[], options: { discount: number; gst: boolean; sameState: boolean; round: boolean }): Totals {
  const amounts = lines.map((line) => Math.round((line.qtyMilli * line.ratePaise) / 1000));
  const subtotal = amounts.reduce((a, b) => a + b, 0);
  const discount = Math.min(options.discount, subtotal);

  let before = 0, given = 0, cgst = 0, sgst = 0, igst = 0;
  const parts = lines.map((line, n) => {
    before += amounts[n];
    // Counting from the start keeps the parts adding up to exactly the whole discount.
    const upToHere = subtotal ? Math.round((discount * before) / subtotal) : 0;
    const taxable = amounts[n] - (upToHere - given);
    given = upToHere;
    let tax = 0;
    if (options.gst && options.sameState) {
      const half = Math.round((taxable * line.gstBp) / 20_000);
      cgst += half;
      sgst += half;
      tax = half * 2;
    } else if (options.gst) {
      tax = Math.round((taxable * line.gstBp) / 10_000);
      igst += tax;
    }
    return { amount: amounts[n], taxable, tax };
  });

  const exact = subtotal - discount + cgst + sgst + igst;
  const total = options.round ? Math.round(exact / 100) * 100 : exact;
  return { lines: parts, subtotal, discount, taxable: subtotal - discount, cgst, sgst, igst, roundOff: total - exact, total };
}
