import React, { createContext, useEffect, useState } from "react";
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

  const nav = useNavigate();
  const { state } = useLocation();

  const finishWizard = () => {
    const centralCustomer = Number(user?.Dept) === 2 && Number(user?.ALevel) === 1;
    nav(state.fromSales ? "/solution/sales/activity" : "/solution/datawarehouse/addnewcustomer", {
      replace: true,
      state: state.fromSales ? (centralCustomer ? { centralCustomerCreated: true } : { customerId: cusID, customerName: customer.name }) : null,
    });
  };

  const navSignname = () => {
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
        </div>
        <ProductInput />
        <ProductList />
        {cid != undefined && (
          <div className="flex justify-end mt-4">
            <button
              className="btn-primary bg-slate-400 border-slate-400 hover:border-slate-400 hover:bg-white hover:text-slate-400 px-1"
              onClick={navSignname}
            >
              {state?.customerWizard ? "Back to Contact Person" : "Add Sign Person"}
            </button>
            {state?.customerWizard && <button className="btn-green ml-2" onClick={finishWizard}>Finish / Skip</button>}
          </div>
        )}
      </section>
    </dataContext.Provider>
  );
}
