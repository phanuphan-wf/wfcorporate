import { isItLead } from "../../../../config/itPageAccess";
import React, { useEffect, useState } from "react";
import Axios from "axios";
import { NumericFormat } from "react-number-format";
import { Navigate } from "react-router-dom";
import { MdOutlineEdit, MdDeleteOutline, MdUndo, MdClose } from "react-icons/md";
import { useAuth } from "../../../hook/useAuth";
import useHeader from "../../../hook/useHeader";
import { canManageAdsBudget } from "./adsBudgetAccess";
import { availableMedia, changesFor, defaultExhibitionId, formatCents, keyOf, loadRows, makeRow, rowCents, sumCampaigns, toCents } from "./adsBudgetValues";

const field = "w-full min-w-0 rounded-md border border-zinc-300 bg-white px-3 py-2 disabled:bg-zinc-50 disabled:text-zinc-600";
const panel = "rounded-lg border border-zinc-300 bg-white p-4";
const btn = "btn-gray px-3 py-1 disabled:opacity-50";
const rowAction = "p-1.5 rounded hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:opacity-40 disabled:cursor-not-allowed";
const api = process.env.REACT_APP_API_URI + "/api/adsBudget";
const blankRow = () => ({ ads: "", budget: "", campaigns: [], editing: true });
const initialRows = data => { const existing = loadRows(data); return existing.length ? existing : [blankRow()]; };
const errorText = error => typeof error?.response?.data === "string" ? error.response.data : error?.response?.data?.title || "Unable to complete the request. Please try again.";

function BudgetInput({ onBudgetChange, disabled, ...props }) {
  return <NumericFormat
    {...props}
    disabled={disabled}
    thousandSeparator=","
    decimalScale={2}
    fixedDecimalScale={disabled}
    allowNegative={false}
    valueIsNumericString
    inputMode="decimal"
    placeholder="0.00"
    onValueChange={({ value }, source) => {
      if (source.source === "event") onBudgetChange(value);
    }}
  />;
}

