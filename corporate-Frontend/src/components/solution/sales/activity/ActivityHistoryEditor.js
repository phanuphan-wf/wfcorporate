import React, { useRef, useState } from "react";
import { FiEdit2, FiX } from "react-icons/fi";
import ExhibitionMultiSelect from "./ExhibitionMultiSelect";
import BoothCountInput from "./BoothCountInput";
import { activityPayload, channels, outcomes, emptyEvent, exhibitionLabel, formatBoothCount, updateBoothCount, validateActivity } from "./activityDraft";

const inputClass = "block w-full min-w-0 min-h-[44px] rounded-md border border-zinc-300 px-3 py-2 text-base lg:text-sm disabled:bg-zinc-100";
const Field = ({ label, children }) => <label className="block min-w-0"><span className="block text-sm font-medium text-zinc-700 mb-1">{label}</span>{children}</label>;

export default function ActivityHistoryEditor({ record, customer, exhibitions, defaults, onClose, onSave }) {
  const locked = record.documentAction != null;
  const originalEvents = Object.fromEntries(record.editExhibitions.map(row => [row.exhibitionId, {
    expected: formatBoothCount(row.expected), proposed: formatBoothCount(row.proposed), expectedSource: "saved", proposedSource: "saved",
  }]));
  const contacts = [...customer.contacts];
  if (record.contact && !contacts.some(c => c.id === record.contact)) contacts.push({ id: record.contact, name: "ผู้ติดต่อเดิม (ไม่อยู่ในรายชื่อปัจจุบัน)" });
  const [draft, setDraft] = useState(() => ({
    customer: { ...customer, contacts }, contact: record.contact || "", contactedAt: record.contactedAt,
    channel: record.channel, outcome: record.outcome, note: record.note || "", followUp: record.followUp || "", followNote: record.followNote || "", events: originalEvents,
  }));
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const choices = exhibitions.filter(ex => ex.selectable || Object.hasOwn(originalEvents, ex.id));
  for (const id of Object.keys(originalEvents)) if (!choices.some(ex => ex.id === id)) choices.push({ id });
  const update = patch => setDraft(prev => ({ ...prev, ...patch }));
  const eventFor = id => draft.events[id] || originalEvents[id] || emptyEvent(customer, id, defaults || []);
  const toggle = id => {
    if (locked) return;
    const events = { ...draft.events };
    if (Object.hasOwn(events, id)) delete events[id];
    else events[id] = eventFor(id);
    update({ events });
  };
  const submit = async e => {
    e.preventDefault();
    if (busyRef.current) return;
    const message = validateActivity(draft);
    if (message) { setError(message); return; }
    busyRef.current = true;
    setBusy(true);
    setError("");
    try { await onSave({ ...activityPayload(draft), activityId: record.groupId }); }
    catch (err) {
      const status = err.response?.status;
      setError(status === 403 ? "ไม่มีสิทธิ์แก้ไขรายการนี้" : status === 404 ? "ไม่พบประวัติการติดต่อ" :
        typeof err.response?.data === "string" ? err.response.data : "แก้ไขประวัติไม่สำเร็จ กรุณาลองใหม่");
    } finally { busyRef.current = false; setBusy(false); }
  };
  return <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center sm:p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="history-edit-title" className="w-full sm:max-w-2xl max-h-[92dvh] bg-white rounded-t-xl sm:rounded-xl shadow-xl flex flex-col">
      <header className="flex justify-between items-center gap-2 px-4 py-3 border-b">
        <div className="min-w-0"><h2 id="history-edit-title" className="text-lg font-semibold flex items-center gap-2"><FiEdit2 className="text-red-600"/> แก้ไขประวัติการติดต่อ</h2><p className="text-sm text-zinc-600 break-words">{customer.name}</p></div>
        <button type="button" aria-label="ปิดแก้ไขประวัติ" disabled={busy} onClick={onClose} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-500"><FiX size={20}/></button>
      </header>
      <form onSubmit={submit} noValidate className="flex flex-col flex-1 min-h-0">
        <fieldset disabled={busy} className="overflow-y-auto px-4 py-3 space-y-3 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="วันที่และเวลาติดต่อ"><input className={inputClass} type="datetime-local" value={draft.contactedAt} onChange={e => update({ contactedAt: e.target.value })}/></Field>
            <Field label="ผู้ติดต่อ"><select className={inputClass} value={draft.contact} onChange={e => update({ contact: e.target.value })}><option value="">ไม่ระบุ</option>{contacts.map(c => <option key={c.id} value={c.id}>{c.name}{c.position ? ` — ${c.position}` : ""}</option>)}</select></Field>
            <Field label="ช่องทางติดต่อ"><select className={inputClass} value={draft.channel} onChange={e => update({ channel: e.target.value })}>{channels.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="ผลการติดต่อ"><select disabled={locked} className={inputClass} value={draft.outcome} onChange={e => update({ outcome: e.target.value })}>{outcomes.map(o => <option key={o}>{o}</option>)}</select></Field>
          </div>
          {locked && <p className="text-xs text-zinc-500">รายการนี้เคยเปิดเอกสารแล้ว จึงไม่สามารถเปลี่ยนผลการติดต่อและงานที่เสนอได้</p>}
          <div><p className="text-sm font-medium mb-1">งานที่เสนอ</p>
            {locked ? <p className="text-sm text-zinc-700">{Object.keys(draft.events).map(id => exhibitionLabel(choices.find(e => e.id === id))).join(" · ")}</p> : <ExhibitionMultiSelect exhibitions={choices} selected={Object.keys(draft.events)} disabled={busy} onToggle={toggle} onSelectSingle={id => update({ events: { [id]: eventFor(id) } })}/>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[["expected", "จำนวนบูธคาดหมาย"], ["proposed", "จำนวนบูธที่เสนอ"]].map(([field, label]) => <BoothCountInput key={field} field={field} label={label} exhibitions={choices} events={draft.events} onChange={(field, value, id) => setDraft(prev => ({ ...prev, events: updateBoothCount(prev.events, field, value, id) }))}/>)}
          </div>
          <Field label="รายละเอียดเพิ่มเติม"><textarea rows={3} maxLength={2000} className={inputClass} value={draft.note} onChange={e => update({ note: e.target.value })}/></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="วันเวลานัดติดตาม"><input type="datetime-local" className={inputClass} value={draft.followUp} onChange={e => update({ followUp: e.target.value })}/></Field>
            <Field label="สิ่งที่ต้องทำ"><input maxLength={500} className={inputClass} value={draft.followNote} onChange={e => update({ followNote: e.target.value })}/></Field>
          </div>
          {error && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded p-2">{error}</p>}
        </fieldset>
        <footer className="flex justify-end gap-2 px-4 py-3 border-t"><button type="button" disabled={busy} onClick={onClose} className="btn-gray min-h-[44px] px-3">ยกเลิก</button><button type="submit" disabled={busy} className="btn-primary min-h-[44px] px-4">{busy ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</button></footer>
      </form>
    </div>
  </div>;
}
