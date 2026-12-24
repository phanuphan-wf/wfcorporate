import { summarizeExhibition, summaryFilename, reportDate } from "./summaryValues";

test("summarizes grouped customers without counting their multiple payments again", () => {
  const totals = summarizeExhibition([
    { hasContract: true, qty: 2.5, volume: 1000, amount: 700, tax: 30, balance: 270,
      payments: [{ amount: 350 }, { amount: 350 }] },
    { hasContract: true, qty: 1, volume: 200, amount: 0, tax: 0, balance: 200, payments: [] },
    { hasContract: false, qty: 0, volume: 0, amount: 20, tax: 0, balance: -20 },
  ]);
  expect(totals).toEqual({
    customers: 2, unmatched: 1, qty: 3.5, volume: 1200, amount: 720, tax: 30, balance: 450,
  });
});

test("preserves cents, negative balances, and zero totals", () => {
  expect(summarizeExhibition([
    { hasContract: true, amount: 0.1, balance: -0.1 },
    { hasContract: true, amount: 0.2, balance: -0.2 },
  ])).toMatchObject({ amount: 0.3, balance: -0.3 });
  expect(summarizeExhibition([])).toEqual({
    customers: 0, unmatched: 0, qty: 0, volume: 0, amount: 0, tax: 0, balance: 0,
  });
});

test("uses exhibition filename and date without timezone conversion", () => {
  expect(summaryFilename("i425")).toBe("i425_summary_report.pdf");
  expect(reportDate("2025-09-08T00:00:00")).toBe("08/09/2025");
  expect(reportDate(null)).toBe("-");
});
