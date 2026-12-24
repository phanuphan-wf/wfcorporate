import React, { createContext, useEffect, useRef, useState } from "react";
import useHeader from "../../hook/useHeader";
import Axios from "axios";
import { useParams } from "react-router-dom";

import SignInput from "./addNewSign/signInput";
import SignList from "./addNewSign/signList";

import { useNavigate, useLocation } from "react-router-dom";

export const dataContext = createContext();

export default function AddNewSign(props) {
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { cid } = useParams();

  const edit = props.edit;

  const cusID = edit ? props.cid : cid;

  const [customer, setCustomer] = useState({});

  const initSignname = {
    billing: false,
    contact: false,
    customerID: 0,
    name: "",
    personalID: "",
    picture: 0,
    position: "",
    sign: false,
    signature: 0,
    tel: "",
    line: "",
    email: "",
  };

  const [signname, setSignname] = useState(initSignname);

  useEffect(() => {
    let active = true;
    setCustomer({});
    if (cusID) {
      Axios.get(url + "/getCustomer/" + cusID)
        .then(res => { if (active) setCustomer(res.data || {}); })
        .catch(() => { if (active) setCustomer({}); });
    }
    return () => { active = false; };
  }, [cusID, url]);

  const [upload, setUpload] = useState(false);

  const nav = useNavigate();
  const { state } = useLocation();

  const wizard = !!state?.customerWizard && !edit;
  const inputRef = useRef(null);
  const [draft, setDraft] = useState({ pending: false, valid: true });
  const [saving, setSaving] = useState(false);
  const navProduct = async () => {
    if (saving || (wizard && draft.pending && (!draft.valid || !await inputRef.current?.savePending()))) return;
    nav("/solution/datawarehouse/addnewproduct/" + cusID, { state });
  };

  const [editlist, setEditlist] = useState(false);

  //console.log(signname);

  return (
    <dataContext.Provider
      value={{
        cusID,
        uploadC: [upload, setUpload],
        signnameC: [signname, setSignname],
        editlistC: [editlist, setEditlist],
        savingSignC: [saving, setSaving],
      }}
    >
      <section id="customer-signname" className="xl:container">
        <div className="my-3">
          {state?.customerWizard && !edit && <p className="text-sm text-gray-500">Customer Data · Step 2 of 3</p>}
          <h1 className="text-2xl">Customer Data</h1>
        </div>
        <div className="text-lg">Customer Sign Person</div>
        <div className="flex items-center gap-2 mt-4">
          <div>Customer Name :</div>
          <div>{customer.name}</div>
          <div>Nickname: {customer.nickname || "—"}</div>
        </div>
        <div className={wizard ? "border rounded-lg p-3 sm:p-4 mt-4" : ""}>
          {wizard && <><h2 className="font-medium">Contact Person Details</h2><p className="text-sm text-gray-500">Optional. Leave blank to continue, or use Save &amp; Add Another for multiple contacts.</p></>}
          <SignInput ref={inputRef} wizard={wizard} onPendingChange={setDraft} />
        </div>
        <fieldset disabled={saving} className={wizard ? "border rounded-lg p-3 sm:p-4 mt-4 min-w-0" : "min-w-0"}>
          <SignList />
        </fieldset>
        {!edit && (
          <div className={wizard ? "flex flex-wrap items-center justify-end gap-2 mt-4 pt-3 border-t" : "flex justify-end mt-4"}>
            {wizard && draft.pending && !draft.valid && <span className="text-sm text-red-600 mr-auto">Name is required before continuing.</span>}
            <button
              className={wizard ? "btn-green px-3 disabled:opacity-50" : "btn-primary bg-slate-400 border-slate-400 hover:border-slate-400 hover:bg-white hover:text-slate-400 px-1"}
              type="button" disabled={saving || (wizard && draft.pending && !draft.valid)}
              onClick={navProduct}
            >
              {wizard ? (draft.pending ? "Save & Next" : "Next: Products") : "Add Products"}
            </button>
          </div>
        )}
      </section>
    </dataContext.Provider>
  );
}
