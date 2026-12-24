import React, { useState, useEffect, useRef } from "react";
import { FaCalendarAlt } from "react-icons/fa";
import { CgCloseO } from "react-icons/cg";

import SuppliersModal from "./suppliersModal";


// รับ props เช่น currentCheque หรือฟังก์ชันกดปุ่มมาจากหน้าหลัก
export default function ChequeDetails({ currentCheque, onPrintCheck, onPreview, onPrintReport }) {
  const dateInputRef = useRef(null);

  // Form states (ใส่ ?. กัน Error กรณี currentCheque ยังโหลดไม่เสร็จ)
  const [isAcPayee, setIsAcPayee] = useState(false);
  const [chequeDate, setChequeDate] = useState("2026-11-15");
  const [payeeName, setPayeeName] = useState("");
  const [isCrossHolder, setIsCrossHolder] = useState(true);
  const [amountNum, setAmountNum] = useState("");
  const [amountText, setAmountText] = useState("250,000.00");
  const [memo, setMemo] = useState("");

  const [chequeDetail, setChequeDetail] = useState({
        chequeId: "",
        chequeNo: "",
        status: "",
        pendingAttemptId : "",
        chequeDate: "",
        supplierId: "",
        payee: "",
        amount: "",
        acPayee: "",
        bearer: "",
        memo: "",
  });
  const [chequeData,setChequeData] = useState(chequeDetail);
  
  const [chequeSelected,setChequeSelected] = useState("");

  //console.log(chequeData);

  // อัปเดตข้อมูลในฟอร์มอัตโนมัติเมื่อผู้ใช้คลิกเลือกใบเช็คใบอื่นจากตารางฝั่งซ้าย
  useEffect(() => {
    if (currentCheque) {
      setPayeeName(currentCheque.payee || "");
    }
  }, [currentCheque]);

  const handleOpenCalendar = () => {
    if (dateInputRef.current) {
      if (typeof dateInputRef.current.showPicker === "function") {
        dateInputRef.current.showPicker();
      } else {
        dateInputRef.current.click();
      }
    }
  };


  // ภายในฟังก์ชัน ChequeDetails()
  const [isSearch, setIsSearch] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState(""); // เผื่อเก็บ ID ไปดึง Payment Notes ต่อ

  const openSearch = () => setIsSearch(true);
  const closeSearch = () => setIsSearch(false);

  // ฟังก์ชันรับค่ากลับมาจาก Modal เมื่อผู้ใช้คลิกเลือกรายชื่อ
  const SelectCustomer = (data) => {
    setSelectedSupplierId(data.id);
    setPayeeName(data.name); // นำชื่อผู้รับเงินมาใส่ในช่อง input Payee ทันที

  };

  const keyEnterPress = (e) => {
    if (e.key === "Enter") {
      openSearch();
    }
  };

  return (
    <div className="md:col-span-8 border border-gray-300 rounded p-4 bg-gray-50/50 flex flex-col justify-between">
      <div className="space-y-4">
        <div className="font-semibold text-gray-700 border-b pb-1">Cheque Details</div>

        {/* Top row: A/C Payee and Date */}
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isAcPayee}
              onChange={(e) => setIsAcPayee(e.target.checked)}
              className="w-4 h-4"
            />
            <span>A/C Payee Only</span>
          </label>

          <div className="flex items-center gap-2 relative">
            <input
              type="text"
              value={chequeDate}
              onChange={(e) => setChequeDate(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 w-36 text-right bg-white"
            />

            <input
              type="date"
              ref={dateInputRef}
              value={chequeDate}
              onChange={(e) => setChequeDate(e.target.value)}
              className="absolute opacity-0 pointer-events-none w-0 h-0"
            />

            <span
              onClick={handleOpenCalendar}
              className="border border-gray-300 bg-gray-100 px-2 py-2 rounded cursor-pointer flex items-center justify-center text-gray-600 hover:bg-gray-200"
              title="Select Date"
            >
              <FaCalendarAlt />
            </span>
          </div>
        </div>

        {/* Payee */}
        <div className="flex items-center gap-2">
          <label className="w-20 font-medium">Payee</label>
          <div className="relative flex-1">
            <input
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              onKeyDown={(e) => { keyEnterPress(e) }}
              className="border border-gray-300 rounded px-2 py-1 pr-7 w-full bg-white"
            />

            {/* ปุ่มกากบาทล้างค่า (แสดงเมื่อมีข้อความในช่อง payeeName) */}
            {payeeName && (
              <button
                type="button"
                onClick={() => {
                  setPayeeName("");
                  setSelectedSupplierId(""); // ล้าง ID ผู้รับเงินที่เลือกไว้ด้วย (ถ้ามี)
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
                title="ล้างข้อมูล"
              >
                <CgCloseO />
              </button>
            )}
          </div>
          <button
            type="button"
            className="border border-red-400 px-3 py-1 bg-red-500 text-white hover:bg-red-600 rounded text-xs"
            onClick={openSearch}

          >
            Search
          </button>
        </div>

        {/* Cross Holder */}
        <div className="flex justify-end">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isCrossHolder}
              onChange={(e) => setIsCrossHolder(e.target.checked)}
              className="w-4 h-4"
            />
            <span>A/C Payee &amp; Order</span>
          </label>
        </div>

        {/* Amount */}
        <div className="flex items-center gap-2">
          <label className="w-20 font-medium">Amount</label>
          <input
            type="text"
            value={amountNum}
            onChange={(e) => setAmountNum(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1 flex-1 bg-white text-gray-600"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="w-[300px] shrink-0 font-medium text-right">Amount</label>
          <input
            type="text"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1 flex-1 bg-white text-gray-600"
          />
        </div>

        {/* Memo */}
        <div className="flex items-center gap-2">
          <label className="w-20 font-medium">Memo</label>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1 flex-1 bg-white"
          />
          <button
            type="button"
            className="border border-gray-400 px-3 py-1 bg-white hover:bg-gray-100 rounded text-xs"
          >
            Add Memo...
          </button>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="flex items-center justify-between pt-6 border-t mt-6">
        <button
          type="button"
          onClick={onPrintReport}
          className="border border-green-600 px-4 py-1.5 bg-green-600 text-white hover:bg-green-700 rounded shadow-sm font-medium"
        >
          Print Report
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPreview}
            className="border border-gray-400 px-4 py-1.5 bg-white hover:bg-gray-100 rounded shadow-sm"
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() =>
              onPrintCheck?.({
                isAcPayee,
                chequeDate,
                payeeName,
                isCrossHolder,
                amountNum,
                amountText,
                memo,
              })
            }
            className="border border-blue-600 px-4 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded shadow-sm font-medium"
          >
            Print Check
          </button>
        </div>
      </div>


      <SuppliersModal show={isSearch} onHide={closeSearch} search={payeeName} fill={SelectCustomer} />

    </div>


  );
}