import React, { useEffect, useRef, useState } from "react";
import { FiEdit2, FiMail, FiMessageCircle, FiPhone, FiX } from "react-icons/fi";

const inputClass = "w-full min-w-0 min-h-[44px] rounded-md border border-zinc-300 px-3 py-2 bg-white text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-red-100 focus:border-red-500";

export default function ContactDetailsEditor({ person, companyName, onClose, onSave }) {
  const [values, setValues] = useState(() => ({
    name: person.name || "",
    position: person.position || "",
    phone: person.phone || "",
    line: person.line || "",
    email: person.email || "",
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const nameInput = useRef(null);

  useEffect(() => {
    nameInput.current?.focus();
  }, []);

  useEffect(() => {
    const handleEscape = event => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose, saving]);

  const change = (field, value) => setValues(prev => ({ ...prev, [field]: value }));
  const submit = async event => {
    event.preventDefault();
    if (saving) return;
    const clean = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    if (!clean.name) {
      setError("กรุณากรอกชื่อผู้ติดต่อ");
      nameInput.current?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(clean);
    } catch (err) {
      const status = err.response?.status;
      setError(status === 403 ? "ไม่มีสิทธิ์แก้ไขผู้ติดต่อของบริษัทนี้"
        : status === 404 ? "ไม่พบผู้ติดต่อในระบบ กรุณาโหลดรายชื่อใหม่"
        : "บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="edit-sales-contact-title"
        className="w-full sm:max-w-lg rounded-t-xl sm:rounded-xl bg-white shadow-xl max-h-[90dvh] flex flex-col">
        <div className="flex justify-between items-start gap-3 px-4 sm:px-5 py-4 border-b border-zinc-200">
          <div className="flex items-start gap-3 min-w-0">
            <div className="shrink-0 rounded-lg bg-red-50 p-2.5 text-red-600"><FiEdit2 size={20}/></div>
            <div className="min-w-0">
              <h2 id="edit-sales-contact-title" className="font-semibold text-lg">Edit Contact</h2>
              <p className="text-sm text-zinc-600 break-words">{companyName}</p>
            </div>
          </div>
          <button type="button" aria-label="ปิดหน้าต่างแก้ไขผู้ติดต่อ" disabled={saving} onClick={onClose}
            className="shrink-0 min-h-[44px] min-w-[44px] rounded-md flex items-center justify-center text-zinc-500 hover:bg-zinc-100 disabled:opacity-50"><FiX size={20}/></button>
        </div>
        <form onSubmit={submit} noValidate className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
            <label className="block">
              <span className="block text-sm font-medium text-zinc-700 mb-1">ชื่อผู้ติดต่อ *</span>
              <input ref={nameInput} required className={inputClass} value={values.name} disabled={saving} onChange={e => change("name", e.target.value)}/>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-zinc-700 mb-1">ตำแหน่ง</span>
              <input className={inputClass} value={values.position} disabled={saving} onChange={e => change("position", e.target.value)}/>
            </label>
            <label className="block">
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-700 mb-1"><FiPhone className="text-zinc-500"/> โทรศัพท์</span>
              <input type="tel" className={inputClass} value={values.phone} disabled={saving} onChange={e => change("phone", e.target.value)}/>
            </label>
            <label className="block">
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-700 mb-1"><FiMessageCircle className="text-green-600"/> LINE</span>
              <input className={inputClass} maxLength={100} value={values.line} disabled={saving} onChange={e => change("line", e.target.value)}/>
            </label>
            <label className="block">
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-700 mb-1"><FiMail className="text-zinc-500"/> Email</span>
              <input inputMode="email" className={inputClass} maxLength={254} value={values.email} disabled={saving} onChange={e => change("email", e.target.value)}/>
            </label>
            {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 text-red-700 text-sm p-3">{error}</div>}
          </div>
          <div className="flex justify-end gap-2 border-t border-zinc-200 p-4 sm:px-5">
            <button type="button" disabled={saving} onClick={onClose}
              className="min-h-[44px] rounded-md border border-zinc-300 px-4 text-zinc-700 disabled:opacity-50">ยกเลิก</button>
            <button type="submit" disabled={saving} className="btn-primary min-h-[44px] px-4 disabled:opacity-50">{saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
