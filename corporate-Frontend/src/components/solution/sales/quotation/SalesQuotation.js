import { isItLead } from "../../../../config/itPageAccess";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../hook/useAuth";
import { canAccessQuotation } from "./quotationAccess";
import { exhibitionLabel } from "../activity/activityDraft";
import { money } from "../../finance/invoice/invoiceValues";
import { renderInvoicePreview, printInvoiceMarkup } from "../../finance/invoice/InvoicePrint";
import { quotationMarkup } from "./QuotationPrint";
import { addDays, emptyLine, initialQuotation, lineAmount, MAX_LINES, quotationTotals, validateQuotation } from "./quotationValues";

const fieldClass = "block w-full min-w-0 min-h-[44px] lg:min-h-[38px] border border-zinc-300 rounded-md px-3 py-2 lg:py-1.5 text-base lg:text-sm bg-white disabled:bg-zinc-100";
const panel = "rounded-lg border border-zinc-300 bg-white p-3 sm:p-4 space-y-3";
const button = "btn-gray min-h-[44px] px-4";
const demoCustomers = [
  { id: "demo-c1", name: "บริษัท ตัวอย่าง ดีไซน์ จำกัด", address: "99 ถนนตัวอย่าง กรุงเทพมหานคร 10240", phone: "02-000-0000", contacts: [{ id: "demo-p1", name: "คุณสมชาย ใจดี", phone: "02-000-0000" }, { id: "demo-p2", name: "คุณสุภา ตัวอย่าง", phone: "" }] },
  { id: "demo-c2", name: "บริษัท ตัวอย่าง เฟอร์นิเจอร์ จำกัด", address: "88 ถนนตัวอย่าง กรุงเทพมหานคร 10240", phone: "", contacts: [{ id: "demo-p3", name: "คุณมานะ ตัวอย่าง", phone: "" }] },
];
const demoExhibitions = [
  { id: "demo-e1", name: "Furniture Fair 93rd (ตัวอย่าง)", startDate: "2027-01-09", endDate: "2027-01-17", venue: "ศูนย์แสดงสินค้าและการประชุม อิมแพ็ค เมืองทองธานี" },
  { id: "demo-e2", name: "Home Mega Show (ตัวอย่าง)", startDate: "2027-03-01", endDate: "2027-03-07", venue: "สถานที่จัดงานตัวอย่าง" },
];

function Field({ label, children }) {
  return <label className="block min-w-0"><span className="block text-sm font-medium text-zinc-700 mb-1">{label}</span>{children}</label>;
}

