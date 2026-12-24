import React, { useEffect, useId, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { exhibitionLabel } from "./activityDraft";

export default function ExhibitionMultiSelect({
  exhibitions,
  selected,
  onToggle,
  onSelectSingle,
  disabled,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef(null);
  const trigger = useRef(null);
  const search = useRef(null);
  const panelId = useId();
  const visible = exhibitions.filter((ex) =>
    exhibitionLabel(ex).toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const summary =
    selected.length === 1
      ? exhibitionLabel(exhibitions.find((ex) => ex.id === selected[0]))
      : selected.length > 1
        ? "เลือกแล้ว " + selected.length + " งาน"
        : "เลือก Exhibition (หลายงานได้)";

  return (
    <div ref={root} className="relative min-w-0">
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        aria-expanded={open && !disabled}
        aria-controls={panelId}
        onClick={() => {
          setQuery("");
          setOpen((prev) => !prev);
        }}
        className="flex items-center justify-between gap-2 w-full min-h-[44px] lg:min-h-[38px] border border-zinc-300 rounded-md bg-white px-3 py-2 text-left disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed">
        <span className="truncate">{summary}</span>
        <FiChevronDown
          className={
            "shrink-0 transition-transform " +
            (open && !disabled ? "rotate-180" : "")
          }
        />
      </button>
      {open && !disabled && (
        <div
          id={panelId}
          className="absolute z-30 top-full mt-1 left-0 right-0 rounded-md border border-zinc-300 bg-white shadow-lg">
          <div className="p-2 border-b border-zinc-200 relative">
            <FiSearch className="absolute top-5 left-5 text-zinc-500 pointer-events-none" />
            <input
              ref={search}
              type="search"
              aria-label="ค้นหา Exhibition"
              placeholder="ค้นหาชื่องาน / ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="block w-full min-w-0 min-h-[44px] border border-zinc-300 rounded-md pl-9 pr-2 py-2 text-base"
            />
          </div>
          <p className="px-3 py-1.5 text-xs text-zinc-500 border-b border-zinc-100">กดชื่องานเพื่อเลือกงานเดียว · ติ๊ก Checkbox เพื่อเลือกหลายงาน</p>
          <div className="max-h-56 overflow-y-auto overscroll-contain divide-y divide-zinc-100">
            {visible.map((ex) => (
              <div
                key={ex.id}
                className={"relative min-h-[44px] hover:bg-zinc-50 " + (selected.includes(ex.id) ? "bg-red-50" : "")}>
                <button type="button"
                  className="block w-full min-h-[44px] text-left pl-12 pr-3 py-2 text-sm break-words"
                  onClick={() => {
                    onSelectSingle(ex.id);
                    setOpen(false);
                    trigger.current?.focus();
                  }}>
                  {exhibitionLabel(ex)}
                </button>
                <input
                  type="checkbox"
                  aria-label={"เลือกหลายงาน: " + exhibitionLabel(ex)}
                  className="absolute z-10 left-3 top-1/2 -translate-y-1/2 w-6 h-6 accent-red-600 cursor-pointer"
                  checked={selected.includes(ex.id)}
                  onChange={() => onToggle(ex.id)}
                />
              </div>
            ))}
            {!visible.length && (
              <p className="px-3 py-4 text-sm text-zinc-500">ไม่พบงาน</p>
            )}
          </div>
          <div className="flex justify-between items-center border-t border-zinc-200 p-2 gap-2">
            <span className="text-xs text-zinc-500">
              เลือกแล้ว {selected.length} งาน
            </span>
            <button
              type="button"
              className="btn-primary min-h-[40px] px-4"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}>
              เสร็จสิ้น
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
