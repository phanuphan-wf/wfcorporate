import React, { useEffect, useState } from "react";
import useHeader from "../../../hook/useHeader";
import Axios from "axios";


export default function AddSuppliers(props) {
    const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
    const bearer = useHeader();

    Axios.defaults.headers.common = {
        Authorization: "Bearer " + bearer,
    };

    const [isOpen, setIsOpen] = useState(false);

    const closeModal = () => {
        handleClear();
        setIsOpen(false);
    };

    const [typeList, setTypeList] = useState([]);

    const getSupplierTypes = async () => {
        try {
            const res = await Axios.get(url + "/supplier-types");
            setTypeList(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const supplier = {
        typeId: "",
        supplier_name: "",
        address: "",
        street: "",
        subDistrict: "",
        district: "",
        province: "",
        postal: "",
        tel: "",
        fax: "",
        web: "",
        email: "",
        taxId: "",
        taxName: "",
        headOffice: true,
        subBranch: "",
    };

    const [supplierData, setSupplierData] = useState(supplier);


    const handleSupplierChange = (e) => {
        const { name, value, type, checked } = e.target;
        setSupplierData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleClear = (e) => {
        setSupplierData(supplier);
    };
    const isSupplierValid = (supplierData.typeId).trim() && (supplierData.supplier_name ?? "").trim();

    const PostSuppliers = async () => {
        try {

        } catch (error) {

        }
    };

    const handleAdd = async (e) => {
        e?.preventDefault?.();

        const trim = (v) => String(v ?? "").trim();
        const typeId = trim(supplierData.typeId);
        const supplier_name = trim(supplierData.supplier_name);
        const hasExtraAddressData = [
            supplierData.street,
            supplierData.subDistrict,
            supplierData.district,
            supplierData.province,
            supplierData.postal,
            supplierData.tel,
            supplierData.fax,
            supplierData.web,
            supplierData.email,
            supplierData.taxId,
            supplierData.taxName,
            //supplierData.headOffice,
            supplierData.subBranch,
        ].some((val) => trim(val) !== "");

        let payload;

        if (!hasExtraAddressData) {
            payload = {
                typeId: Number(typeId),
                name:supplier_name,
                address: null,
            };
        } else {
            payload = {
                typeId: Number(typeId),
                name:supplier_name,
                address: {
                    street: trim(supplierData.street),
                    subDistrict: trim(supplierData.subDistrict),
                    district: trim(supplierData.district),
                    province: trim(supplierData.province),
                    postal: trim(supplierData.postal),
                    tel: trim(supplierData.tel),
                    fax: trim(supplierData.fax),
                    web: trim(supplierData.web),
                    email: trim(supplierData.email),
                    taxId: trim(supplierData.taxId),
                    taxName: trim(supplierData.taxName),
                    headOffice: Boolean(supplierData.headOffice),
                    subBranch: trim(supplierData.subBranch) || "000",
                },
            };
        }

        console.log(payload);

        try {
            const res = await Axios.post( url + "/suppliers",payload);
            handleClear();
        } catch (error) {
            console.error(error);
            closeModal();
        }

    };

    useEffect(() => {
        getSupplierTypes();
        //console.log(typeList);
    }, [isOpen]);

    useEffect(() => {
      //  console.log(supplierData);
    }, [supplierData]);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                //disabled={isSubmitting}
                className="text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed font-medium rounded-md text-sm px-5 py-2 text-center transition-colors"
            >
                Add Suppliers
            </button>

            {isOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/50 p-4 overflow-y-auto"
                    onClick={closeModal}
                >
                    <div
                        className="fixed w-full max-w-3xl md:max-w-xl lg:max-w-3xl max-h-[calc(100vh-120px)] top-[100px] left-1/2 -translate-x-1/2 rounded-lg bg-white shadow-xl border border-gray-200 overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                            <h3 className="text-sm font-semibold text-gray-800">
                                Add Supplier
                            </h3>
                            <button
                                type="button"
                                onClick={closeModal}
                                // disabled={isSubmitting}
                                className="text-gray-400 hover:text-gray-600 text-lg leading-none"
                                aria-label="Close modal"
                            >
                                ✕
                            </button>
                        </div>



                        {/* Body */}
                        <div className="p-4 space-y-3 text-xs">
                            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                <label
                                    htmlFor="supplier-name"
                                    className="text-sm text-gray-700 md:w-36 shrink-0"
                                >
                                    Supplier Name :
                                </label>
                                <select
                                    id="supplier-type"
                                    name="typeId"
                                    value={supplierData.typeId}
                                    onChange={handleSupplierChange}
                                    className="w-full md:w-44 shrink-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-red-600 focus:border-red-600"
                                >
                                    <option value="">-- เลือกประเภท --</option>
                                    {typeList.map((type) => (
                                        <option key={type.typeID} value={type.typeID}>
                                            {type.typeName}
                                            {type.typeEnd ? ` ${type.typeEnd}` : ""}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    id="supplier-name"
                                    name="supplier_name"
                                    type="text"
                                    value={supplierData.supplier_name}
                                    onChange={handleSupplierChange}
                                    placeholder="กรอกชื่อผู้ขาย / Supplier"
                                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm"
                                />
                            </div>

                            {/* ที่อยู่และข้อมูลติดต่อ */}
                            <div className=" border-t border-gray-100 space-y-2.5">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                                    <label htmlFor="street" className="text-sm text-gray-700 md:w-36 shrink-0">
                                        Street :
                                    </label>
                                    <input
                                        id="street"
                                        name="street"
                                        type="text"
                                        value={supplierData.street}
                                        onChange={handleSupplierChange}
                                        placeholder="เช่น 123 ถนนตัวอย่าง"
                                        className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="subDistrict" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Sub-district :
                                        </label>
                                        <input
                                            id="subDistrict"
                                            name="subDistrict"
                                            type="text"
                                            value={supplierData.subDistrict}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="district" className="text-sm text-gray-700 md:w-28 shrink-0">
                                            District :
                                        </label>
                                        <input
                                            id="district"
                                            name="district"
                                            type="text"
                                            value={supplierData.district}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="province" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Province :
                                        </label>
                                        <input
                                            id="province"
                                            name="province"
                                            type="text"
                                            value={supplierData.province}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="postal" className="text-sm text-gray-700 md:w-28 shrink-0">
                                            Postal Code :
                                        </label>
                                        <input
                                            id="postal"
                                            name="postal"
                                            type="number"
                                            value={supplierData.postal}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="tel" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Tel :
                                        </label>
                                        <input
                                            id="tel"
                                            name="tel"
                                            type="number"
                                            value={supplierData.tel}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="fax" className="text-sm text-gray-700 md:w-28 shrink-0">
                                            Fax :
                                        </label>
                                        <input
                                            id="fax"
                                            name="fax"
                                            type="number"
                                            value={supplierData.fax}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="email" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Email :
                                        </label>
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            value={supplierData.email}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="web" className="text-sm text-gray-700 md:w-28 shrink-0">
                                            Website :
                                        </label>
                                        <input
                                            id="web"
                                            name="web"
                                            type="text"
                                            value={supplierData.web}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="taxId" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Tax ID :
                                        </label>
                                        <input
                                            id="taxId"
                                            name="taxId"
                                            type="number"
                                            value={supplierData.taxId}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="taxName" className="text-sm text-gray-700 md:w-28 shrink-0">
                                            Tax Name :
                                        </label>
                                        <input
                                            id="taxName"
                                            name="taxName"
                                            type="text"
                                            value={supplierData.taxName}
                                            onChange={handleSupplierChange}
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-2">
                                        <label htmlFor="subBranch" className="text-sm text-gray-700 md:w-36 shrink-0">
                                            Sub-branch :
                                        </label>
                                        <input
                                            id="subBranch"
                                            name="subBranch"
                                            type="text"
                                            value={supplierData.subBranch}
                                            onChange={handleSupplierChange}
                                            placeholder="000"
                                            className="w-full flex-1 min-w-0 border border-gray-300 rounded px-2.5 py-1.5 text-sm bg-white"
                                        />
                                    </div>

                                    <div className="flex items-center gap-2 md:pl-28">
                                        <input
                                            id="headOffice"
                                            name="headOffice"
                                            type="checkbox"
                                            checked={(supplierData.headOffice)}
                                            onChange={handleSupplierChange}
                                            className="w-4 h-4 accent-red-600 cursor-pointer"
                                        />
                                        <label htmlFor="headOffice" className="text-sm text-gray-700 cursor-pointer">
                                            Head Office
                                        </label>
                                    </div>
                                </div>
                            </div>

                        </div>


                        {/* Footer */}
                        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
                            <button
                                type="button"
                                onClick={closeModal}
                                //disabled={isSubmitting}
                                className="text-white bg-red-500 hover:bg-red-700 disabled:opacity-50 font-medium rounded-md text-sm px-4 py-1.5 transition-colors"
                            >
                                Cancel
                            </button>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="text-white bg-gray-600 hover:bg-gray-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed font-medium rounded-md text-sm px-4 py-1.5 transition-colors"
                                >
                                    Clear
                                </button>

                                <button
                                    type="button"
                                    onClick={handleAdd}
                                    disabled={!isSupplierValid}
                                    className="text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed font-medium rounded-md text-sm px-4 py-1.5 transition-colors"
                                >
                                    Add
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </>
    );

}