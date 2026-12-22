import React, { useState, useEffect, useContext } from "react";
import { dataContext } from "./printCheque";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";


export default function AddNewBook(props) {
    const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
    const bearer = useHeader();

    Axios.defaults.headers.common = {
        Authorization: "Bearer " + bearer,
    };

    const { accountDataC } = useContext(dataContext);
    const [selectedAccount, setSelectedAccount] = accountDataC;
    const accountDisplay = selectedAccount.accName + "  " + selectedAccount.accNo

    const [banks, setbanks] = useState([]);

    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");




    const openModal = () => {
        setErrorMsg("");
        setIsOpen(true);
    };

    // ล้างค่าในฟอร์ม (ปุ่ม Clear)
    const handleClear = () => {
        if (!isSubmitting) {
            setErrorMsg("");
        }
    };

    const closeModal = () => {
        if (!isSubmitting) {
            setIsOpen(false);
            setErrorMsg("");
        }
    };

    const handleChange = (e) => {
        if (errorMsg) setErrorMsg("");
    };

    const handleSubmit = async (e) => {

    };



    return (
        <>
            <button
                type="button"
                onClick={openModal}
                className="border border-green-500 px-3 py-2 bg-green-200 hover:bg-green-300 text-black rounded text-xs shadow-sm"
            >
                Add New Book &gt;&gt;
            </button>

            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-lg shadow-lg w-full max-w-4xl border border-gray-300 overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-100 border-b">
                            <h3 className="font-semibold text-gray-800 text-sm">
                               Cheque Book Add
                            </h3>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="text-gray-500 hover:text-red-600 text-sm px-1"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleSubmit} className="p-4 text-xs">
                            {errorMsg && (
                                <div className="bg-red-50 border border-red-400 text-red-700 px-3 py-2 rounded font-medium mb-4">
                                    {errorMsg}
                                </div>
                            )}


                            {/* แถวบน: Account Number */}
                            <div className="md:flex md:items-center gap-3 mb-4">
                                <label
                                    htmlFor="bank-id"
                                    className="block font-medium text-sm text-gray-700 md:w-36 shrink-0 mb-1 md:mb-0"
                                >
                                    Account Number :
                                </label>
                                <input
                                    id="bank-id"
                                    name="bankId"
                                    value={accountDisplay}
                                    disabled={true}
                                    className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 bg-gray-100 text-gray-700 text-sm cursor-not-allowed"
                                />
                            </div>

                            {/* แถวล่าง: 2 คอลัมน์ */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3">
                                    <label
                                        htmlFor="book-no"
                                        className="font-medium text-sm text-gray-700 md:w-36 shrink-0"
                                    >
                                        Checkbook No. :
                                    </label>
                                    <input
                                        id="book-no"
                                        type="text"
                                        name="bookNo"
                                        //value={formData.bookNo ?? ""}
                                        onChange={handleChange}
                                        placeholder="เช่น 849"
                                        className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm "
                                    />
                                </div>

                                <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3">
                                    <label
                                        htmlFor="latest-book"
                                        className="font-medium text-sm text-gray-700 md:w-36 shrink-0"
                                    >
                                        Latest Check Book :
                                    </label>
                                    <input
                                        id="latest-book"
                                        type="text"
                                        name="latestBookNo"
                                        // value={formData.latestBookNo ?? ""}
                                        onChange={handleChange}
                                        placeholder="เช่น 848"
                                        className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                    />
                                </div>
                            </div>

                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
  <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3 md:col-span-2">
    <label
      htmlFor="check-number-mode"
      className="font-medium text-sm text-gray-700 md:w-36 shrink-0"
    >
      Check Number :
    </label>

    <div className="flex flex-wrap items-center gap-4">
      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
        <input
          type="radio"
          name="checkNumberMode"
          value="auto"
          //checked={formData.checkNumberMode === "auto"}
          onChange={handleChange}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
        <span>Add All Chequebook</span>
      </label>

      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
        <input
          type="radio"
          name="checkNumberMode"
          value="manual"
          //checked={formData.checkNumberMode === "manual"}
          onChange={handleChange}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
        <span>Added since</span> <span>To number </span>
      </label>

      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
        <input
          type="radio"
          name="checkNumberMode"
          value="range"
          //checked={formData.checkNumberMode === "range"}
          onChange={handleChange}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
        <span>Add individual checks</span>
      </label>
    </div>
  </div>
</div>




                            {/* Footer Buttons */}
                            <div className="flex justify-end gap-2 pt-3 border-t mt-4">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="border border-red-300 bg-white hover:bg-red-100 text-red-700 px-3 py-1.5 rounded text-xs"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white px-4 py-1.5 rounded text-xs"
                                >
                                   Add Book 
                                </button>
                            </div>
                        </form>

                    </div>
                </div>
            )}
        </>
    );
}
