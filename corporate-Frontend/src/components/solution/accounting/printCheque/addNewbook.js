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

    const { accountDataC, latestBookC } = useContext(dataContext);
    const [selectedAccount, setSelectedAccount] = accountDataC;
    const accountDisplay = selectedAccount.accName + "  " + selectedAccount.accNo

    const [latestBook, setLatestBook] = latestBookC;

    const [checkNumber, setcheckNumber] = useState("all");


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


    const [formData, setFormData] = useState({
        bookNo: "",
        startingNumber: "",
        rangeStart: "",
        rangeEnd: "",
        individualCheckNo: "",
    });

    const closeModal = () => {
        if (!isSubmitting) {
            setIsOpen(false);
            setErrorMsg("");
            setcheckNumber("all");
            setFormData({
                bookNo: "",
                startingNumber: "",
                rangeStart: "",
                rangeEnd: "",
                individualCheckNo: "",
            });
            
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === "checkNumberMode") {
            setcheckNumber(value);
            setFormData((prev) => ({
                ...prev,
                ...(value === "all" && { rangeStart: "", rangeEnd: "", individualCheckNo: "" }),
                ...(value === "range" && { startingNumber: "", individualCheckNo: "" }),
                ...(value === "individual" && { startingNumber: "", rangeStart: "", rangeEnd: "" }),
            }));
            return;
        }

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const accId = selectedAccount?.accId ?? selectedAccount?.accountId ?? selectedAccount?.id;
    const bookNoVal = String(formData.bookNo ?? "").trim();

    const isModeValid =
        checkNumber === "all"
            ? String(formData.startingNumber ?? "").trim() !== ""
            : checkNumber === "range"
                ? String(formData.rangeStart ?? "").trim() !== "" &&
                String(formData.rangeEnd ?? "").trim() !== ""
                : String(formData.individualCheckNo ?? "").trim() !== "";

    const isFormValid = Boolean(accId) && bookNoVal !== "" && isModeValid;

    const handleSubmit = async (e) => {
        e.preventDefault();

        const accountld = selectedAccount.accId;

        let payload;
        if (checkNumber === "all") {
            payload = {
                bookNo: String(formData.bookNo ?? "").trim(),
                firstChequeNo: String(formData.startingNumber ?? "").trim(),
            };
        } else if (checkNumber === "range") {
            payload = {
                bookNo: String(formData.bookNo ?? "").trim(),
                firstChequeNo: String(formData.rangeStart ?? "").trim(),
                lastChequeNo: String(formData.rangeEnd ?? "").trim(),
            };
        } else {
            const chequeNo = String(formData.individualCheckNo ?? "").trim();
            payload = {
                bookNo: String(formData.bookNo ?? "").trim(),
                firstChequeNo: chequeNo,
                lastChequeNo: chequeNo,
            };
        }
       // console.log(payload);
       // console.log(accountld);
        try {
            const res = await Axios.post(url + "/accounts/" + accountld + "/books", payload);
            if (res.status === 200 || res.status === 201) {
                alert("Check number added successfully");
                props.onSuccess?.(res.data); 
                setIsOpen(false);
            }            
        } catch (error) {       
            console.error("Error creating book:", error);
            alert("Unable to save checkbook information.");
        }

    };


    useEffect(() => {
        //console.log(formData);
        // console.log(checkNumber);
    }, [formData]);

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
                        <div className="p-4 text-xs">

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
                                        type="number"
                                        name="bookNo"
                                        //value={formData.bookNo ?? ""}
                                        onChange={handleChange}
                                        placeholder={`เช่น ${Number(latestBook || 0) + 1}`}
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
                                        value={latestBook}
                                        disabled={true}
                                        onChange={handleChange}
                                        placeholder="เช่น 848"
                                        className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-3 md:col-span-2">
                                    <span className="font-medium text-sm text-gray-700 md:w-36 shrink-0 md:pt-2">
                                        Check Number :
                                    </span>

                                    <div className="flex-1 min-w-0 space-y-2.5">
                                        {/* ตัวเลือก 1: Add All Chequebook */}

                                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                            <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer select-none md:w-48 shrink-0">
                                                <input
                                                    type="radio"
                                                    name="checkNumberMode"
                                                    value="all"
                                                    checked={checkNumber === "all"}
                                                    onChange={handleChange}
                                                    className="w-4 h-4 accent-red-600 cursor-pointer"
                                                />
                                                <span className="font-medium">Add All Chequebook</span>
                                            </label>

                                            <div className="flex flex-1 min-w-0 items-center gap-2">
                                                <label
                                                    htmlFor="starting-number"
                                                    className="text-sm text-gray-600 md:w-[120px] shrink-0 md:ml-[95px]"
                                                >
                                                    Starting Number :
                                                </label>
                                                <input
                                                    id="starting-number"
                                                    type="text"
                                                    name="startingNumber"
                                                    value={formData.startingNumber}
                                                    onChange={handleChange}
                                                    disabled={checkNumber !== "all"}
                                                    placeholder="เช่น 000001"
                                                    className="w-full max-w-[270px] border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 ml-3"
                                                />
                                            </div>
                                        </div>


                                        {/* ตัวเลือก 2: Added Since ... To Number ... */}
                                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                            <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer select-none mr-2">
                                                <input
                                                    type="radio"
                                                    name="checkNumberMode"
                                                    value="range"
                                                    checked={checkNumber === "range"}
                                                    onChange={handleChange}
                                                    className="w-4 h-4 accent-red-600 cursor-pointer"
                                                />
                                                <span className="font-medium">Added Since</span>
                                            </label>

                                            <input
                                                id="range-start"
                                                type="text"
                                                name="rangeStart"
                                                value={formData.rangeStart}
                                                onChange={handleChange}
                                                disabled={checkNumber !== "range"}
                                                placeholder="เช่น 011"
                                                className="w-[160px] border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 ml-2"
                                            />

                                            <label htmlFor="range-end" className="text-sm text-gray-600 shrink-0 ml-[25px]">
                                                To Number :
                                            </label>
                                            <input
                                                id="range-end"
                                                type="text"
                                                name="rangeEnd"
                                                value={formData.rangeEnd}
                                                onChange={handleChange}
                                                disabled={checkNumber !== "range"}
                                                placeholder="เช่น 020"
                                                className="w-[265px] border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 ml-2"
                                            />
                                        </div>

                                        {/* ตัวเลือก 3: Add Individual Checks */}
                                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                            <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer select-none mr-2">
                                                <input
                                                    type="radio"
                                                    name="checkNumberMode"
                                                    value="individual"
                                                    checked={checkNumber === "individual"}
                                                    onChange={handleChange}
                                                    className="w-4 h-4 accent-red-600 cursor-pointer"
                                                />
                                                <span className="font-medium">Add Individual Checks</span>
                                            </label>

                                            <label htmlFor="individual-check-no" className="text-sm text-gray-600 shrink-0 ml-[112px]">
                                                Check number :
                                            </label>
                                            <input
                                                id="individual-check-no"
                                                type="text"
                                                name="individualCheckNo"
                                                value={formData.individualCheckNo}
                                                onChange={handleChange}
                                                disabled={checkNumber !== "individual"}
                                                placeholder="เช่น 000018"
                                                className="w-[265px] border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 ml-2"
                                            />
                                        </div>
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
                                    onClick={handleSubmit}
                                    disabled={!isFormValid}
                                    className={`px-4 py-1.5 rounded text-xs transition-colors ${!isFormValid
                                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                                        : "bg-green-600 hover:bg-green-700 text-white cursor-pointer"
                                        }`}
                                >
                                    Add Book
                                </button>

                            </div>
                        </div>

                    </div>
                </div>
            )}
        </>
    );
}
