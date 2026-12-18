import React, { useEffect, useRef } from "react";
import { FiFileText } from "react-icons/fi";
import { exhibitionLabel } from "./activityDraft";

export default function DocumentConfirmation({ kind, events, exhibitions, busy, error, onCancel, onSaveOnly, onConfirm }) {
  const ids = Object.keys(events);
  const selectedId = ids.length === 1 ? ids[0] : "";
  const panel = useRef(null);
  const cancel = useRef(null);
  const title = kind === "quotation" ? "ออกใบเสนอราคา" : "พิมพ์สัญญา";
  useEffect(() => {
    const previous = document.activeElement;
    cancel.current?.focus();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, []);
  const onKeyDown = e => {
    if (e.key === "Escape" && !busy) {
      e.preventDefault();
      onCancel();
    }
    if (e.key === "Tab") {
      const items = Array.from(panel.current?.querySelectorAll("button:not(:disabled), select:not(:disabled)") || []);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="sales-document-title" onKeyDown={onKeyDown}
        className="w-full max-w-md rounded-xl bg-white shadow-xl overflow-hidden">
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FiFileText className="text-red-600 shrink-0" size={22}/>
            <h2 id="sales-document-title" className="text-lg font-semibold">ไปหน้า{title}</h2>
          </div>
          <p className="text-sm text-zinc-600">ยืนยันบันทึกผลการติดต่อ {ids.length} งาน และไปหน้า{title}</p>
          <div className="rounded-md border border-zinc-200 p-3 text-sm">
            <p className="text-xs text-zinc-500">งานที่ออกเอกสาร</p>
            <p className="font-medium">{exhibitionLabel(exhibitions.find(ex => ex.id === selectedId) || { id: selectedId })}</p>
          </div>
          {selectedId && events[selectedId]?.proposed !== "" && events[selectedId]?.proposed != null &&
            <p className="text-sm text-zinc-600">จำนวนบูธที่เสนอ: {events[selectedId].proposed} บูธ</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
        <div className="border-t border-zinc-200 p-4 space-y-2">
          <button type="button" disabled={busy || !selectedId} className="btn-primary w-full min-h-[44px] px-3"
            onClick={() => onConfirm(selectedId)}>{busy ? "กำลังบันทึก..." : "ยืนยันและไปหน้า" + title}</button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" ref={cancel} disabled={busy} className="btn-gray min-h-[44px] px-2" onClick={onCancel}>กรอกข้อมูลต่อ</button>
            <button type="button" disabled={busy} className="btn-gray min-h-[44px] px-2" onClick={onSaveOnly}>บันทึกอย่างเดียว</button>
          </div>
        </div>
      </div>
    </div>
  );
}
