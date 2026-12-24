import { isItLead } from "../../../../config/itPageAccess";
import React, { createContext, useState, useRef } from "react";
import ReactToPrint from "react-to-print";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../hook/useAuth";
import { canAccessSalesActivity } from "../../sales/activity/salesAccess";

import ContractHeader from "./contractheader";
import ContractCompany from "./contractCompany";
import ContractShow from "./contractShow";
import ContractInfo from "./contractInfo";
import ContractDeco from "./contractDeco";
import ContractProduct from "./contractProduct";
import ContractPrintForm from "./contractPrintForm/contractPrintForm";

export const dataContext = createContext();

export default function ContractPrint({ salesMode = false }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const nav = useNavigate();
  const salesHandoff = salesMode ? state?.salesActivity : null;
  const printContract = useRef(null);

  const tmonth = [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
  ];

  const initContract = {
    conno: "",
    at: "",
    company: "",
    prefix: "",
    name: "",
    pos: "",
    pid: "",
    addr: "",
    tel: "",
    fax: "",
    email: "",
    line: "",
    exname: "",
    venue: "",
    date: "",
    time: "",
    booth: "",
    space: "",
    cost: "",
    costtext: "",
    deposit: "",
    wtndep: "",
    pay1: "",
    wtn1: "",
    pay2: "",
    wtn2: "",
    cheque: "",
    movein1: "",
    mit1: "",
    movein2: "",
    mit2: "",
    moveout1: "",
    mot1: "",
    moveout2: "",
    mot2: "",
    type: "",
    product: "",
    day: new Date().getDate(),
    month: tmonth[new Date().getMonth()],
    year: new Date().getFullYear(),
  };

  const [contract, setContract] = useState(initContract);

  const [selectShow, setSelectShow] = useState({});

  if (salesMode && !isItLead(user) && !canAccessSalesActivity(user)) {
    return <section className="text-red-600">You are not authorized to view this page</section>;
  }

  return (
    <dataContext.Provider
      value={{
        contractC: [contract, setContract],
        selectShowC: [selectShow, setSelectShow],
        salesMode,
        salesHandoff,
      }}
    >
      <section id="contract-print">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <h1 className="text-xl font-medium">Contract Print</h1>
          {salesMode && <button type="button" className="btn-gray px-3 min-h-[38px]" onClick={() => nav("/solution/sales/activity", {
            state: salesHandoff ? { customerId: salesHandoff.customerId, customerName: salesHandoff.customerName } : null
          })}>กลับไป Sales Activity</button>}
        </div>
        {salesHandoff?.proposedBooths != null && <p className="text-sm text-zinc-600 my-2">จำนวนบูธที่เสนอจาก Sales Activity: {salesHandoff.proposedBooths} บูธ</p>}
        <ContractHeader />
        <ContractCompany />
        <ContractShow />
        <ContractInfo />
        <ContractDeco />
        <ContractProduct />
        <ReactToPrint
          trigger={() => (
            <div className="flex justify-end w-full lg:w-3/4">
              <button className="btn-primary px-4 my-4">Print</button>
            </div>
          )}
          content={() => printContract.current}
        />

        <div className="hidden print:block" ref={printContract}>
          <ContractPrintForm />
        </div>
      </section>
    </dataContext.Provider>
  );
}
