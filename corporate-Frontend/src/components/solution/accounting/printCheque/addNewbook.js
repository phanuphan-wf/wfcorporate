import React, { useState, useEffect } from "react";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";

export default function AddNewBook(props) {
    const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
    const bearer = useHeader();

    const [banks, setbanks] = useState([]);

    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const [formData, setFormData] = useState({
        bankId: props.bankId || "",
        accNo: "",
        accName: "",
        bankBr: "",
        accType: 1,
        logo: false,
    });

    const getBank = async () => {
        try {
            const res = await Axios.get(url + "/banks");
            setbanks(res.data);
        } catch (error) {
            console.error("Error fetching banks:", error);
        }
    };

    useEffect(() => {
        if (bearer) {
            Axios.defaults.headers.common["Authorization"] = "Bearer " + bearer;
            if (isOpen) {
                getBank();
            }
        }
    }, [bearer, isOpen]);

    useEffect(() => {
        setFormData((prev) => ({
            ...prev,
            bankId: props.bankId || "",
        }));
    }, [props.bankId]);

    const openModal = () => {
        setErrorMsg("");
        setFormData((prev) => ({
            ...prev,
            bankId: props.bankId || prev.bankId || "",
            accNo: "",
            accName: "",
            bankBr: "",
        }));
        setIsOpen(true);
        if (bearer) {
            getBank();
        }
    };

    // ล้างค่าในฟอร์ม (ปุ่ม Clear)
    const handleClear = () => {
        if (!isSubmitting) {
            setErrorMsg("");
            setFormData((prev) => ({
                ...prev,
                bankId: props.bankId || "",
                accNo: "",
                accName: "",
                bankBr: "",
            }));
        }
    };

    const closeModal = () => {
        if (!isSubmitting) {
            setIsOpen(false);
            setErrorMsg("");
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (errorMsg) setErrorMsg("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault(); // ป้องกันหน้าเว็บรีเฟรช

        // ตรวจสอบว่ากรอกครบทุกช่องหรือยัง
        const missingFields = [];
        if (!formData.bankId) missingFields.push("Bank");
        if (!formData.accNo.trim()) missingFields.push("Account No.");
        if (!formData.accName.trim()) missingFields.push("Account Name");
        if (!formData.bankBr.trim()) missingFields.push("Branch");

        if (missingFields.length > 0) {
            setErrorMsg(`กรุณากรอกข้อมูลให้ครบทุกช่อง: ${missingFields.join(", ")}`);
            return;
        }

        setIsSubmitting(true);
        setErrorMsg("");

        try {
            const payload = {
                bankId: Number(formData.bankId),
                accNo: formData.accNo.trim(),
                accName: formData.accName.trim(),
                bankBr: formData.bankBr.trim(),
                accType: Number(formData.accType) || 1,
                logo: Boolean(formData.logo),
            };

            const res = await Axios.post(url + "/accounts", payload);
            console.log("Account created:", res.data);

            if (typeof props.onSuccess === "function") {
                props.onSuccess(res.data);
            }

            setIsOpen(false);
        } catch (error) {
            console.error("Error creating account:", error);
            const serverMsg =
                error.response?.data?.message ||
                (typeof error.response?.data === "string" ? error.response.data : "") ||
                "ไม่สามารถบันทึกข้อมูลได้ กรุณาตรวจสอบข้อมูลอีกครั้ง";
            setErrorMsg(serverMsg);
        } finally {
            setIsSubmitting(false); // คืนสถานะปุ่มให้กดใหม่ได้เสมอ
        }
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
                    <div className="bg-white rounded-lg shadow-lg w-full max-w-md border border-gray-300 overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-100 border-b">
                            <h3 className="font-semibold text-gray-800 text-sm">
                                Add Account Book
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
                        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
                            {errorMsg && (
                                <div className="bg-red-50 border border-red-400 text-red-700 px-3 py-2 rounded font-medium">
                                    {errorMsg}
                                </div>
                            )}

                            <div>
                                <label className="block font-medium text-gray-700 mb-1">
                                    Bank <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="bankId"
                                    value={formData.bankId}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 bg-white text-sm"
                                >
                                    <option value="">-- เลือกธนาคาร --</option>
                                    {banks.map((b, idx) => (
                                        <option key={b.bankID || idx} value={b.bankID}>
                                            {b.fullName}
                                        </option>
                                    ))}
                                </select>
                            </div>


                            <div>
                                <label className="block font-medium text-gray-700 mb-1">
                                    Account No. <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="accNo"
                                    value={formData.accNo}
                                    onChange={handleChange}
                                    placeholder="เช่น 100-1-06216-2"
                                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block font-medium text-gray-700 mb-1">
                                    Account Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="accName"
                                    value={formData.accName}
                                    onChange={handleChange}
                                    placeholder="ระบุชื่อบัญชี"
                                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block font-medium text-gray-700 mb-1">
                                    Branch <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="bankBr"
                                    value={formData.bankBr}
                                    onChange={handleChange}
                                    placeholder="เช่น ลาดพร้าว 99"
                                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                />
                            </div>

                            {/* Footer Buttons */}
                            <div className="flex justify-end gap-2 pt-3 border-t mt-4">
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    disabled={isSubmitting}
                                    className="border border-red-300 bg-white hover:bg-red-100 text-red-700 px-3 py-1.5 rounded text-xs"
                                >
                                    Clear
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white px-4 py-1.5 rounded text-xs"
                                >
                                    {isSubmitting ? "..." : "add Book"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
