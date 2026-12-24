import { summarizeExhibition, money, quantity } from "./summaryValues";

export default function SummaryReport({ customers, loading, error, onRetry }) {
  if (loading) return <p className="mt-6 text-gray-500" role="status">Loading summary report…</p>;
  if (error) return (
    <div className="mt-6 p-4 border border-red-200 rounded text-red-600" role="alert">
      {error} <button className="underline ml-2" onClick={onRetry}>Retry</button>
    </div>
  );
  if (!customers) return null;

  const totals = summarizeExhibition(customers);
  const metrics = [
    ["Customers", quantity(totals.customers)],
    ["Booths sold", quantity(totals.qty)],
    ["Total sales", money(totals.volume)],
    ["Recorded payments", money(totals.amount)],
    ["Withholding tax", money(totals.tax)],
    ["Outstanding balance", money(totals.balance)],
  ];

  return (
    <section className="mt-6" aria-label="Exhibition Summary Report">
      <h2 className="text-lg font-semibold mb-3">Exhibition Summary</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="border border-zinc-200 bg-white rounded-md p-4">
            <div className="text-sm text-gray-500">{label}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">{value}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-500">
        Recorded payments exclude withholding tax and may include cheques not yet cleared.
        Outstanding balance = total sales − recorded payments − withholding tax.
      </p>
      {totals.unmatched > 0 && (
        <p className="mt-2 text-sm text-amber-700">
          {totals.unmatched} customer(s) with payments but no booth contract in this exhibition are included in the financial totals.
        </p>
      )}
      {!customers.length && <p className="mt-3 text-gray-500">No information found.</p>}
    </section>
  );
}
