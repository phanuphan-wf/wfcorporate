import { useState, useEffect, createContext, useRef} from "react";
import Axios from "axios";

import SelectExhibition from "./selectExhibition";
import PrintOptions from "./PrintOptions";
import Filter from "./Filter";
import Print_all from "./Print_all";
import Without_Zones from "./Without_Zones";
import Without_Sales from "./Without_Sales";
import Summary_Report from "./Summary_Report";


import PrintReport from "./PrintReport";


export const dataContext = createContext();

function CollectionReport() {
  const initFilter = {
    exID: "",
    sales: "0",  
    zone: "0",
    customer: "0",
    payment: "0", 
  };


  const [filter, setFilter] = useState(initFilter);

  const exdata = {   
    exName:"",      
    exDate: "",
    venue: "", 
    data: "",
  };

  const [event, setEvent] = useState(exdata); 

  // useEffect(() =>{
  //   console.log(event);    
  // },[event]);

  const [printOption, setPrintOption] = useState([]);   
  const [preview, setPreview] = useState(0);

  const handlePreview = () => {
    setPreview((prev) => prev + 1); 
  };

  const [payment,setPayment] = useState(0);  
  
  //const [reportlist, setReportlist] = useState([]);
  //console.log(reportlist);   
  const [reportlist, setReportlist] = useState([]);
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_clr;
  const pdfRef = useRef(null);
  const isSummary = printOption?.printOption?.sumReport === true;
  const [summary, setSummary] = useState({ key: "", customers: null, error: "" });
  const [summaryRetry, setSummaryRetry] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const summaryKey = isSummary && filter.exID ? filter.exID : "";

  useEffect(() => {
    if (!summaryKey) {
      setSummary({ key: "", customers: null, error: "" });
      return;
    }
    let active = true;
    const controller = new AbortController();
    setSummary({ key: summaryKey, customers: null, error: "" });
    setGenerationError("");
    Axios.post(url + "/getReport", {
      exID: summaryKey, sales: "0", zone: 0, customer: 0, payment: 0, sumReport: true,
    }, { signal: controller.signal }).then(res => {
      if (!Array.isArray(res.data) || res.data.some(row => !Array.isArray(row.payments) || typeof row.hasContract !== "boolean")) {
        throw new Error("Invalid summary response");
      }
      if (active) setSummary({ key: summaryKey, customers: res.data, error: "" });
    }).catch(() => {
      if (active) setSummary({ key: summaryKey, customers: null, error: "Unable to load summary report." });
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [summaryKey, summaryRetry, url]);

  const customers = summary.key === summaryKey ? summary.customers : null;
  const summaryError = summary.key === summaryKey ? summary.error : "";
  const summaryLoading = Boolean(summaryKey && !customers && !summaryError);

  const generateReport = async () => {
    if (!summaryKey || !customers?.length || generating) return;
    setGenerationError("");
    const tab = window.open("", "_blank");
    if (!tab) {
      setGenerationError("Please allow pop-ups to preview the report.");
      return;
    }
    tab.document.body.textContent = "Preparing report…";
    setGenerating(true);
    try {
      const { openSummaryPreview } = await import("./SummaryPdf");
      await openSummaryPreview(tab, summaryKey, customers);
    } catch {
      if (!tab.closed) tab.document.body.textContent = "Unable to generate PDF. Close this tab and try again.";
      setGenerationError("Unable to generate PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  };



  const getReport = async (params) => {
    if (!filter.exID) return;
    try {

      const res = await Axios.post(url + "/getReport", params);
      if (res.status === 200) {
        setReportlist(res.data);
      }

    } catch (err) {
      console.error("API Error:", err);
    }
  };

  // เรียก API เมื่อกดปุ่ม Preview
  useEffect(() => {
    if (preview) {
      getReport(filter);
    }
  }, [preview]); // ทำงานเมื่อ preview เปลี่ยนเป็น true


  useEffect(() => {
    if(filter.exID == "") {     
      setFilter(initFilter); 
      setReportlist([]);
      setPayment(0);
    }
  }, [filter.exID]);

   useEffect(() => {
     //console.log(filter);
   }, [filter]);

   useEffect(() => {
     //console.log(printOption);
   }, [printOption]);

   useEffect(() => {
     //console.log(payment);
   }, [payment]);

  // ================== 🧾 ส่วนแสดงผล ==================
  return (

      <dataContext.Provider
          value={{
            reportC: [reportlist, setReportlist],
            eventC: [event, setEvent],
            filterC: [filter, setFilter],
            PrintOptionsC: [printOption, setPrintOption],  
            paymentC: [payment, setPayment],
          }}
      >

        <section className="2xl:container pt-1 pb-5 px-5">
          
          <h1 className="text-xl font-semibold mb-2">Collection Report</h1>

          <SelectExhibition/>
        
          <PrintOptions/>
        
          <div className={isSummary ? "hidden" : ""}><Filter/></div>

          <div className="flex justify-end mt-4 gap-2">
              {!isSummary ? (
                <>
                  <button
                    className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded disabled:opacity-50"
                    disabled={!filter.exID}
                    onClick={handlePreview}
                  >
                    Show Report
                  </button>
                  <PrintReport pdfRef={pdfRef}/>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-primary px-3 py-1 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!customers?.length || summaryLoading || generating}
                  onClick={generateReport}
                >
                  {generating ? "Generating…" : "Generate Report"}
                </button>
              )}
          </div>

          {isSummary && generationError && <p className="mt-2 text-red-600 text-sm" role="alert">{generationError}</p>}

          <div ref={pdfRef} className="mt-4">

            {(printOption?.printOption?.printAll === true) && (
              <Print_all preview={preview} />
            )}

            {(printOption?.printOption?.wSale === true) && (
              <Without_Sales preview={preview} />
            )}                    
                        
            {(printOption?.printOption?.wZone === true) && (
              <Without_Zones preview={preview} />
            )}            

            {(printOption?.printOption?.sumReport === true) && (
              <Summary_Report
                customers={customers}
                loading={summaryLoading}
                error={summaryError}
                onRetry={() => setSummaryRetry(value => value + 1)}
              />
            )}
           
          </div>
          

        </section>

      </dataContext.Provider>
  );
}

export default CollectionReport;
