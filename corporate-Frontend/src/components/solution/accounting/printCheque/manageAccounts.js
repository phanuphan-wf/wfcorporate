import React, { useState, useEffect } from "react";

import Axios from "axios";
import useHeader from "../../../hook/useHeader";

import AddNewBank from "./addNewbank";

export default function ManageAccounts() {
    const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
    const bearer = useHeader();
    Axios.defaults.headers.common = {
        Authorization: "Bearer " + bearer,
    };


    const [isOpen, setIsOpen] = useState(false);
    const [banks, setbanks] = useState([]);
    const [accounts, setAccounts] = useState([]);

    const [refresh, setRefresh] = useState(0);
   
    const getAccounts = async () => {
        try {
            const res = await Axios.get(url + "/accounts");
            setAccounts(res.data);
        } catch (error) {
            console.error("Error fetching accounts:", error);
        }
    };

    const handleAccountSaved = async (createdAccount) => {
        //console.log("ค่าที่ได้รับกลับมา:", createdAccount);
        setRefresh((prev) => prev + 1); // แค่เปลี่ยนตัวเลขเพื่อรีเซ็ต component
        await getAccounts();
    };

    useEffect(() => { 
        getAccounts();       
    }, []);


    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="border border-red-500 px-3 py-2 bg-red-200 hover:bg-red-300 text-black rounded text-xs shadow-sm"
            >
                Manage Accounts
            </button>

            {isOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        className="w-full max-w-4xl rounded bg-white shadow-xl border border-gray-200 overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-100 border-b">
                            <h3 className="text-sm font-semibold text-gray-800">
                                Manage Accounts
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-gray-200"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex justify-end px-4 pt-4">
                            <AddNewBank
                                key={refresh}
                                onSuccess={handleAccountSaved}
                            />
                        </div>


                        {/* Table */}
                        <div className="p-4 max-h-[70vh] overflow-auto">
                            {accounts.length === 0 ? (
                                <div className="py-8 text-center text-smtext-gray-500">
                                    ไม่พบข้อมูลบัญชี
                                </div>
                            ) : (
                                <table className="w-full border-collapse border border-gray-300 text-sm">
                                    <thead>
                                        <tr className="bg-green-100 text-left text-black">
                                            <th className="py-2 px-3 border border-gray-300">Accounts ID</th>
                                            <th className="py-2 px-3 border border-gray-300">Account No.</th>
                                            <th className="py-2 px-3 border border-gray-300">Account Name</th>
                                            <th className="py-2 px-3 border border-gray-300">Branch</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {accounts.map((acc) => (
                                            <tr key={acc.accId} className="hover:bg-green-50">
                                                <td className="py-2 px-3 border border-gray-300">{acc.accId}</td>
                                                <td className="py-2 px-3 border border-gray-300">{acc.accNo || "-"}</td>
                                                <td className="py-2 px-3 border border-gray-300">{acc.accName}</td>
                                                <td className="py-2 px-3 border border-gray-300">{acc.bankBr}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end px-4 py-2.5 bg-gray-50 border-t">
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="border border-red-400 px-3 py-1 bg-red-500 text-white hover:bg-red-600 rounded text-xs"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );


}