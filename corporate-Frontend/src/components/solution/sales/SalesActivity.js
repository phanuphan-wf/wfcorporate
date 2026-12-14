import React, { useState } from "react";
import { FiCalendar, FiCheckCircle, FiClock, FiSearch, FiUser, FiX } from "react-icons/fi";
import { useAuth } from "../../hook/useAuth";
import { canAccessSalesActivity } from "./salesAccess";
import ExhibitionMultiSelect from "./ExhibitionMultiSelect";
import BoothCountInput from "./BoothCountInput";
import { channels, outcomes, requiresOutcomeNote, demoExhibitions, emptyEvent, findCustomers, validateActivity, createActivityRows, updateBoothCount, groupActivityRows } from "./activityDraft";

const inputClass = "block w-full min-w-0 min-h-[44px] lg:min-h-[38px] border border-zinc-300 rounded-md px-3 py-2 lg:py-1.5 text-base lg:text-sm bg-white";
const labelClass = "block text-sm font-medium text-zinc-700 mb-1";
const sectionClass = "border border-zinc-300 rounded-lg bg-white p-3 sm:p-4 space-y-3";
const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const initialDraft = () => ({ customer: null, contact: "", contactedAt: localNow(), channel: "", outcome: "", note: "", followUp: "", followNote: "", events: {} });

function Field({ label, children }) {
  return <label className="block min-w-0"><span className={labelClass}>{label}</span>{children}</label>;
}

