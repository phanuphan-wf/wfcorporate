const number = value => Number(value || 0);
const cents = value => Math.round(number(value) * 100);

export const money = value => number(value).toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const quantity = value => number(value).toLocaleString("en-US", {
  maximumFractionDigits: 4,
});
export const reportDate = value => {
  if (!value) return "-";
  const parts = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : "-";
};

export function summarizeExhibition(customers) {
  const totals = customers.reduce((sum, customer) => {
    sum.customers += customer.hasContract ? 1 : 0;
    sum.unmatched += customer.hasContract ? 0 : 1;
    sum.qty += number(customer.qty);
    sum.volume += cents(customer.volume);
    sum.amount += cents(customer.amount);
    sum.tax += cents(customer.tax);
    sum.balance += cents(customer.balance);
    return sum;
  }, { customers: 0, unmatched: 0, qty: 0, volume: 0, amount: 0, tax: 0, balance: 0 });
  for (const key of ["volume", "amount", "tax", "balance"]) totals[key] /= 100;
  return totals;
}

export function summaryFilename(exhibitionID) {
  return `${String(exhibitionID).replace(/[^a-zA-Z0-9_-]/g, "_")}_summary_report.pdf`;
}
