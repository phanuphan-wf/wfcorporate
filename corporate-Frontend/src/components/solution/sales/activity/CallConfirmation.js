import React, { useEffect, useRef } from "react";
import { FiPhone } from "react-icons/fi";

export default function CallConfirmation({ call, onCancel, onConfirm }) {
  const cancelButton = useRef(null);
  const confirmLink = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    // Default keyboard focus is on the safe action, never on dial.
    cancelButton.current?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  const handleKeyDown = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    } else if (event.key === "Tab") {
      event.preventDefault();
      if (document.activeElement === cancelButton.current) confirmLink.current?.focus();
      else cancelButton.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-sales-call-title" onKeyDown={handleKeyDown}
        className="w-full max-w-sm rounded-xl bg-white shadow-xl overflow-hidden">
        <div className="p-5 space-y-3 text-center">
          <div className="mx-auto flex justify-center items-center w-12 h-12 rounded-full bg-green-50 text-green-700">
            <FiPhone size={23}/>
          </div>
          <h2 id="confirm-sales-call-title" className="text-lg font-semibold text-zinc-900">ยืนยันการโทรออก</h2>
          <p className="text-sm text-zinc-600">ต้องการโทรไปยังหมายเลขนี้หรือไม่?</p>
          <p className="text-xl font-semibold text-zinc-900 break-words">{call.number}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-zinc-200 p-4">
          <button ref={cancelButton} type="button" onClick={onCancel}
            className="min-h-[44px] rounded-md border border-zinc-300 text-zinc-700 px-3 hover:bg-zinc-50">ยกเลิก</button>
          <a ref={confirmLink} href={call.href} onClick={onConfirm}
            className="min-h-[44px] rounded-md bg-green-600 text-white inline-flex items-center justify-center gap-2 px-3 hover:bg-green-700">
            <FiPhone size={15}/> โทรออก
          </a>
        </div>
      </div>
    </div>
  );
}
