import assert from "node:assert/strict";
import { test } from "node:test";

import { addDays, financialYear, validDate } from "../src/lib/dates";
import { validGstin } from "../src/lib/gst";
import { calculate } from "../src/lib/invoice-math";
import { inWords, money, toMilli, toPaise } from "../src/lib/money";
import { split, transfers } from "../src/lib/trip-math";

test("amounts", () => {
  assert.equal(toPaise("1,234.5"), 123450);
  assert.equal(toPaise("0.29"), 29);
  for (const bad of ["", "-1", "1.234", "abc", "1e5", "."]) assert.equal(toPaise(bad), null, bad);
  assert.equal(toMilli("2.125"), 2125);
  assert.equal(money(12345678), "₹1,23,456.78");
  assert.equal(money(-50), "-₹0.50");
});

test("amount in words", () => {
  assert.equal(inWords(0), "Rupees Zero Only");
  assert.equal(inWords(12345678), "Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six and Seventy Eight Paise Only");
  assert.equal(inWords(1_00_00_000_00), "Rupees One Crore Only");
  assert.equal(inWords(11_000_00), "Rupees Eleven Thousand Only");
});

test("GST inside one state is halved into CGST and SGST", () => {
  const r = calculate([{ qtyMilli: 1000, ratePaise: 10000_00, gstBp: 1800 }], { discount: 0, gst: true, sameState: true, round: true });
  assert.deepEqual([r.cgst, r.sgst, r.igst, r.total], [900_00, 900_00, 0, 11800_00]);
});

test("GST to another state is IGST", () => {
  const r = calculate([{ qtyMilli: 2500, ratePaise: 99_99, gstBp: 500 }], { discount: 0, gst: true, sameState: false, round: false });
  assert.deepEqual([r.subtotal, r.igst, r.cgst, r.total], [24998, 1250, 0, 26248]);
});

test("a discount lowers the tax, line by line", () => {
  const r = calculate([{ qtyMilli: 1000, ratePaise: 1000_00, gstBp: 1800 }, { qtyMilli: 1000, ratePaise: 1000_00, gstBp: 500 }], { discount: 200_00, gst: true, sameState: false, round: false });
  assert.deepEqual([r.taxable, r.igst, r.total], [1800_00, 162_00 + 45_00, 2007_00]);
});

test("sums always fit together", () => {
  for (let n = 0; n < 3000; n++) {
    const lines = Array.from({ length: 1 + (n % 7) }, (_, k) => ({ qtyMilli: 1 + ((n * 7919 + k * 104729) % 9000), ratePaise: (n * 31 + k * 977) % 500000, gstBp: [0, 25, 300, 500, 1800, 4000][(n + k) % 6] }));
    const r = calculate(lines, { discount: (n * 13) % 40000, gst: n % 3 > 0, sameState: n % 2 > 0, round: n % 5 > 0 });
    assert.equal(r.lines.reduce((a, l) => a + l.taxable, 0), r.taxable);
    assert.equal(r.lines.reduce((a, l) => a + l.tax, 0), r.cgst + r.sgst + r.igst);
    assert.equal(r.taxable + r.cgst + r.sgst + r.igst + r.roundOff, r.total);
    assert.ok(r.lines.every((l) => l.taxable >= 0) && Math.abs(r.roundOff) <= 50 && r.total >= 0);
  }
});

test("GST numbers", () => {
  assert.ok(validGstin("27AAPFU0939F1ZV"));
  for (const bad of ["27AAPFU0939F1ZW", "28AAPFU0939F1ZV", "27AAPFU0939F1Z", "", "27aapfu0939f1zv"]) assert.ok(!validGstin(bad), bad);
});

test("dates", () => {
  assert.equal(financialYear("2027-03-31").label, "26-27");
  assert.equal(financialYear("2027-04-01").label, "27-28");
  assert.equal(addDays("2026-12-29", 14), "2027-01-12");
  assert.ok(validDate("2028-02-29") && !validDate("2027-02-29") && !validDate("29/12/2026"));
});

test("trips", () => {
  assert.deepEqual(split(10000, 3), [3334, 3333, 3333]);
  const person = (id: string, net: number) => ({ id, name: id, paid: 0, share: 0, sent: 0, received: 0, net });
  const plan = transfers([person("a", 6666), person("b", -3333), person("c", -3333)]);
  assert.equal(plan.reduce((sum, t) => sum + t.amount, 0), 6666);
  assert.deepEqual(transfers([person("a", 0)]), []);
});