function QuotationEditor({ user, activity, preExhibition }) {
  const nav = useNavigate();
  const [doc, setDoc] = useState(() => initialQuotation(user, activity));
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const sum = quotationTotals(doc);
  const update = patch => {
    setDoc(prev => ({ ...prev, ...patch }));
    setError("");
    setStatus("");
  };
  const editItem = (index, key, value) => update({ items: doc.items.map((item, i) => i === index ? { ...item, [key]: value } : item) });
  const validate = () => {
    const invalid = validateQuotation(doc);
    setError(invalid);
    setStatus("");
    return !invalid;
  };
  const save = () => {
    if (!validate()) return;
    setSaved(JSON.parse(JSON.stringify(doc)));
    setStatus("บันทึกร่างทดลองในหน้านี้แล้ว ยังไม่ได้บันทึกลงฐานข้อมูล");
  };
  const preview = async (directPrint = false) => {
    if (!validate()) return;
    const popup = directPrint ? null : window.open("", "_blank");
    if (!directPrint && !popup) {
      setError("กรุณาอนุญาต Pop-up เพื่อเปิดตัวอย่างเอกสาร");
      return;
    }
    setBusy(true);
    try {
      const markup = quotationMarkup(doc);
      if (directPrint) await printInvoiceMarkup(markup);
      else await renderInvoicePreview(popup, markup);
    } catch {
      popup?.close();
      setError("ไม่สามารถเปิดหรือพิมพ์เอกสารได้ กรุณาตรวจสอบความยาวของรายการและเงื่อนไข");
    } finally { setBusy(false); }
  };
  const textInput = (key, props = {}) => <input className={fieldClass} value={doc[key]} onChange={e => update({ [key]: e.target.value })} {...props} />;
  const matchingCustomers = demoCustomers.filter(c => c.name.includes(query.trim()) || (c.nickname || "").includes(query.trim()) || c.contacts.some(p => p.name.includes(query.trim())));
  const customerOptions = doc.activityId ? [doc.customer] : matchingCustomers;
  const exhibitionOptions = doc.activityId ? [doc.exhibition] : demoExhibitions;
  return <section className="w-full max-w-screen-xl mx-auto space-y-4 pb-8">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className="text-2xl font-semibold">Quotation</h1><p className="text-sm text-zinc-600">สร้างใบเสนอราคา</p></div>
      {!preExhibition && <button type="button" className={button} onClick={() => nav("/solution/sales/activity", { state: { customerName: doc.activityId ? doc.customer.name : "" } })}>Sales Activity</button>}
    </header>
    <div role="status" className="rounded-md border border-amber-300 bg-amber-50 text-amber-900 px-4 py-3 text-sm">
      โหมดทดสอบ Form · {doc.activityId ? "ข้อมูลอ้างอิงจาก Sales Activity (ยังไม่ตรวจสอบซ้ำกับฐานข้อมูล)" : "ใช้ข้อมูลตัวอย่างเท่านั้น"} · Save เก็บร่างในหน้านี้ ไม่ได้ออกเลขที่หรือบันทึกจริง · เอกสารพิมพ์มีลายน้ำ
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className={panel}>
        <h2 className="text-lg font-semibold text-red-700">Exhibition</h2>
        <Field label="Exhibition">
          <select className={fieldClass} value={doc.exhibition?.id || ""} disabled={!!doc.activityId} onChange={e => update({ exhibition: demoExhibitions.find(ex => ex.id === e.target.value) || null })}>
            <option value="">เลือก Exhibition</option>{exhibitionOptions.map(ex => <option key={ex.id} value={ex.id}>{exhibitionLabel(ex)}</option>)}
          </select>
        </Field>
        {doc.exhibition && <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {["startDate", "endDate"].map((key, i) => <Field key={key} label={i ? "End Date" : "Start Date"}><input className={fieldClass} type="date" readOnly={!doc.activityId} value={doc.exhibition[key]} onChange={e => update({ exhibition: { ...doc.exhibition, [key]: e.target.value } })} /></Field>)}
          </div>
          <Field label="Venue"><input className={fieldClass} readOnly={!doc.activityId} value={doc.exhibition.venue} onChange={e => update({ exhibition: { ...doc.exhibition, venue: e.target.value } })} /></Field>
        </>}
        {doc.activityId && <p className="text-sm text-zinc-600">เชื่อมจากผลการติดต่อ · จำนวนบูธอ้างอิง {activity.proposedBooths ?? "—"}</p>}
      </section>
      <section className={panel}>
        <h2 className="text-lg font-semibold text-red-700">Customer</h2>
        {!doc.activityId && <Field label="ค้นหาชื่อบริษัท / ผู้ติดต่อ (ตัวอย่าง)"><input className={fieldClass} value={query} onChange={e => setQuery(e.target.value)} placeholder="ค้นหาลูกค้า" /></Field>}
        <Field label="Customer">
          <select className={fieldClass} disabled={!!doc.activityId} value={doc.customer?.id || ""} onChange={e => {
            const customer = demoCustomers.find(c => c.id === e.target.value) || null;
            update({ customer, contactId: customer?.contacts[0]?.id || "" });
          }}>
            <option value="">เลือกลูกค้า</option>{(doc.customer && !customerOptions.some(c => c.id === doc.customer.id) ? [doc.customer, ...customerOptions] : customerOptions).map(c => <option key={c.id} value={c.id}>{c.name}{c.nickname ? " · " + c.nickname : ""}</option>)}
          </select>
        </Field>
        {doc.customer && <>
          <Field label="Nickname"><div>{doc.customer.nickname || "—"}</div></Field>
          <Field label="Address"><textarea className={fieldClass} rows={2} readOnly={!doc.activityId} value={doc.customer.address} onChange={e => update({ customer: { ...doc.customer, address: e.target.value } })} /></Field>
          <Field label="Contact Person"><select className={fieldClass} value={doc.contactId} onChange={e => update({ contactId: e.target.value })}><option value="">ไม่ระบุ</option>{doc.customer.contacts.map(c => <option key={c.id} value={c.id}>{c.name || "ผู้ติดต่อจาก Sales Activity"}</option>)}</select></Field>
          <p className="text-sm text-zinc-600">โทร. {doc.customer.contacts.find(c => String(c.id) === String(doc.contactId))?.phone || doc.customer.phone || "—"}</p>
        </>}
      </section>
    </div>
    <section className={panel}>
      <h2 className="text-lg font-semibold text-red-700">Quotation Details</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="Quotation Date">{textInput("date", { type: "date", onChange: e => {
          const date = e.target.value;
          update({ date, validUntil: date && (!doc.validUntil || doc.validUntil < date) ? addDays(date, 14) : doc.validUntil });
        } })}</Field>
        <Field label="Valid Until">{textInput("validUntil", { type: "date", min: doc.date })}</Field>
        <Field label="ผู้เสนอราคา">{textInput("preparedBy", { maxLength: 100 })}</Field>
      </div>
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-red-700">รายการเสนอราคา</h2><button type="button" className={button} disabled={doc.items.length >= MAX_LINES} onClick={() => update({ items: [...doc.items, emptyLine()] })}>+ เพิ่มรายการ</button></div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex items-center gap-2 min-h-[44px] text-sm"><input type="checkbox" checked={doc.priceIncludesVat} onChange={e => update({ priceIncludesVat: e.target.checked })} />ราคารวม VAT</label>
        <Field label="VAT (%)">{textInput("vatRate", { type: "number", min: "0", max: "100", step: "0.01" })}</Field>
        <p className="text-sm text-zinc-600">ส่วนลดเป็นจำนวนเงินบาทต่อรายการ {doc.priceIncludesVat ? "(รวม VAT)" : "(ก่อน VAT)"}</p>
      </div>
      {doc.items.map((item, i) => <div key={i} className="grid grid-cols-2 lg:grid-cols-[minmax(180px,3fr)_minmax(65px,0.75fr)_minmax(70px,0.8fr)_minmax(105px,1fr)_minmax(100px,1fr)_minmax(115px,1fr)_44px] gap-2 items-end border-t pt-3">
        <div className="col-span-2 lg:col-span-1"><Field label={`รายการ ${i + 1}`}><input className={fieldClass} maxLength={250} value={item.description} onChange={e => editItem(i, "description", e.target.value)} /></Field></div>
        {[
          ["quantity", "จำนวน", "number"], ["unit", "หน่วย", "text"], ["unitPrice", "ราคา/หน่วย", "number"], ["discount", "ส่วนลด (บาท)", "number"],
        ].map(([key, label, type]) => <Field key={key} label={label}><input className={fieldClass} type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "0.01" : undefined} maxLength={key === "unit" ? 30 : undefined} value={item[key]} onChange={e => editItem(i, key, e.target.value)} /></Field>)}
        <div className="min-w-0"><span className="text-sm text-zinc-600">มูลค่ารายการ</span><p className="font-semibold tabular-nums break-all min-h-[38px] flex items-center">{money(lineAmount(item))}</p></div>
        <button type="button" className="min-h-[44px] border rounded-md text-red-700 disabled:text-zinc-400" aria-label={`ลบรายการ ${i + 1}`} disabled={doc.items.length === 1} onClick={() => update({ items: doc.items.filter((_, index) => index !== i) })}>ลบ</button>
      </div>)}
    </section>
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.55fr)] gap-4">
      <section className={panel}><h2 className="text-lg font-semibold text-red-700">เงื่อนไขการเสนอราคา</h2><p className="text-sm text-zinc-600">ยืนราคาถึง {doc.validUntil || "—"} (แสดงในเอกสารอัตโนมัติ)</p><Field label="เงื่อนไขเพิ่มเติม (หนึ่งเงื่อนไขต่อบรรทัด)"><textarea className={fieldClass} rows={4} maxLength={1000} value={doc.terms} onChange={e => update({ terms: e.target.value })} /></Field></section>
      <section className={panel}><h2 className="text-lg font-semibold text-red-700">สรุปยอด (THB)</h2><dl className="space-y-2 tabular-nums text-sm">
        {[["รวมก่อนส่วนลด", sum.beforeDiscount], ["ส่วนลด", sum.discount], ["รวมมูลค่าก่อน VAT", sum.subtotal], [`VAT ${doc.vatRate}%`, sum.vat]].map(([name, amount]) => <div key={name} className="flex justify-between gap-2"><dt>{name}</dt><dd>{money(amount)}</dd></div>)}
        <div className="flex justify-between gap-2 bg-red-50 p-3 text-red-800 font-semibold text-lg"><dt>ยอดรวมทั้งสิ้น</dt><dd>{money(sum.total)}</dd></div>
      </dl></section>
    </div>
    {error && <p role="alert" className="text-red-700 border border-red-300 p-3 rounded-md">{error}</p>}
    {status && <p role="status" className="text-green-700 border border-green-300 p-3 rounded-md">{status}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      {saved && <button type="button" className={button} disabled={busy} onClick={() => { setDoc(JSON.parse(JSON.stringify(saved))); setError(""); setStatus("เปิดร่างทดลองที่บันทึกไว้แล้ว"); }}>เปิดร่างที่บันทึก</button>}
      <button type="button" className={button} disabled={busy} onClick={() => preview(false)}>Preview</button>
      <button type="button" className={button} disabled={busy} onClick={() => preview(true)}>Print / PDF</button>
      <button type="button" className="bg-red-700 text-white rounded-md min-h-[44px] px-5" disabled={busy} onClick={save}>Save Draft</button>
    </div>
  </section>;
}
export default function SalesQuotation({ preExhibition = false }) {
  const { user } = useAuth();
  const { state, key } = useLocation();
  if (!isItLead(user) && !canAccessQuotation(user, preExhibition)) return <section className="text-red-600">You are not authorized to view this page</section>;
  return <QuotationEditor key={key} user={user} activity={preExhibition ? null : state?.salesActivity} preExhibition={preExhibition} />;
}
