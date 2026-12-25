import React, { useEffect, useState } from "react";
import useHeader from "../../../hook/useHeader";
import Axios from "axios";

import AddSuppliers from "./addSuppliers";
import { FaCalendarAlt, FaTimesCircle } from "react-icons/fa";

// 1. เปลี่ยนชื่อฟังก์ชันขึ้นต้นด้วยตัวพิมพ์ใหญ่
export default function SuppliersModal(props) {
    const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
    const bearer = useHeader();

    // 2. ปรับ key ให้ตรงกับ API: GET /suppliers?search=...
    const [searchParams, setSearchParams] = useState({ search: "" });
    const [suppliers, setSuppliers] = useState([]);

    useEffect(() => {
        if (bearer) {
            Axios.defaults.headers.common["Authorization"] = "Bearer " + bearer;
        }
    }, [bearer]);

    const searchClick = async () => {
        try {
            const res = await Axios.get(url + "/suppliers", { params: searchParams });
            // console.log("ข้อมูล Suppliers:", res.data); // เช็กชื่อฟิลด์จริงใน Console
            setSuppliers(res.data);
        } catch (error) {
            console.error("Error searching suppliers:", error);
        }
    };

    // รับคำค้นหาเริ่มต้นที่ส่งมาจากหน้า ChequeDetails
    useEffect(() => {
        setSearchParams({ search: props.search || "" });
    }, [props.search]);

    // เมื่อเปิด Modal ให้ค้นหาทันที (ถ้ามีคำค้นหา หรือจะให้โหลดทั้งหมดเลยก็ได้)
    useEffect(() => {
        if (props.show) {
            searchClick();
        }
    }, [props.show]);

    // เมื่อคลิกเลือกรายชื่อ
    const nameClick = (item) => {
        props.fill({
            // รองรับทั้ง supplierId หรือ id และ name หรือ supplierName
            id: item.supplierId || item.id || item.cid,
            name: item.name || item.supplierName,
        });
        props.onHide(); // เลือกเสร็จให้ปิด Modal อัตโนมัติ
    };

    const pressEnter = (e) => {
        if (e.key === "Enter") {
            searchClick();
        }
    };

    return (
        <div>
            <div
                id="staticModal"
                tabIndex="-1"
                aria-hidden="true"
                className={`fixed top-0 left-0 right-0 z-50 w-full p-4 overflow-x-hidden overflow-y-auto md:inset-0 h-[calc(100%-1rem)] max-h-full ${props.show ? "" : "hidden"
                    }`}
            >
                <div className="relative w-full max-w-3xl md:max-w-xl lg:max-w-3xl max-h-full top-[100px] left-1/2 -translate-x-1/2">
                    {/* Modal content */}
                    <div className="relative bg-white rounded-lg shadow border border-gray-300">
                        {/* Modal header */}
                        <div className="p-4 border-b rounded-t space-y-3">
                            <div className="flex items-start justify-between">
                                <h3 className="text-lg font-semibold text-gray-900">
                                    Payee / Supplier Search
                                </h3>
                                <button
                                    type="button"
                                    className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
                                    onClick={props.onHide}
                                >
                                    ✕
                                </button>
                            </div>

                            {/* ช่องพิมพ์ค้นหา */}
                            <div className="flex items-center gap-2">
                                <label
                                    htmlFor="searchtxt"
                                    className="text-sm font-medium whitespace-nowrap shrink-0"
                                >
                                    Payee / Supplier Name:
                                </label>
                                <input
                                    id="searchtxt"
                                    type="text"
                                    className="border border-gray-300 rounded px-2 py-1 flex-1 min-w-0 text-sm"
                                    onChange={(e) => setSearchParams({ search: e.target.value })}
                                    value={searchParams.search}
                                    onKeyDown={pressEnter}
                                />


                                <button
                                    type="button"
                                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm cursor-pointer shrink-0"
                                    onClick={searchClick}
                                >
                                    Search
                                </button>
                            </div>
                        </div>

                        {/* Modal body */}
                        <div className="p-4 max-h-[50vh] overflow-y-auto">
                            {suppliers.length === 0 ? (
                                <p className="text-center text-gray-400 text-sm py-4">ไม่พบข้อมูลผู้รับเงิน</p>
                            ) : (
                                <ul>
                                    {suppliers.map((c, idx) => (
                                        <li
                                            key={c.supplierId || c.id || idx}
                                            onClick={() => nameClick(c)}
                                            className="cursor-pointer p-2.5 hover:bg-blue-50 rounded-md transition-all border-b border-gray-100 text-sm"
                                        >
                                            {c.name || c.supplierName}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>


                        {/* Modal footer */}
                        <div className="flex items-center justify-between p-4 border-t border-gray-200 rounded-b">

                            <AddSuppliers/>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    className="text-white bg-red-500 hover:bg-red-700 font-medium rounded-md text-sm px-5 py-2 text-center"
                                    onClick={props.onHide}
                                >
                                    OK
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* Backdrop สีดำด้านหลัง */}
            {props.show && (
                <div className="bg-gray-900 bg-opacity-50 fixed inset-0 z-40"></div>
            )}
        </div>
    );
}