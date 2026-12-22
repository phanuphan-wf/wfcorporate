import React, { useContext, useEffect, useState } from "react";
import useHeader from "../../../hook/useHeader";
import Axios from "axios";
import { dataContext } from "../editCus";

export default function CustomerAddr(props) {
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };
  const { customerAC } = useContext(dataContext);
  const [customerA, setCustomerA] = customerAC;

  const [province, setProvince] = useState([]);
  const [district, setDistrict] = useState([]);
  const [subdistrict, setSubdistrict] = useState([]);
  const [regionError, setRegionError] = useState("");
  const selectedProvince = province.find(p => p.name === customerA.Province);
  const selectedDistrict = district.find(d => d.name === customerA.District);

  useEffect(() => {
    let active = true;
    Axios.get(url + "/getProvince").then(r => { if (active) setProvince(r.data || []); })
      .catch(() => { if (active) setRegionError("Unable to load provinces."); });
    return () => { active = false; };
  }, [url]);
  useEffect(() => {
    setDistrict([]);
    setSubdistrict([]);
    if (!selectedProvince?.id) return;
    let active = true;
    Axios.get(url + "/getDistrict/" + selectedProvince.id).then(r => { if (active) setDistrict(r.data || []); })
      .catch(() => { if (active) setRegionError("Unable to load districts."); });
    return () => { active = false; };
  }, [url, selectedProvince?.id]);
  useEffect(() => {
    setSubdistrict([]);
    if (!selectedDistrict?.id) return;
    let active = true;
    Axios.get(url + "/getSubDistrict/" + selectedDistrict.id).then(r => { if (active) setSubdistrict(r.data || []); })
      .catch(() => { if (active) setRegionError("Unable to load subdistricts."); });
    return () => { active = false; };
  }, [url, selectedDistrict?.id]);

  const regionValue = value => value === "0" ? "" : (value || "");
  const provinceChange = name => setCustomerA(prev => ({ ...prev, Province: name, District: "", SubDistrict: "", Postal: "" }));
  const districtChange = name => setCustomerA(prev => ({ ...prev, District: name, SubDistrict: "", Postal: "" }));
  const subdisChange = name => {
    const selected = subdistrict.find(s => s.name === name);
    setCustomerA(prev => ({ ...prev, SubDistrict: name, Postal: selected?.zip?.toString() || "" }));
  };

  return (
    <div id="customer-address" className="mt-2">
      {regionError && <p role="alert" className="text-xs text-red-600">{regionError}</p>}
      <div className="md:flex items-start gap-2">
        <label htmlFor="street">Address :</label>
        <textarea
          id="street"
          rows={2}
          className="border-[#b3b3b3] border rounded-md md:w-3/4 lg:w-1/2 w-full"
          onChange={(e) =>
            setCustomerA({ ...customerA, Street: e.target.value })
          }
          value={customerA.Street}
        />
      </div>
      <div className="flex items-center justify-between gap-2 mt-2 md:w-3/4 flex-wrap">
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="province" className="min-w-fit">
            Province :
          </label>
          <select
            id="province"
            className="w-full cmb"
            value={regionValue(customerA.Province)}
            onChange={(e) => provinceChange(e.target.value)}
          >
            <option value="">please select Province</option>
            {regionValue(customerA.Province) && !province.some(item => item.name === customerA.Province) && (
              <option value={customerA.Province}>{customerA.Province}</option>
            )}
            {province.map(p => (
              <option key={p.id} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="districtcmb" className="min-w-fit">
            District :
          </label>
          <select
            id="districtcmb"
            className="w-full cmb"
            value={regionValue(customerA.District)}
            onChange={(e) => districtChange(e.target.value)}
          >
            <option value="">please select District</option>
            {regionValue(customerA.District) && !district.some(item => item.name === customerA.District) && (
              <option value={customerA.District}>{customerA.District}</option>
            )}
            {district.map(d => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 mt-2 md:w-3/4 flex-wrap">
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="subdistrictcmb" className="min-w-fit">
            Subdistrict :
          </label>
          <select
            id="subdistrictcmb"
            className="w-full cmb"
            value={regionValue(customerA.SubDistrict)}
            onChange={(e) => subdisChange(e.target.value)}
          >
            <option value="">please select Subdistrict</option>
            {regionValue(customerA.SubDistrict) && !subdistrict.some(item => item.name === customerA.SubDistrict) && (
              <option value={customerA.SubDistrict}>{customerA.SubDistrict}</option>
            )}
            {subdistrict.map(s => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="postal" className="min-w-fit">
            Postal :
          </label>
          <input
            id="postal"
            className="w-full"
            value={customerA.Postal}
            onChange={(e) =>
              setCustomerA({ ...customerA, Postal: e.target.value })
            }
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 mt-2 md:w-3/4 flex-wrap">
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="tel" className="min-w-fit">
            Telephone :
          </label>
          <input
            id="tel"
            className="w-full"
            onChange={(e) =>
              setCustomerA({ ...customerA, Tel: e.target.value })
            }
            value={customerA.Tel}
          />
        </div>
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="line" className="min-w-fit">
            Line :
          </label>
          <input
            id="line"
            className="w-full"
            onChange={(e) =>
              setCustomerA({ ...customerA, Fax: e.target.value })
            }
            value={customerA.Fax}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 mt-2 md:w-3/4 flex-wrap">
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="email" className="min-w-fit">
            Email :
          </label>
          <input
            id="email"
            className="w-full"
            onChange={(e) =>
              setCustomerA({ ...customerA, email: e.target.value })
            }
            value={customerA.email}
          />
        </div>
        <div className="flex items-center gap-2 md:flex-auto max-md:w-full">
          <label htmlFor="website" className="min-w-fit">
            Website :
          </label>
          <input
            id="website"
            className="w-full"
            onChange={(e) =>
              setCustomerA({ ...customerA, web: e.target.value })
            }
            value={customerA.web}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 mt-2 md:w-3/4 flex-wrap">
        <div className="flex items-center gap-2 flex-auto">
          <label htmlFor="taxID" className="min-w-fit">
            Tax ID :
          </label>
          <input
            id="taxID"
            className="w-full"
            onChange={(e) =>
              setCustomerA({ ...customerA, TaxID: e.target.value })
            }
            value={customerA.TaxID}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="office" className="min-w-fit">
              Office :
            </label>
            <select
              id="office"
              className="w-full cmb"
              onChange={(e) =>
                setCustomerA({
                  ...customerA,
                  Branch: e.target.value,
                  subBranch:
                    e.target.value != "2" ? "000" : customerA.subBranch,
                })
              }
              value={customerA.Branch}
            >
              <option value={"1"}>Head Office</option>
              <option value={"2"}>Branch</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="branch" className="min-w-fit">
              Branch :
            </label>
            <input
              id="branch"
              className="w-full disabled:bg-gray-300 disabled:border-gray-300"
              onChange={(e) =>
                setCustomerA({ ...customerA, subBranch: e.target.value })
              }
              value={customerA.subBranch != "000" ? customerA.subBranch : ""}
              disabled={customerA.Branch != "2"}
            />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2 w-2/3">
        <label htmlFor="taxName" className="min-w-fit">
          Tax Name :
        </label>
        <input
          id="taxName"
          className="w-full"
          onChange={(e) =>
            setCustomerA({ ...customerA, TaxName: e.target.value })
          }
          value={customerA.TaxName}
        />
      </div>
    </div>
  );
}
