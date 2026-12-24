import React, { createContext, useState } from "react";
import CustomerName from "./addCustomer/customerName";
import CustomerAddr from "./addCustomer/customerAddr";
import useHeader from "../../hook/useHeader";
import Axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";

export const dataContext = createContext();

const initCustomerA = {
  Street: "", SubDistrict: "", District: "", Province: "", Postal: "",
  Tel: "", Fax: "", web: "", email: "", TaxID: "", TaxName: "", Branch: "1", subBranch: "000",
};
const initCustomerName = {
  TypeID: 1, Name: "", Nickname: "", logo: "", FromExhibition: "WorldFair", newcus: false,
};

export default function AddNewCus() {
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  const nav = useNavigate();
  const { state } = useLocation();
  const [customerA, setCustomerA] = useState(initCustomerA);
  const [customerName, setCustomerName] = useState(() => ({ ...initCustomerName, Name: state?.customerName || "" }));
  const [duplicate, setDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const clearData = () => {
    setCustomerName(initCustomerName);
    setCustomerA(initCustomerA);
    setDuplicate(false);
    setError("");
  };

  const submitData = async () => {
    if (busy) return;
    if (!customerName.Name.trim() || Number(customerName.TypeID) === 0) {
      setError("Please enter customer name and select customer type.");
      return;
    }
    if (duplicate) {
      setError("Customer already exists in the system. Please contact the administrator if you cannot access it.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await Axios.post(url + "/addNewCus", {
        ...customerName, Name: customerName.Name.trim(), Address: customerA,
      }, { headers: { Authorization: "Bearer " + bearer } });
      nav("/solution/datawarehouse/addnewsign/" + response.data, {
        replace: true, state: { customerWizard: true, fromSales: !!state?.fromSales },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Cannot add new customer. Please contact administrator.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dataContext.Provider value={{ customerNameC: [customerName, setCustomerName], customerAC: [customerA, setCustomerA], setDuplicate }}>
      <section id="customer-data" className="xl:container pb-6">
        <div className="my-3">
          <div className="text-sm text-gray-500">Customer Data · Step 1 of 3</div>
          <h1 className="text-2xl">Add New Customer</h1>
          <p className="text-sm text-gray-600">Customer name is required. Customer type defaults to none; other details can be added later.</p>
        </div>
        <CustomerName />
        <CustomerAddr />
        <div className="flex items-center gap-2 mt-2 w-full md:w-3/4 justify-end">
          <input type="checkbox" id="newcustomer" className="accent-red-500" onChange={(e) => setCustomerName({ ...customerName, newcus: e.target.checked })} checked={customerName.newcus} />
          <label htmlFor="newcustomer">Not a new customer</label>
        </div>
        {error && <p role="alert" className="text-red-600 mt-3">{error}</p>}
        <div className="flex flex-wrap gap-2 justify-between mt-4 w-full md:w-3/4">
          <button className="btn-primary" disabled={busy} onClick={clearData}>Clear Data</button>
          {state?.fromSales && <button className="btn-primary" disabled={busy} onClick={() => nav("/solution/sales/activity")}>Cancel</button>}
          <button className="btn-green" disabled={busy || duplicate} onClick={submitData}>{busy ? "Saving..." : "Save & Next"}</button>
        </div>
      </section>
    </dataContext.Provider>
  );
}
