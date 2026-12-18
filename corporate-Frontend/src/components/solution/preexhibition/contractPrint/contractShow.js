import React, { useEffect, useState, useContext, useRef, useCallback } from "react";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";
import { dataContext } from "./contractPrint";

export default function ContractShow() {
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctp;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { contractC, selectShowC, salesMode, salesHandoff } = useContext(dataContext);

  const [contract, setContract] = contractC;
  const [selectShow, setSelectShow] = selectShowC;

  const [show, setShow] = useState([]);
  const [showLoaded, setShowLoaded] = useState(false);
  const [showError, setShowError] = useState("");
  const prefilledActivity = useRef("");

  const getShow = async () => {
    const res = await Axios.get(url + "/getExhibition/false" + (salesMode ? "?sales=true" : "")).then((res) => {
      let data = res.data;
      data.map((d) => {
        if (extMonth(d.startDate) === extMonth(d.endDate)) {
          d.date =
            extDay(d.startDate) +
            "-" +
            extDay(d.endDate) +
            " " +
            extMonth(d.startDate) +
            " " +
            extYear(d.startDate);
        } else {
          d.date =
            extDay(d.startDate) +
            " " +
            extMonth(d.startDate) +
            " - " +
            extDay(d.endDate) +
            " " +
            extMonth(d.endDate) +
            " " +
            extYear(d.startDate);
        }
      });
      setShow(data);
      setShowLoaded(true);
    });
  };

  useEffect(() => {
    getShow().catch(() => setShowError("ไม่สามารถเรียกรายการงานแสดงสินค้าได้"));
  }, []);

  const smonth = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];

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

  const extDay = (d) => {
    let da = d.substring(d.search("-") + 4, d.indexOf("T", d.search("-") + 4));

    return parseInt(da);
  };

  const extMonth = (d) => {
    let mo = d.substring(d.indexOf("-") + 1, d.indexOf("-") + 3);

    return tmonth[mo - 1];
  };

  const extYear = (d) => {
    let ye = d.substring(0, d.search("-"));
    return parseInt(ye) + 543;
  };

  useEffect(() => {
    //console.log("show", show);
  }, [show]);

  const onExhibitionSelect = useCallback((ex) => {
    const e = show.find(e => String(e.exhibitionID) === String(ex));
    if (!e) return;
    setContract(prev => ({
      ...prev,
      exname: e.name,
      venue: e.venueName,
      date: e.date,
      time: e.showTime,
    }));
    setSelectShow(e);
  }, [show, setContract, setSelectShow]);

  useEffect(() => {
    if (!salesHandoff?.activityId || prefilledActivity.current === salesHandoff.activityId ||
        !show.some(e => String(e.exhibitionID) === String(salesHandoff.exhibitionId))) return;
    prefilledActivity.current = salesHandoff.activityId;
    onExhibitionSelect(salesHandoff.exhibitionId);
  }, [show, salesHandoff, onExhibitionSelect]);

  return (
    <section id="contract-show">
      {showError && <p role="alert" className="text-sm text-red-600">{showError}</p>}
      {salesHandoff?.exhibitionId && showLoaded && !selectShow.exhibitionID && !show.some(e => String(e.exhibitionID) === String(salesHandoff.exhibitionId)) &&
        <p role="alert" className="text-sm text-red-600">ไม่พบงานที่ส่งมาจาก Sales Activity ในรายการพิมพ์สัญญา</p>}
      <div className="my-1 flex items-center">
        <label htmlFor="cmb-exhibition" className="w-[150px]">
          งานแสดงสินค้า
        </label>
        <select
          className="cmb"
          id="cmb-exhibition"
          value={selectShow.exhibitionID || "0"}
          onChange={(e) => onExhibitionSelect(e.target.value)}
        >
          <option value="0" disabled hidden>
            select exhibition
          </option>
          {show.map((e, i) => (
            <option key={i} value={e.exhibitionID}>
              {e.name + " (" + e.exhibitionID + ")"}
            </option>
          ))}
        </select>
      </div>
      <div className="my-1 flex items-center">
        <label htmlFor="txt-venue" className="w-[150px]">
          สถานที่จัดแสดงสินค้า
        </label>
        <input
          type="text"
          id="txt-venue"
          className="w-[400px]"
          value={contract.venue}
          readOnly
        />
      </div>
      <div className="my-1 flex items-center max-sm:flex-wrap gap-3">
        <div className="flex items-center">
          <label htmlFor="txt-showdate" className="w-[150px]">
            วันที่จัดแสดง
          </label>
          <input
            type="text"
            id="txt-showdate"
            className="w-[300px]"
            value={contract.date}
            readOnly
          />
        </div>
        <div className="flex items-center">
          <label htmlFor="txt-showdate" className="w-[150px]">
            เวลาจัดแสดง
          </label>
          <input
            type="text"
            id="txt-showdate"
            className="w-[300px]"
            value={contract.time}
            readOnly
          />
        </div>
      </div>
    </section>
  );
}