function BudgetEditor() {
  const bearer = useHeader();
  const [exhibitions, setExhibitions] = useState([]);
  const [exid, setExid] = useState("");
  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const dirty = rows.some(r => (!r.existing && !!r.ads) || r.changed || r.deleted);
  const total = rows.reduce((sum, row) => sum + rowCents(row), 0);
  const options = { headers: { Authorization: "Bearer " + bearer } };

  useEffect(() => {
    let active = true;
    if (!bearer) return;
    setLoadingList(true);
    Axios.get(api + "/exhibitions", { headers: { Authorization: "Bearer " + bearer } })
      .then(r => {
        if (active) {
          setExhibitions(r.data);
          setExid(current => r.data.some(ex => ex.id === current) ? current : defaultExhibitionId(r.data));
        }
      })
      .catch(e => { if (active) setError(errorText(e)); })
      .finally(() => { if (active) setLoadingList(false); });
    return () => { active = false; };
  }, [bearer]);

  useEffect(() => {
    let active = true;
    if (!exid || !bearer) return;
    setLoading(true);
    setData(null);
    setRows([]);
    setError("");
    setMessage("");
    Axios.get(api + "/" + encodeURIComponent(exid), { headers: { Authorization: "Bearer " + bearer } })
      .then(r => { if (active) { setData(r.data); setRows(initialRows(r.data)); } })
      .catch(e => { if (active) setError(errorText(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [exid, bearer, reload]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = e => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  function switchEx(value) {
    if (dirty && !window.confirm("Discard unsaved changes and switch exhibitions?")) return;
    setData(null); setRows([]); setError(""); setMessage(""); setLoading(false); setExid(value);
  }
  function update(index, patch) {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, ...patch } : r));
    setError(""); setMessage("");
  }
  function selectMedia(index, value) {
    const media = data.media.find(m => m.id === value);
    if (media) update(index, { ...makeRow(media, data), changed: true, editing: true, existing: false });
    else update(index, { ads: "", budget: "", campaigns: [], online: false, changed: false });
  }
  function remove(index) {
    const row = rows[index];
    if (row.existing) {
      if (!window.confirm("Delete the budget for " + row.ads + " when you save all changes?")) return;
      update(index, { deleted: true });
    } else setRows(prev => prev.filter((_, i) => i !== index));
  }
  async function save() {
    setError(""); setMessage("");
    let changes;
    try { changes = changesFor(rows); }
    catch (e) { setError(e.message); return; }
    if (!changes.length) return;
    setSaving(true);
    try {
      const res = await Axios.put(api + "/" + encodeURIComponent(exid), { version: data.version, changes }, options);
      setData(res.data);
      setRows(initialRows(res.data));
      setMessage("Ads budget saved successfully.");
    } catch (e) { setError(errorText(e)); }
    finally { setSaving(false); }
  }

  const busy = loading || saving;
  const canAdd = data && availableMedia(data.media, rows).length > 0 && !rows.some(r => !r.ads);
  return <div className="mx-auto max-w-5xl pb-10 space-y-4">
    <div className="text-lg md:text-2xl font-semibold border-b pb-3">Ads Budget</div>
    <section className={panel}>
      <label className="block font-medium mb-2" htmlFor="ads-exhibition">Exhibition</label>
      <select id="ads-exhibition" className={field} value={exid} disabled={loadingList || saving} onChange={e => switchEx(e.target.value)}>
        <option value="">{loadingList ? "Loading exhibitions..." : exhibitions.length ? "Select an exhibition" : "No exhibitions available"}</option>
        {exhibitions.map(ex => <option key={ex.id} value={ex.id}>{ex.name} ({ex.id})</option>)}
      </select>
    </section>
    {error && <div role="alert" className="border border-red-300 bg-red-50 text-red-800 rounded-md p-3">{error}
      {exid && <button type="button" className="underline ml-3" disabled={busy} onClick={() => { if (!dirty || window.confirm("Reload and discard unsaved changes?")) setReload(n => n + 1); }}>Reload</button>}
    </div>}
    {message && <div role="status" className="border border-green-300 bg-green-50 text-green-800 rounded-md p-3">{message}</div>}
    {loading && <div role="status" className={panel}>Loading ads budget...</div>}
    {data && <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Advertising Budgets</h2>
        <div className="text-right"><div className="text-sm text-zinc-500">Total Budget (THB)</div><div className="text-xl font-semibold tabular-nums">{formatCents(total)}</div></div>
      </div>
      {rows.length === 0 && <p className="text-zinc-500 text-sm">No advertising budgets for this exhibition.</p>}
      {rows.map((row, i) => {
        const media = data.media.find(m => keyOf(m.id) === keyOf(row.ads));
        const oldAmount = row.saved && row.online && (toCents(row.budget) ?? 0) !== sumCampaigns(row.campaigns);
        return <div key={row.ads || "new"} className={"border rounded-lg p-3 space-y-3 " + (row.deleted ? "bg-red-50 opacity-80" : "bg-zinc-50")}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end">
            <label className="block text-sm font-medium col-span-2 sm:col-span-1">Ads Type
              {row.existing ? <div className="mt-1 py-2 font-semibold">{media?.label || row.ads}</div> :
                <select className={field + " mt-1"} value={row.ads} disabled={saving} onChange={e => selectMedia(i, e.target.value)}>
                  <option value="">Select ads type</option>
                  {availableMedia(data.media, rows, row).map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>}
            </label>
            <label className="block text-sm font-medium">Budget (THB)
              {row.online ? <div className="mt-1 py-2 font-semibold tabular-nums">{formatCents(rowCents(row))}</div> :
                <BudgetInput className={field + " mt-1 text-right tabular-nums"} value={row.budget}
                  disabled={!row.ads || !row.editing || row.deleted || saving} onBudgetChange={value => update(i, { budget: value, changed: true })}/>}
            </label>
            <div className="flex items-center justify-end gap-1 pb-1">
              {row.deleted ? (
                <button type="button" className={rowAction + " text-zinc-700"} title="Undo deletion" aria-label="Undo deletion" disabled={saving} onClick={() => update(i, { deleted: false })}><MdUndo size={20} /></button>
              ) : <>
                {row.existing && !row.editing && <button type="button" className={rowAction + " text-blue-700"} title="Edit" aria-label="Edit" disabled={saving || (row.online && !row.campaigns.length)} onClick={() => update(i, { editing: true })}><MdOutlineEdit size={20} /></button>}
                {row.existing && row.editing && <button type="button" className={rowAction + " text-zinc-700"} title="Cancel edit" aria-label="Cancel edit" disabled={saving} onClick={() => { const original = loadRows(data).find(r => keyOf(r.ads) === keyOf(row.ads)); update(i, original); }}><MdClose size={20} /></button>}
                <button type="button" className={rowAction + " text-red-600 hover:text-red-800"} title="Delete" aria-label="Delete" disabled={saving} onClick={() => remove(i)}><MdDeleteOutline size={20} /></button>
              </>}
            </div>
          </div>
          {row.deleted && <p className="text-sm text-red-700">Pending deletion upon save.</p>}
          {row.online && !row.deleted && <div className="border-t pt-3 space-y-2">
            {oldAmount && <div className="text-sm text-amber-800">{row.changed ? "On save, the previous budget of THB " + formatCents(toCents(row.budget) ?? 0) + " will be replaced by the campaign total of THB " + formatCents(sumCampaigns(row.campaigns)) : "The saved budget is retained until campaign budgets are edited."}</div>}
            {!row.campaigns.length && <div className="text-sm text-zinc-600">No campaigns found for this ads type. Add UTM codes before entering a budget.</div>}
            {row.campaigns.length > 0 && <div className="text-sm font-medium">Campaign Budget</div>}
            {row.campaigns.map((c, ci) => <div key={c.code} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center bg-white border rounded-md p-2">
              <div className="min-w-0 break-words"><div className="font-medium text-sm">{c.campaign || "(No campaign name)"}</div><div className="text-xs text-zinc-500">{c.adstype || "No ads type"} · {c.code}</div></div>
              <BudgetInput aria-label={"Budget " + c.campaign + " " + c.adstype + " " + c.code} className={field + " text-right tabular-nums"} value={c.budget}
                disabled={!row.editing || saving} onBudgetChange={value => update(i, { changed: true, campaigns: row.campaigns.map((item, idx) => idx === ci ? { ...item, budget: value } : item) })}/>
            </div>)}
          </div>}

        </div>;
      })}
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" className={btn} disabled={!canAdd || saving} onClick={() => { setRows(prev => [...prev, blankRow()]); setMessage(""); }}>+ Add Ads</button>
        <div className="flex gap-2">
          <button type="button" className={btn} disabled={!dirty || saving} onClick={() => { setRows(initialRows(data)); setError(""); setMessage(""); }}>Cancel</button>
          <button type="button" className="btn-green px-3 py-1 disabled:opacity-50" disabled={!dirty || saving} onClick={save}>{saving ? "Saving..." : "Submit / Save All"}</button>
        </div>
      </div>
    </section>}
  </div>;
}

export default function AdsBudget() {
  const { user } = useAuth();
  return (isItLead(user) || canManageAdsBudget(user)) ? <BudgetEditor /> : <Navigate to="/solution/dashboard" replace />;
}
