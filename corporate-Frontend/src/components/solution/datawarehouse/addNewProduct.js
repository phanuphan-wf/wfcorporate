import React, { createContext, useEffect, useRef, useState } from "react";
import useHeader from "../../hook/useHeader";
import { useAuth } from "../../hook/useAuth";
import Axios from "axios";
import { useParams, useNavigate, useLocation } from "react-router-dom";

import ProductInput from "./addNewProduct/productInput";
import ProductList from "./addNewProduct/productList";

export const dataContext = createContext();

export default function AddNewProduct(props) {
  const { user } = useAuth();
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { cid } = useParams();

  const [customer, setCustomer] = useState({});

  const getCustomer = async () => {
    try {
      const res = await Axios.get(url + "/getCustomer/" + cusID);
      setCustomer(res.data);
    } catch { setCustomer({}); }
  };

  const [cusID, setCusID] = useState(0);

  useEffect(() => {
    if (props.cid) {
      setCusID(props.cid);
    }
  }, [props.cid]);

  useEffect(() => {
    if (cid) {
      setCusID(cid);
    }
  }, [cid]);

  useEffect(() => {
    if (cusID) {
      getCustomer();
    }
  }, [cusID]);

  const [upload, setUpload] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savedProduct, setSavedProduct] = useState(null);

  const nav = useNavigate();
  const { state } = useLocation();

  const wizard = !!state?.customerWizard && !!cid && !props.edit;
  const inputRef = useRef(null);
  const [draft, setDraft] = useState({ pending: false, valid: true });
  const canContinue = async () => !savingProduct && (!wizard || !draft.pending || (draft.valid && await inputRef.current?.savePending()));

  const finishWizard = async () => {
    if (!await canContinue()) return;
    const centralCustomer = Number(user?.Dept) === 2 && Number(user?.ALevel) === 1;
    nav(state.fromSales ? "/solution/sales/activity" : "/solution/datawarehouse/addnewcustomer", {
      replace: true,
      state: state.fromSales ? (centralCustomer ? { centralCustomerCreated: true } : { customerId: cusID, customerName: customer.name }) : null,
    });
  };

  const navSignname = async () => {
    if (!await canContinue()) return;
    nav("/solution/datawarehouse/addnewsign/" + cusID, { state });
  };

  const initProduct = {
    CustomerID: 0,
    Name: "",
    Detail: "",
    Brand: "",
    Picture: "",
  };

  const [product, setProduct] = useState(initProduct);

  return (
    <dataContext.Provider
      value={{
        cusIDC: [cusID, setCusID],
        uploadC: [upload, setUpload],
        productC: [product, setProduct],
        savingProductC: [savingProduct, setSavingProduct],
        savedProductC: [savedProduct, setSavedProduct],
      }}
    >
      <section id="customer-signname" className="xl:container">
        <div className="my-3">
          {state?.customerWizard && cid && <p className="text-sm text-gray-500">Customer Data · Step 3 of 3</p>}
          <h1 className="text-2xl">Customer Data</h1>
        </div>
        <div className="text-lg">Customer Products</div>
        <div className="flex items-center gap-2 mt-4">
          <div>Customer Name :</div>
          <div>{customer.name}</div>
          <div>Nickname: {customer.nickname || "—"}</div>
        </div>
        <div className={wizard ? "border rounded-lg p-3 sm:p-4 mt-4" : ""}>
          {wizard && <><h2 className="font-medium">Product Details</h2><p className="text-sm text-gray-500">Optional. Leave blank to continue, or use Save &amp; Add Another for multiple products.</p></>}
          <ProductInput ref={inputRef} wizard={wizard} onPendingChange={setDraft} />
        </div>
        <div className={wizard ? "border rounded-lg p-3 sm:p-4 mt-4" : ""}>
          <ProductList />
        </div>
        {cid != undefined && (
          <div className={wizard ? "flex flex-wrap items-center justify-end gap-2 mt-4 pt-3 border-t" : "flex justify-end mt-4"}>
            {wizard && draft.pending && !draft.valid && <span className="text-sm text-red-600 mr-auto">Product name is required before continuing.</span>}
            <button
              className="btn-primary bg-slate-400 border-slate-400 hover:border-slate-400 hover:bg-white hover:text-slate-400 px-1"
              type="button" disabled={savingProduct || (wizard && draft.pending && !draft.valid)}
              onClick={navSignname}
            >
              {wizard ? (draft.pending ? "Save & Back" : "Back to Contact Person") : "Add Sign Person"}
            </button>
            {wizard && <button className="btn-green px-3 disabled:opacity-50" type="button" disabled={savingProduct || (wizard && draft.pending && !draft.valid)} onClick={finishWizard}>{draft.pending ? "Save & Finish" : "Finish"}</button>}
          </div>
        )}
      </section>
    </dataContext.Provider>
  );
}
