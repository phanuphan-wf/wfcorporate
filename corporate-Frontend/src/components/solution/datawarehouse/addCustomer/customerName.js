import React, { useContext, useEffect, useState } from "react";
import useHeader from "../../../hook/useHeader";
import Axios from "axios";
import { dataContext } from "../addNewCus";

export default function CustomerName(props) {
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { customerNameC, setDuplicate } = useContext(dataContext);
  const [customerName, setCustomerName] = customerNameC;

  const [ctype, setCtype] = useState([]);

  const getType = async () => {
    const res = await Axios.get(url + "/getCType").then((r) =>
      setCtype(r.data)
    );
  };

  useEffect(() => {
    getType();
  }, []);

  const [matches, setMatches] = useState([]);
  const [status, setStatus] = useState("");
  useEffect(() => {
    const q = customerName.Name.trim();
    setMatches([]);
    setDuplicate(false);
    setStatus(q.length >= 3 ? "loading" : "");
    if (q.length < 3) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await Axios.get(url + "/customerNameMatches", {
          params: { q }, headers: { Authorization: "Bearer " + bearer },
        });
        if (!active) return;
        setMatches(res.data);
        setDuplicate(res.data.some(item => item.exact));
        setStatus("ready");
      } catch {
        if (active) setStatus("error");
      }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [customerName.Name, url, bearer, setDuplicate]);

  return (
    <div
      id="customer-input"
      className="flex items-center justify-between gap-2 max-md:flex-wrap md:w-3/4"
    >
      <div id="customer-name" className="flex gap-2 items-start flex-auto min-w-0 max-md:w-full">
        <label htmlFor="txtname" className="w-fit min-w-fit">
          Customer Name
        </label>
        <div className="flex-1 min-w-0">
        <input
          id="txtname"
          className="w-full"
          onChange={(e) =>
            setCustomerName({ ...customerName, Name: e.target.value })
          }
          value={customerName.Name}
        />
        <label htmlFor="txtNickname" className="block mt-2">Nickname</label>
        <input id="txtNickname" className="w-full" value={customerName.Nickname || ""} onChange={(e) => setCustomerName({ ...customerName, Nickname: e.target.value })} />
        {status === "loading" && <p className="text-xs text-gray-500">Checking customer names...</p>}
        {status === "error" && <p className="text-xs text-red-600">Unable to check names. The server will verify when saving.</p>}
        {matches.length > 0 && <div className="border rounded-md mt-1 p-2 max-h-52 overflow-auto bg-white">
          <div className="text-sm font-medium">Existing customers — check before adding</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-zinc-500"><span>Customer Name</span><span>Nickname</span></div>
          {matches.map((item, i) => <div key={i} className={"grid grid-cols-2 gap-2 py-1 text-sm break-words " + (item.exact ? "text-red-600 font-semibold" : "")}><span>{item.name}{item.exact ? " — Already exists" : ""}</span><span>{item.nickname || "—"}</span></div>)}
        </div>}
        {status === "ready" && matches.length === 0 && <p className="text-xs text-green-700">No similar names found.</p>}
        </div>
      </div>
      <div
        id="customer-type"
        className="flex gap-2 items-center flex-auto md:max-w-fit"
      >
        <label htmlFor="cmbtype" className="w-fit min-w-fit">
          Customer Type
        </label>
        <select
          id="cbmtype"
          className="cmb min-w-fit"
          onChange={(e) =>
            setCustomerName({ ...customerName, TypeID: e.target.value })
          }
          value={customerName.TypeID}
        >
          <option value={"0"} hidden disabled>
            select type
          </option>
          {ctype.map((t, i) => (
            <option value={t.id} key={"customerType-" + i}>
              {t.id == 1 ? "none" : t.type}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