export default function SalesActivity() {
  const { user } = useAuth();
  const [draft, setDraft] = useState(initialDraft);
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState("company");
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const update = patch => setDraft(prev => ({ ...prev, ...patch }));
  const results = findCustomers(query, searchMode);
  const selectedContact = draft.customer?.contacts.find(c => c.id === draft.contact);
  const selected = Object.keys(draft.events);
  const noteRequired = requiresOutcomeNote(draft.outcome);
  const history = groupActivityRows(records, filter);

  const toggleExhibition = id => {
    setDraft(prev => {
      const events = { ...prev.events };
      if (events[id]) delete events[id];
      else if (prev.customer) events[id] = emptyEvent(prev.customer, id, records);
      return { ...prev, events };
    });
  };
  const changeBoothCount = (field, value, exhibitionId = null) => setDraft(prev => ({
    ...prev, events: updateBoothCount(prev.events, field, value, exhibitionId)
  }));
  const submit = event => {
    event.preventDefault();
    const message = validateActivity(draft);
    setError(message);
    setSuccess("");
    if (message) return;
    const rows = createActivityRows(draft, Date.now().toString());
    setRecords(prev => [...rows, ...prev]);
    setSuccess("บันทึกการติดต่อ 1 ครั้ง (" + rows.length + " Exhibition) แล้ว (ยังไม่ได้บันทึกลงฐานข้อมูล)");
    setDraft(initialDraft());
    setQuery("");
    setFilter("");
  };

  if (!canAccessSalesActivity(user)) return <section className="text-red-600 text-xl my-3">You are not authorized to view this page</section>;

  return (
    <section className="w-full max-w-screen-2xl mx-auto pb-8" id="sales-activity">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <p className="text-sm text-zinc-500 mb-1">Sales / Activity</p>
          <h1 className="text-xl font-semibold">บันทึกการติดต่อลูกค้า</h1>
          <p className="text-sm text-zinc-600">Sales Activity Record</p>
        </div>
        <span className="text-xs rounded-full bg-amber-100 text-amber-800 px-3 py-1">UI Preview</span>
      </div>
      <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 mb-4 text-sm text-amber-900">
        ข้อมูลลูกค้าและงานเป็นข้อมูลสมมติสำหรับตรวจ UI เท่านั้น รายการที่บันทึกจะหายเมื่อออกจากหน้า ไม่เชื่อมต่อฐานข้อมูลจริง
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className={sectionClass + " min-w-0"}>
          <h2 className="text-red-600 font-medium flex items-center gap-2"><FiUser /> ข้อมูลลูกค้า</h2>
          <div className="text-sm text-zinc-600">ผู้บันทึก: <span className="font-medium text-zinc-900">{user?.name || "ผู้ใช้งาน"}</span></div>
          {draft.customer ? (
            <div className="flex justify-between items-start gap-3 rounded-md border border-green-200 bg-green-50 p-3">
              <div className="min-w-0 break-words space-y-1">
                <div className="font-medium">{draft.customer.name}</div>
                <div className="text-sm text-zinc-600">แบรนด์: {draft.customer.brand}</div>
                <div className="text-sm text-zinc-700">ที่อยู่: {draft.customer.address}</div>
                <div className="text-sm text-zinc-700">โทรศัพท์: {draft.customer.phone}</div>
                <div className="text-sm text-zinc-700">Email: {draft.customer.email}</div>
                <div className="text-sm text-zinc-700">{draft.customer.lastBooked
                  ? "งานล่าสุด: " + draft.customer.lastBooked.exhibitionName + " · " + draft.customer.lastBooked.booths + " บูธ"
                  : "ยังไม่มีประวัติจองบูธ"}</div>
              </div>
              <button type="button" aria-label="เปลี่ยนลูกค้า" className="min-h-[44px] min-w-[44px] text-zinc-600 flex items-center justify-center" onClick={() => { setDraft(prev => ({ ...prev, customer: null, contact: "", outcome: "", note: "", followUp: "", followNote: "", events: {} })); setQuery(""); }}><FiX size={20}/></button>
            </div>
          ) : (
            <div>
              <fieldset className="mb-2">
                <legend className={labelClass}>ค้นหาจาก</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[["company", "บริษัท / แบรนด์"], ["person", "ชื่อบุคคล"]].map(([mode, label]) =>
                    <button key={mode} type="button" aria-pressed={searchMode === mode}
                      className={"min-h-[44px] lg:min-h-[38px] rounded-md border px-2 py-2 text-sm " + (searchMode === mode ? "border-red-600 bg-red-50 text-red-700 font-semibold" : "border-zinc-300")}
                      onClick={() => { setSearchMode(mode); setQuery(""); }}>{label}</button>
                  )}
                </div>
              </fieldset>
              <Field label="ค้นหาลูกค้า *">
                <div className="relative"><FiSearch className="absolute top-4 left-3 text-zinc-500" /><input className={inputClass + " pl-10"} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={searchMode === "person" ? "ชื่อผู้ติดต่อ / โทรศัพท์" : "ชื่อบริษัท / แบรนด์ / โทรศัพท์"} /></div>
              </Field>
              {query.trim() && <div className="border rounded-md mt-1 divide-y max-h-72 overflow-y-auto">
                {results.length ? results.map(({ customer: c, contact }) => (
                  <button type="button" key={c.id + "-" + (contact?.id || "company")} className="w-full min-h-[48px] text-left px-3 py-2 hover:bg-zinc-100 space-y-1 break-words" onClick={() => update({ customer: c, contact: contact?.id || "", events: {} })}>
                    {contact && <span className="block font-medium">{contact.name} · {contact.position} · {contact.phone}</span>}
                    <span className={"block " + (contact ? "text-sm text-zinc-700" : "font-medium")}>{c.name}</span>
                    <span className="block text-sm text-zinc-500">{c.address}</span>
                    <span className="block text-sm text-zinc-500">{c.phone} · {c.email}</span>
                    {!contact && <span className="block text-xs text-zinc-500">ผู้ติดต่อ: {c.contacts.map(p => p.name).join(", ") || "—"}</span>}
                  </button>
                )) : <p className="p-3 text-sm text-zinc-500">ไม่พบลูกค้าตัวอย่าง</p>}
              </div>}
              {!query.trim() && <p className="text-xs text-zinc-500 mt-1">{searchMode === "person" ? "ลองค้นหา: สมชาย, สุภา" : "ลองค้นหา: Modern, Living หรือ Home"}</p>}
            </div>
          )}
          <Field label="ผู้ติดต่อ (ถ้ามี)">
            <select className={inputClass + " appearance-auto"} disabled={!draft.customer} value={draft.contact} onChange={e => update({ contact: e.target.value })}>
              <option value="">-- เลือกผู้ติดต่อ --</option>
              {draft.customer?.contacts.map(c => <option key={c.id} value={c.id}>{c.name} — {c.position}</option>)}
            </select>
          </Field>
          {selectedContact && <div className="text-sm rounded-md border border-zinc-200 p-3 text-zinc-700 break-words">
            <div className="font-medium">{selectedContact.name} · {selectedContact.position}</div>
            <div>โทรศัพท์ผู้ติดต่อ: {selectedContact.phone}</div>
          </div>}
          {draft.customer && <p className="text-xs text-zinc-500">ประวัติการติดต่อจะบันทึกกับบริษัทที่เลือก โดยอ้างอิงผู้ติดต่อเมื่อระบุไว้</p>}
        </div>
        <div className={sectionClass + " min-w-0"}>
          <h2 className="text-red-600 font-medium">รายละเอียดการติดต่อ</h2>
          <Field label="วันที่และเวลาที่ติดต่อ *"><input type="datetime-local" className={inputClass} value={draft.contactedAt} onChange={e => update({ contactedAt: e.target.value })}/></Field>
          <fieldset>
            <legend className={labelClass}>ช่องทางติดต่อ *</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
              {channels.map(channel => <button type="button" key={channel} aria-pressed={draft.channel === channel} onClick={() => update({ channel })} className={"min-h-[44px] lg:min-h-[38px] rounded-md border px-2 py-2 text-sm " + (draft.channel === channel ? "border-red-600 bg-red-50 text-red-700 font-semibold" : "border-zinc-300 bg-white text-zinc-700")}>{channel}</button>)}
            </div>
          </fieldset>
          <div className="border-t border-zinc-200 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-red-600 font-medium"><FiCalendar className="inline mr-1" /> Exhibition *</h2>
              <span className="text-xs text-zinc-500">เลือกได้หลายงาน</span>
            </div>
            <ExhibitionMultiSelect key={draft.customer?.id || "no-customer"} exhibitions={demoExhibitions} selected={selected} onToggle={toggleExhibition} disabled={!draft.customer}/>
            {!draft.customer && <p className="text-xs text-zinc-500">กรุณาเลือกลูกค้าก่อนเลือก Exhibition</p>}
          </div>
        </div>
        </div>
        {selected.length > 0 && <div className={sectionClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-red-600 font-medium">ผลการติดต่อ</h2>
            <span className="text-sm text-zinc-600">1 ครั้ง · {selected.length} งาน</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {selected.map(id => {
              const exhibition = demoExhibitions.find(ex => ex.id === id);
              return <div key={id} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 text-red-800 px-2 text-sm min-w-0">
                <span className="break-words">{exhibition.name}</span>
                <button type="button" className="shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center" aria-label={"นำ " + exhibition.name + " ออก"} onClick={() => toggleExhibition(id)}><FiX size={18}/></button>
              </div>;
            })}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            <div className="space-y-3 min-w-0">
              <Field label="ผลการติดต่อ *">
                <select className={inputClass + " appearance-auto"} value={draft.outcome} onChange={e => update({ outcome: e.target.value })}><option value="">-- เลือกผลการติดต่อ --</option>{outcomes.map(o => <option key={o}>{o}</option>)}</select>
              </Field>
              <Field label={"รายละเอียดเพิ่มเติม " + (noteRequired ? "*" : "(ถ้ามี)")}>
                <textarea rows="3" maxLength={2000} required={noteRequired} className={inputClass}
                  placeholder={draft.outcome === "เจรจาต่อรอง" ? "ระบุเงื่อนไขที่อยู่ระหว่างเจรจา" : draft.outcome === "ปฏิเสธเข้าร่วมงาน" ? "ระบุเหตุผลที่ลูกค้าปฏิเสธ" : draft.outcome === "อื่น ๆ" ? "ระบุผลการติดต่อเพิ่มเติม" : "รายละเอียดเพิ่มเติม (ถ้ามี)"}
                  value={draft.note} onChange={e => update({ note: e.target.value })}/>
              </Field>
              <div className="border-t pt-3 space-y-2">
                <h4 className="font-medium text-sm flex items-center gap-2"><FiClock/> นัดหมายติดตาม (ถ้ามี)</h4>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                  <Field label="วันและเวลา"><input type="datetime-local" className={inputClass} value={draft.followUp} onChange={e => update({ followUp: e.target.value })}/></Field>
                  <Field label="สิ่งที่ต้องทำ"><input maxLength={500} className={inputClass} placeholder="โทรกลับ / เข้าพบ / ส่งใบเสนอราคา" value={draft.followNote} onChange={e => update({ followNote: e.target.value })}/></Field>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start min-w-0">
              <BoothCountInput key={draft.customer?.id + "-expected"} field="expected" label="จำนวนบูธคาดหมาย" exhibitions={demoExhibitions} events={draft.events} onChange={changeBoothCount}/>
              <BoothCountInput key={draft.customer?.id + "-proposed"} field="proposed" label="จำนวนบูธที่เสนอ" exhibitions={demoExhibitions} events={draft.events} onChange={changeBoothCount}/>
              <p className="text-xs text-zinc-500 sm:col-span-2">จำนวนบูธที่ได้จริงจะมาจากสัญญาในขั้นตอนถัดไป</p>
            </div>
          </div>
        </div>}
        {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-md">{error}</p>}
        {success && <p role="status" className="text-sm text-green-800 bg-green-50 border border-green-200 p-3 rounded-md flex gap-2 items-center"><FiCheckCircle className="shrink-0"/>{success}</p>}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" className="btn-gray min-h-[44px] px-4" onClick={() => { setDraft(initialDraft()); setQuery(""); setError(""); setSuccess(""); }}>ล้างฟอร์ม</button>
          <button type="submit" className="btn-primary min-h-[44px] px-5">บันทึกการติดต่อ {selected.length ? "(" + selected.length + " งาน)" : ""}</button>
        </div>
      </form>
      <div className={sectionClass + " mt-5"}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-red-600 font-medium">ประวัติการติดต่อที่ทดลองบันทึก</h2><span className="text-sm text-zinc-500">{history.length} ครั้ง</span></div>
        <div className="lg:max-w-sm"><Field label="แสดงประวัติ"><select className={inputClass + " appearance-auto"} value={filter} onChange={e => setFilter(e.target.value)}><option value="">ทุก Exhibition</option>{demoExhibitions.map(ex => <option value={ex.id} key={ex.id}>{ex.name}</option>)}</select></Field></div>
        {!history.length && <p className="text-sm text-zinc-500">ยังไม่มีรายการในตัวกรองนี้</p>}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
        {history.map(r => <article key={r.groupId} className="border rounded-md p-3 space-y-2 break-words">
          <div className="font-medium">{r.customer.name}</div>
          <div className="text-sm text-zinc-500">{r.contactedAt.replace("T", " ")} · {r.channel}</div>
          <div className="text-sm font-medium text-green-700">{r.outcome}</div>
          {r.contact && <p className="text-sm text-zinc-600">ผู้ติดต่อ: {r.customer.contacts.find(c => c.id === r.contact)?.name || "—"}</p>}
          {r.note && <p className="text-sm whitespace-pre-wrap">{r.note}</p>}
          <div className="space-y-2 text-sm">{r.exhibitions.map(ex => <div key={ex.id} className="bg-zinc-100 p-2 rounded">
            <div className="font-medium break-words mb-1">{demoExhibitions.find(item => item.id === ex.exhibitionId)?.name}</div>
            <div className="flex flex-wrap gap-3 text-zinc-700"><span>คาดหมาย: {ex.expected ?? "—"}</span><span>เสนอ: {ex.proposed ?? "—"}</span></div>
          </div>)}</div>
          {r.followUp && <p className="text-sm text-amber-700">นัดหมาย {r.followUp.replace("T", " ")} {r.followNote}</p>}
        </article>)}
        </div>
      </div>
    </section>
  );
}
