import React, { useState } from "react";
import { sameBoothCount, exhibitionLabel } from "./activityDraft";

const inputClass = "block w-full min-w-0 min-h-[44px] lg:min-h-[38px] border border-zinc-300 rounded-md px-3 py-2 lg:py-1.5 text-base lg:text-sm bg-white";

function sourceLabel(field, source) {
  if (source === "saved") return field === "expected" ? "คาดหมายล่าสุดที่บันทึกไว้" : "จำนวนที่เสนอล่าสุดของงานนี้";
  if (source === "lastShow") return "จากจำนวนบูธงานล่าสุด (แก้ไขได้)";
  if (source === "edited") return "จำนวนที่ปรับใหม่";
  if (source === "mixed") return "ค่าเท่ากันจากข้อมูลของแต่ละงาน";
  return field === "expected" ? "ยังไม่มีข้อมูลบูธงานล่าสุด" : "ยังไม่เคยระบุจำนวนที่เสนอ";
}

export default function BoothCountInput({ field, label, exhibitions, events, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const ids = Object.keys(events);
  if (!ids.length) return null;
  const equal = sameBoothCount(events, field);
  const separate = ids.length > 1 && (expanded || !equal);
  const getName = id => exhibitionLabel(exhibitions.find(ex => ex.id === id)) || id;
  const first = events[ids[0]];
  const firstSource = first[field + "Source"];
  const sharedSource = ids.every(id => events[id][field + "Source"] === firstSource) ? firstSource : "mixed";
  const renderInput = (value, name, change) => (
    <input aria-label={name} type="number" inputMode="decimal" min="0" max="9999999999.99" step="0.01" className={inputClass}
      placeholder={field === "expected" ? "ยังไม่ทราบ" : "ยังไม่ได้เสนอ"} value={value} onChange={e => change(e.target.value)}/>
  );
  return (
    <fieldset className="min-w-0 border border-zinc-200 bg-zinc-50 rounded-md p-3 space-y-2">
      <legend className="text-sm font-medium text-zinc-700 px-1">{label}</legend>
      {ids.length > 1 && <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs text-zinc-500">{separate ? "แยกจำนวนตาม Exhibition" : "ใช้จำนวนเดียวกันทุกงาน"}</span>
        <button type="button" disabled={separate && !equal} onClick={() => setExpanded(!separate)}
          className="text-xs text-red-700 border border-red-200 rounded-md bg-white min-h-[40px] px-2 disabled:opacity-50 disabled:cursor-not-allowed"
          title={separate && !equal ? "ปรับจำนวนแต่ละงานให้เท่ากันก่อนรวมช่อง" : undefined}>
          {separate ? "ใช้ช่องเดียว" : "แยกตามงาน"}
        </button>
      </div>}
      {separate ? (
        <div className="space-y-2">
          {ids.map(id => <label key={id} className="block min-w-0">
            <span className="block text-sm text-zinc-700 mb-1 break-words">{getName(id)}</span>
            {renderInput(events[id][field], label + " " + getName(id), value => { setExpanded(true); onChange(field, value, id); })}
            <span className="block text-xs text-zinc-500 mt-1">{sourceLabel(field, events[id][field + "Source"])}</span>
          </label>)}
        </div>
      ) : (
        <label className="block">
          {renderInput(first[field], label, value => onChange(field, value))}
          <span className="block text-xs text-zinc-500 mt-1">{sourceLabel(field, sharedSource)}</span>
        </label>
      )}
    </fieldset>
  );
}
