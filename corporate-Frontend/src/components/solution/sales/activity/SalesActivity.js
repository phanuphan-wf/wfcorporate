import { isItLead } from "../../../../config/itPageAccess";
import React, { useState, useEffect, useRef } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiFileText,
  FiMail,
  FiMessageCircle,
  FiPhone,
  FiSearch,
  FiUser,
  FiUserPlus,
  FiX,
} from "react-icons/fi";
import Axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import useHeader from "../../../hook/useHeader";
import { useAuth } from "../../../hook/useAuth";
import { canAccessSalesActivity } from "./salesAccess";
import ExhibitionMultiSelect from "./ExhibitionMultiSelect";
import BoothCountInput from "./BoothCountInput";
import ModalEditSign from "../../preexhibition/contractReceive/modalEditSign";
import ModalEditAddr from "../../preexhibition/contractPrint/modalEditAddr";
import ContactDetailsEditor from "./ContactDetailsEditor";
import ActivityHistoryEditor from "./ActivityHistoryEditor";
import ContactActionLink from "./ContactActionLink";
import CallConfirmation from "./CallConfirmation";
import DocumentConfirmation from "./DocumentConfirmation";
import {
  channels,
  outcomes,
  requiresOutcomeNote,
  exhibitionLabel,
  emptyEvent,
  formatBoothCount,
  validateActivity,
  activityPayload,
  createActivityId,
  updateBoothCount,
  groupActivityRows,
} from "./activityDraft";

import {
  getExhibitions,
  getBoothDefaults,
  getActivityHistory,
  saveActivity,
  updateActivity,
} from "./salesActivityApi";

const inputClass =
  "block w-full min-w-0 min-h-[44px] lg:min-h-[38px] border border-zinc-300 rounded-md px-3 py-2 lg:py-1.5 text-base lg:text-sm bg-white";
const labelClass = "block text-sm font-medium text-zinc-700 mb-1";
const sectionClass =
  "border border-zinc-300 rounded-lg bg-white p-3 sm:p-4 space-y-3";
const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() + 7 * 60 * 60000).toISOString().slice(0, 16);
};
const initialDraft = () => ({
  customer: null,
  contact: "",
  contactedAt: localNow(),
  channel: "",
  outcome: "",
  note: "",
  followUp: "",
  followNote: "",
  events: {},
});

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

const contactRoles = (person) =>
  [
    person.sign && "Authorize",
    person.billing && "Bill",
    person.contact && "Contact",
  ].filter(Boolean);

function ContactTags({ person }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {person.sign && (
        <span className="rounded bg-green-100 text-green-800 px-2 py-0.5 text-xs font-medium">
          Authorize
        </span>
      )}
      {person.billing && (
        <span className="rounded bg-pink-100 text-pink-800 px-2 py-0.5 text-xs font-medium">
          Bill
        </span>
      )}
      {person.contact && (
        <span className="rounded bg-blue-100 text-blue-800 px-2 py-0.5 text-xs font-medium">
          Contact
        </span>
      )}
    </span>
  );
}

export default function SalesActivity() {
  const { user } = useAuth();
  const [draft, setDraft] = useState(initialDraft);
  const nav = useNavigate();
  const { state } = useLocation();
  const bearer = useHeader();
  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const [query, setQuery] = useState(state?.customerName || "");
  const [results, setResults] = useState([]);
  const [lookup, setLookup] = useState("");
  const [lookupKey, setLookupKey] = useState("");
  const [searchMode, setSearchMode] = useState("company");
  const [records, setRecords] = useState([]);
  const [editingActivity, setEditingActivity] = useState(null);
  const [historyEditNotice, setHistoryEditNotice] = useState("");
  const [filter, setFilter] = useState("");
  const [exhibitions, setExhibitions] = useState([]);
  const [exhibitionStatus, setExhibitionStatus] = useState("loading");
  const [defaults, setDefaults] = useState({
    customerId: null,
    rows: [],
    status: "idle",
  });
  const [historyStatus, setHistoryStatus] = useState("idle");
  const [lastSavedId, setLastSavedId] = useState("");
  const historyRef = useRef(null);
  useEffect(() => {
    if (lastSavedId) historyRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [lastSavedId]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const pendingSave = useRef(null);
  const customerId = draft.customer?.id;
  useEffect(() => { setHistoryEditNotice(""); setEditingActivity(null); }, [customerId]);
  const allowed = isItLead(user) || canAccessSalesActivity(user);
  useEffect(() => {
    if (!allowed || !bearer) return;
    let active = true;
    setExhibitionStatus("loading");
    getExhibitions(bearer)
      .then((data) => {
        if (active) {
          setExhibitions(data);
          setExhibitionStatus("ready");
        }
      })
      .catch(() => {
        if (active) setExhibitionStatus("error");
      });
    return () => {
      active = false;
    };
  }, [allowed, bearer, reload]);
  useEffect(() => {
    if (!allowed || !bearer || !customerId) return;
    let active = true;
    setDefaults({ customerId, rows: [], status: "loading" });
    getBoothDefaults(bearer, customerId)
      .then((rows) => {
        if (active) setDefaults({ customerId, rows, status: "ready" });
      })
      .catch(() => {
        if (active) setDefaults({ customerId, rows: [], status: "error" });
      });
    return () => {
      active = false;
    };
  }, [allowed, bearer, customerId, reload]);
  useEffect(() => {
    setRecords([]);
    setHasMore(false);
    if (!allowed || !bearer || !customerId) {
      setHistoryStatus("idle");
      return;
    }
    let active = true;
    setHistoryStatus("loading");
    getActivityHistory(bearer, customerId, filter, page)
      .then((data) => {
        if (active) {
          setRecords(data.rows);
          setHasMore(data.hasMore);
          setHistoryStatus("ready");
        }
      })
      .catch(() => {
        if (active) setHistoryStatus("error");
      });
    return () => {
      active = false;
    };
  }, [allowed, bearer, customerId, filter, page, reload]);
  const defaultsReady =
    !!customerId &&
    defaults.customerId === customerId &&
    defaults.status === "ready";
  const selectableExhibitions = exhibitions.filter((ex) => ex.selectable);
  const historyExhibitions = [...exhibitions].sort((a, b) =>
    String(b.endDate || "").localeCompare(String(a.endDate || "")) || a.id.localeCompare(b.id)
  );
  const retry = () => setReload((n) => n + 1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showContactEditor, setShowContactEditor] = useState(false);
  const [showCustomerEditor, setShowCustomerEditor] = useState(false);
  const [refreshingAddress, setRefreshingAddress] = useState(false);
  const [addressError, setAddressError] = useState("");
  const [refreshingContacts, setRefreshingContacts] = useState(false);
  const [contactError, setContactError] = useState("");
  const [editingContact, setEditingContact] = useState(null);
  const [pendingCall, setPendingCall] = useState(null);
  const [documentKind, setDocumentKind] = useState("");
  const documentForOutcome = outcome => outcome === "ขอใบเสนอราคา" ? "quotation"
    : outcome === "ยืนยันเข้าร่วมงาน" ? "contract" : "";
  const changeOutcome = outcome => {
    update({ outcome });
    setError("");
    setDocumentKind(Object.keys(draft.events).length === 1 ? documentForOutcome(outcome) : "");
  };
  const update = (patch) => setDraft((prev) => ({ ...prev, ...patch }));
  const selectContactChannel = (channel) => update({ channel });
  const currentKey = searchMode + ":" + query.trim();
  useEffect(() => {
    const q = query.trim();
    setResults([]);
    setLookup("");
    setLookupKey("");
    if (
      q.length < 2 ||
      !allowed ||
      !bearer ||
      draft.customer
    )
      return;
    let active = true;
    setLookup("loading");
    const timer = setTimeout(async () => {
      try {
        const res = await Axios.get(url + "/salesCustomerSearch", {
          params: { q, mode: searchMode },
          headers: { Authorization: "Bearer " + bearer },
        });
        if (active) {
          setResults(res.data);
          setLookupKey(searchMode + ":" + q);
          setLookup("ready");
        }
      } catch {
        if (active) {
          setLookupKey(searchMode + ":" + q);
          setLookup("error");
        }
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    query,
    searchMode,
    url,
    bearer,
    allowed,
    draft.customer,
  ]);
  const selectedContact = draft.customer?.contacts.find(
    (c) => c.id === draft.contact,
  );
  const hasPrimaryContact = draft.customer?.contacts.some((c) => c.contact);
  const refreshContacts = async () => {
    const customerId = draft.customer?.id;
    if (!customerId) return;
    setRefreshingContacts(true);
    setContactError("");
    try {
      const res = await Axios.get(url + "/GetSignList/" + customerId, {
        headers: { Authorization: "Bearer " + bearer },
      });
      if (!Array.isArray(res.data)) throw new Error("Invalid contact response");
      const contacts = res.data.map((p) => ({
        id: String(p.authorizeID),
        name: p.name,
        position: p.position,
        phone: p.tel,
        line: p.line,
        email: p.email,
        sign: p.sign === true,
        billing: p.billing === true,
        contact: p.contact === true,
      }));
      setDraft((prev) => {
        if (prev.customer?.id !== customerId) return prev;
        const contact = contacts.some((c) => c.id === prev.contact)
          ? prev.contact
          : contacts.find((c) => c.contact)?.id || "";
        return { ...prev, customer: { ...prev.customer, contacts }, contact };
      });
    } catch {
      setContactError("โหลดรายชื่อผู้ติดต่อไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setRefreshingContacts(false);
    }
  };
  const closeContactEditor = () => {
    setShowContactEditor(false);
    refreshContacts();
  };
  const closeCustomerEditor = async () => {
    setShowCustomerEditor(false);
    const customerId = draft.customer?.id;
    if (!customerId) return;
    setRefreshingAddress(true);
    setAddressError("");
    try {
      const [{ data }, { data: info }] = await Promise.all([
        Axios.get(url + "/getAddr/" + customerId, { headers: { Authorization: "Bearer " + bearer } }),
        Axios.get(url + "/getCustomer/" + customerId, { headers: { Authorization: "Bearer " + bearer } }),
      ]);
      if (!Array.isArray(data)) throw new Error("Invalid address response");
      const addr = data.find(a => a.useAdd === true);
      const details = {
        nickname: info.nickname || "",
        address: addr ? [addr.street, addr.subDistrict, addr.district, addr.province, addr.postal].filter(v => String(v ?? "").trim()).join(" ") : "",
        phone: addr?.tel || "", email: addr?.email || "", web: addr?.web || "", line: addr?.fax || "",
      };
      setDraft(prev => prev.customer?.id !== customerId ? prev : {
        ...prev, customer: { ...prev.customer, ...details },
      });
    } catch {
      setAddressError("ไม่สามารถอัปเดตข้อมูลลูกค้าบนหน้าจอได้ กรุณาเปิดแก้ไขอีกครั้ง");
    } finally {
      setRefreshingAddress(false);
    }
  };
  const saveContactDetails = async (values) => {
    const { customerId, person } = editingContact;
    await Axios.put(
      url + "/editSignname?contactDetailsOnly=true",
      {
        authorizeID: Number(person.id),
        customerID: Number(customerId),
        name: values.name,
        position: values.position,
        tel: values.phone,
        line: values.line || null,
        email: values.email || null,
      },
      { headers: { Authorization: "Bearer " + bearer } },
    );
    // Only update the selected person's editable details, not their role flags or the activity draft.
    setDraft((prev) =>
      prev.customer?.id !== customerId
        ? prev
        : {
            ...prev,
            customer: {
              ...prev.customer,
              contacts: prev.customer.contacts.map((c) =>
                c.id === person.id ? { ...c, ...values } : c,
              ),
            },
          },
    );
    setEditingContact(null);
  };
  const selected = Object.keys(draft.events);
  const noteRequired = requiresOutcomeNote(draft.outcome);
  const history = groupActivityRows(customerId ? records.filter(r => String(r.customer?.id) === String(customerId)) : [], filter);

  const toggleExhibition = (id) => {
    setDraft((prev) => {
      const events = { ...prev.events };
      if (events[id]) delete events[id];
      else if (prev.customer)
        events[id] = emptyEvent(prev.customer, id, defaults.rows);
      return { ...prev, events };
    });
  };
  const selectSingleExhibition = (id) => {
    setDraft((prev) => {
      if (!prev.customer) return prev;
      return {
        ...prev,
        events: {
          [id]: prev.events[id] || emptyEvent(prev.customer, id, defaults.rows),
        },
      };
    });
  };
  const changeBoothCount = (field, value, exhibitionId = null) =>
    setDraft((prev) => ({
      ...prev,
      events: updateBoothCount(prev.events, field, value, exhibitionId),
    }));
  const persistActivity = async (destination = null) => {
    if (destination && (selected.length !== 1 || selected[0] !== destination.exhibitionId)) {
      setError("กรุณาเลือก Exhibition เพียง 1 งานเพื่อออกเอกสาร");
      return;
    }
    const message = validateActivity(draft);
    setError(message);
    setSuccess("");
    if (message) return;
    if (savingRef.current) return;
    if (!defaultsReady || exhibitionStatus !== "ready") {
      setError(
        "กรุณารอให้โหลดข้อมูล Exhibition และจำนวนบูธเรียบร้อยก่อนบันทึก",
      );
      return;
    }
    const payload = {
      ...activityPayload(draft),
      documentAction: destination?.kind === "quotation" ? 1 : destination?.kind === "contract" ? 2 : null,
    };
    const fingerprint = JSON.stringify(payload);
    savingRef.current = true;
    setSaving(true);
    try {
      if (pendingSave.current?.fingerprint !== fingerprint) {
        pendingSave.current = {
          fingerprint,
          id: createActivityId(),
        };
      }
      const saved = await saveActivity(bearer, {
        ...payload,
        activityId: pendingSave.current.id,
      });
      setDocumentKind("");
      if (destination) {
        const exhibition = exhibitions.find(ex => ex.id === destination.exhibitionId);
        const event = payload.exhibitions.find(ex => ex.exhibitionId === destination.exhibitionId);
        pendingSave.current = null;
        nav(destination.kind === "quotation" ? "/solution/sales/quotation" : "/solution/sales/contractprint", {
          state: { salesActivity: {
            activityId: saved.activityId,
            customerId: payload.customerId,
            customerName: draft.customer.name,
            customerNickname: draft.customer.nickname,
            contactId: payload.contactId,
            ...(destination.kind === "quotation" ? {
              customerAddress: draft.customer.address,
              customerPhone: draft.customer.phone,
              contactName: selectedContact?.name,
              contactPhone: selectedContact?.phone,
            } : {}),
            exhibitionId: destination.exhibitionId,
            exhibitionName: exhibition?.name || destination.exhibitionId,
            proposedBooths: event?.proposedBooths ?? null,
          } }
        });
        return;
      }
      setLastSavedId(saved.activityId);
      pendingSave.current = null;
      setSuccess(
        "บันทึกการติดต่อเรียบร้อยแล้ว (1 ครั้ง · " + selected.length + " งาน)",
      );
      setDraft(prev => ({ ...initialDraft(), customer: prev.customer, contact: prev.contact }));
      setFilter("");
      setPage(1);
      retry();
    } catch (err) {
      const message = err.response?.data;
      setError(
        typeof message === "string" && err.response?.status < 500
          ? message
          : "ยังไม่สามารถยืนยันการบันทึกได้ กรุณาลองบันทึกอีกครั้ง ข้อมูลในฟอร์มยังอยู่",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const submit = event => {
    event.preventDefault();
    const kind = documentForOutcome(draft.outcome);
    if (kind && selected.length === 1) {
      setError("");
      setDocumentKind(kind);
    } else {
      persistActivity();
    }
  };

  if (!allowed)
    return (
      <section className="text-red-600 text-xl my-3">
        You are not authorized to view this page
      </section>
    );

  return (
    <section
      className="w-full max-w-screen-2xl mx-auto pb-8"
      id="sales-activity">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <p className="text-sm text-zinc-500 mb-1">Sales / Activity</p>
          <h1 className="text-xl font-semibold">บันทึกการติดต่อลูกค้า</h1>
          <p className="text-sm text-zinc-600">Sales Activity Record</p>
        </div>
      </div>
      {state?.centralCustomerCreated && (
        <p role="status" className="mb-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          บันทึกลูกค้าใหม่เข้าถังกลางแล้ว จะสามารถบันทึกการติดต่อได้เมื่อได้รับมอบหมายลูกค้ารายนี้
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <fieldset disabled={saving} className="min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 items-start">
            <div
              className={sectionClass + " min-w-0"}
              id="sales-customer-column">
              <h2 className="text-red-600 font-medium flex items-center gap-2">
                <FiUser /> ข้อมูลลูกค้า
              </h2>
              <div className="text-sm text-zinc-600">
                ผู้บันทึก:{" "}
                <span className="font-medium text-zinc-900">
                  {user?.name || "ผู้ใช้งาน"}
                </span>
              </div>
              {draft.customer ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-md border border-green-200 bg-green-50 p-3">
                  <div className="font-medium min-w-0 break-words">{draft.customer.name}</div>
                  <div className="col-span-2 row-start-2 min-w-0 break-words space-y-1">
                    <div className="text-sm text-zinc-700">
                      Nickname: {draft.customer.nickname || "—"}
                    </div>
                    <div className="text-sm text-zinc-700">
                      ที่อยู่: {draft.customer.address}
                    </div>
                    <div className="text-sm text-zinc-700">
                      โทรศัพท์:{" "}
                      <ContactActionLink
                        type="phone"
                        value={draft.customer.phone}
                        onRequestCall={setPendingCall}
                      />
                    </div>
                    <div className="text-sm text-zinc-700">
                      Email:{" "}
                      <ContactActionLink
                        type="email"
                        value={draft.customer.email}
                        onChannel={selectContactChannel}
                      />
                    </div>
                    <div className="text-sm text-zinc-700">
                      Website:{" "}
                      <ContactActionLink type="web" value={draft.customer.web} />
                    </div>
                    <div className="text-sm text-zinc-700">
                      LINE:{" "}
                      <ContactActionLink
                        type="line"
                        value={draft.customer.line}
                        onChannel={selectContactChannel}
                      />
                    </div>
                    <div className="text-sm text-zinc-700">
                      {draft.customer.lastBooked
                        ? "งานล่าสุด: " +
                          exhibitionLabel({
                            name: draft.customer.lastBooked.exhibitionName,
                            id: draft.customer.lastBooked.exhibitionId,
                          }) +
                          " · " +
                          formatBoothCount(draft.customer.lastBooked.booths) +
                          " บูธ"
                        : "ยังไม่มีประวัติจองบูธ"}
                    </div>
                  </div>
                  <div className="col-start-2 row-start-1 shrink-0 flex items-start gap-1">
                  <button type="button" disabled={refreshingAddress || refreshingContacts}
                    className="inline-flex items-center gap-1 min-h-[44px] lg:min-h-[30px] px-2 text-xs font-medium text-zinc-700 hover:text-red-600 hover:bg-white/70 rounded disabled:opacity-50"
                    onClick={() => setShowCustomerEditor(true)}>
                    <FiEdit2 size={14} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    aria-label="เปลี่ยนลูกค้า"
                    disabled={refreshingContacts || refreshingAddress}
                    className="min-h-[44px] min-w-[32px] lg:min-h-[30px] text-zinc-600 flex items-center justify-center"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        customer: null,
                        contact: "",
                        outcome: "",
                        note: "",
                        followUp: "",
                        followNote: "",
                        events: {},
                      }));
                      setQuery("");
                      setContactError("");
                      setAddressError("");
                      setFilter("");
                      setPage(1);
                      setRecords([]);
                      setLastSavedId("");
                      setSuccess("");
                      pendingSave.current = null;
                    }}>
                    <FiX size={20} />
                  </button>
                  </div>
                </div>
              ) : (
                <div>
                  <fieldset className="mb-2">
                    <legend className={labelClass}>ค้นหาจาก</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ["company", "บริษัท / แบรนด์"],
                        ["person", "ชื่อบุคคล"],
                      ].map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={searchMode === mode}
                          className={
                            "min-h-[44px] lg:min-h-[38px] rounded-md border px-2 py-2 text-sm " +
                            (searchMode === mode
                              ? "border-red-600 bg-red-50 text-red-700 font-semibold"
                              : "border-zinc-300")
                          }
                          onClick={() => {
                            setSearchMode(mode);
                            setQuery("");
                          }}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <Field label="ค้นหาลูกค้า *">
                    <div className="relative">
                      <FiSearch className="absolute top-4 left-3 text-zinc-500" />
                      <input
                        className={inputClass + " pl-10"}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={
                          searchMode === "person"
                            ? "ชื่อผู้ติดต่อ / โทรศัพท์"
                            : "ชื่อบริษัท / Nickname / แบรนด์ / โทรศัพท์"
                        }
                      />
                    </div>
                  </Field>
                  {query.trim() && (
                    <div className="border rounded-md mt-1 divide-y max-h-72 overflow-y-auto">
                      {lookupKey === currentKey && lookup === "ready" && (
                        <div className="sticky top-0 z-10 flex justify-end bg-white px-2">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 min-h-[44px] lg:min-h-[30px] px-2 text-xs font-medium text-green-700 hover:text-green-900 hover:bg-green-50 rounded"
                            onClick={() =>
                              nav("/solution/datawarehouse/addnewcustomer", {
                                state: {
                                  fromSales: true,
                                  customerName: searchMode === "company" ? query.trim() : "",
                                },
                              })
                            }>
                            <FiUserPlus size={14} aria-hidden="true" /> Add new
                          </button>
                        </div>
                      )}
                      {lookupKey === currentKey && lookup === "ready" && results.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 px-3 py-1 text-xs font-medium text-zinc-500"><span>Customer Name</span><span>Nickname</span></div>
                      )}
                      {lookupKey === currentKey &&
                      lookup === "ready" &&
                      results.length ? (
                        results.map(({ customer: c, contact }) => (
                          <button
                            type="button"
                            key={c.id + "-" + (contact?.id || "company")}
                            className="w-full min-h-[48px] text-left px-3 py-2 hover:bg-zinc-100 space-y-1 break-words"
                            onClick={() =>
                              update({
                                customer: c,
                                contact:
                                  contact?.id ||
                                  c.contacts.find((person) => person.contact)
                                    ?.id ||
                                  "",
                                events: {},
                              })
                            }>
                            {contact && (
                              <span className="flex flex-wrap items-center gap-1 font-medium">
                                {contact.name} · {contact.position}{" "}
                                <ContactTags person={contact} />
                              </span>
                            )}
                            <span
                              className={
                                "block " +
                                (contact
                                  ? "text-sm text-zinc-700"
                                  : "font-medium")
                              }>
                              <span className="grid grid-cols-2 gap-2"><span>{c.name}</span><span className="text-sm text-zinc-600">{c.nickname || "—"}</span></span>
                            </span>
                            {!contact && (
                              <span className="block text-sm text-zinc-500">
                                {c.address}
                              </span>
                            )}
                          </button>
                        ))
                      ) : lookup === "error" && lookupKey === currentKey ? (
                        <p className="p-3 text-sm text-red-600">
                          ค้นหาไม่สำเร็จ กรุณาลองใหม่
                        </p>
                      ) : lookup === "ready" && lookupKey === currentKey ? (
                        <p className="p-3 text-sm text-zinc-600">
                          ไม่พบลูกค้าในรายชื่อของคุณ อาจมีอยู่ในระบบแล้ว
                        </p>
                      ) : (
                        <p className="p-3 text-sm text-zinc-500">
                          {query.trim().length < 2
                            ? "พิมพ์อย่างน้อย 2 ตัวอักษร"
                            : "กำลังค้นหา..."}
                        </p>
                      )}
                    </div>
                  )}
                  {!query.trim() && (
                    <p className="text-xs text-zinc-500 mt-1">
                      {searchMode === "person"
                        ? "ค้นหาด้วยชื่อบุคคลหรือเบอร์โทร"
                        : "ค้นหาด้วยชื่อบริษัท Nickname แบรนด์ หรือเบอร์โทร"}
                    </p>
                  )}
                </div>
              )}
              {addressError && <p role="alert" className="text-xs text-red-600">{addressError}</p>}
              <Field label="ผู้ติดต่อ (ถ้ามี)">
                <select
                  className={inputClass + " appearance-auto"}
                  disabled={
                    !draft.customer ||
                    refreshingContacts ||
                    !draft.customer.contacts.length
                  }
                  value={draft.contact}
                  onChange={(e) => update({ contact: e.target.value })}>
                  <option value="">-- เลือกผู้ติดต่อ --</option>
                  {draft.customer?.contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.position}
                      {contactRoles(c).length
                        ? " [" + contactRoles(c).join(" · ") + "]"
                        : ""}
                    </option>
                  ))}
                </select>
              </Field>
              {draft.customer && !hasPrimaryContact && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-zinc-500">
                    {draft.customer.contacts.length
                      ? "ยังไม่ได้กำหนด Contact หลัก"
                      : "บริษัทยังไม่มีรายชื่อผู้ติดต่อ"}
                  </p>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 min-h-[44px] lg:min-h-[30px] px-2 text-xs font-medium text-green-700 hover:text-green-900 hover:bg-green-50 rounded disabled:opacity-50"
                    disabled={refreshingContacts}
                    onClick={() => setShowContactEditor(true)}>
                    <FiUserPlus size={14} aria-hidden="true" />
                    {draft.customer.contacts.length ? "Add / Set Contact Person" : "Add Contact Person"}
                  </button>
                </div>
              )}
              {refreshingContacts && (
                <p role="status" className="text-xs text-zinc-500">
                  กำลังโหลดรายชื่อผู้ติดต่อ...
                </p>
              )}
              {contactError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-2 text-xs text-red-600">
                  {contactError}
                  <button
                    type="button"
                    className="btn-primary px-2"
                    onClick={refreshContacts}
                    disabled={refreshingContacts}>
                    Retry
                  </button>
                </div>
              )}
              {selectedContact && (
                <div className="rounded-lg border border-zinc-200 bg-white p-3 sm:p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-900 break-words">
                        {selectedContact.name}
                      </div>
                      {selectedContact.position && (
                        <div className="text-sm text-zinc-500 break-words mt-0.5">
                          {selectedContact.position}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={refreshingContacts}
                      onClick={() =>
                        setEditingContact({
                          customerId: draft.customer.id,
                          companyName: draft.customer.name,
                          person: selectedContact,
                        })
                      }
                      className="shrink-0 inline-flex items-center justify-center gap-1 min-h-[32px] lg:min-h-[28px] rounded-md border border-zinc-300 px-2 py-0.5 text-xs leading-tight text-zinc-700 hover:border-red-500 hover:text-red-600 disabled:opacity-50">
                      <FiEdit2 size={12} /> Edit Contact
                    </button>
                  </div>
                  {contactRoles(selectedContact).length > 0 && (
                    <ContactTags person={selectedContact} />
                  )}
                  <div className="border-t border-zinc-200 pt-3 space-y-2 text-sm text-zinc-700">
                    <div className="flex gap-2 items-start">
                      <FiPhone
                        size={16}
                        className="shrink-0 text-zinc-500 mt-0.5"
                      />
                      <span className="sr-only">โทรศัพท์ผู้ติดต่อ: </span>
                      <ContactActionLink
                        type="phone"
                        value={selectedContact.phone}
                        onRequestCall={setPendingCall}
                      />
                    </div>
                    <div className="flex gap-2 items-start">
                      <FiMessageCircle
                        size={16}
                        className="shrink-0 text-green-600 mt-0.5"
                      />
                      <span className="sr-only">LINE: </span>
                      <ContactActionLink
                        type="line"
                        value={selectedContact.line}
                        onChannel={selectContactChannel}
                      />
                    </div>
                    <div className="flex gap-2 items-start">
                      <FiMail
                        size={16}
                        className="shrink-0 text-zinc-500 mt-0.5"
                      />
                      <span className="sr-only">Email: </span>
                      <ContactActionLink
                        type="email"
                        value={selectedContact.email}
                        onChannel={selectContactChannel}
                      />
                    </div>
                  </div>
                </div>
              )}
              {draft.customer && (
                <p className="text-xs text-zinc-500">
                  ประวัติการติดต่อจะบันทึกกับบริษัทที่เลือก
                  โดยอ้างอิงผู้ติดต่อเมื่อระบุไว้
                </p>
              )}
            </div>
            <div className="min-w-0 space-y-4" id="sales-workflow-column">
              <div
                className={sectionClass + " min-w-0"}
                id="sales-contact-details">
                <h2 className="text-red-600 font-medium">
                  รายละเอียดการติดต่อ
                </h2>
                <Field label="วันที่และเวลาที่ติดต่อ *">
                  <input
                    type="datetime-local"
                    className={inputClass}
                    value={draft.contactedAt}
                    onChange={(e) => update({ contactedAt: e.target.value })}
                  />
                </Field>
                <fieldset>
                  <legend className={labelClass}>ช่องทางติดต่อ *</legend>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
                    {channels.map((channel) => (
                      <button
                        type="button"
                        key={channel}
                        aria-pressed={draft.channel === channel}
                        onClick={() => update({ channel })}
                        className={
                          "min-h-[44px] lg:min-h-[38px] rounded-md border px-2 py-2 text-sm " +
                          (draft.channel === channel
                            ? "border-red-600 bg-red-50 text-red-700 font-semibold"
                            : "border-zinc-300 bg-white text-zinc-700")
                        }>
                        {channel}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="border-t border-zinc-200 pt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-red-600 font-medium">
                      <FiCalendar className="inline mr-1" /> Exhibition *
                    </h2>
                    <span className="text-xs text-zinc-500">
                      เลือกได้หลายงาน
                    </span>
                  </div>
                  <ExhibitionMultiSelect
                    key={draft.customer?.id || "no-customer"}
                    exhibitions={selectableExhibitions}
                    selected={selected}
                    onToggle={toggleExhibition}
                    onSelectSingle={selectSingleExhibition}
                    disabled={
                      !defaultsReady || exhibitionStatus !== "ready" || saving
                    }
                  />
                  {!draft.customer && (
                    <p className="text-xs text-zinc-500">
                      กรุณาเลือกลูกค้าก่อนเลือก Exhibition
                    </p>
                  )}
                  {(exhibitionStatus === "loading" ||
                    (customerId && defaults.status === "loading")) && (
                    <p role="status" className="text-xs text-zinc-500">
                      กำลังโหลด Exhibition และข้อมูลบูธ...
                    </p>
                  )}
                  {(exhibitionStatus === "error" ||
                    (customerId && defaults.status === "error")) && (
                    <div role="alert" className="text-xs text-red-600">
                      โหลด Exhibition หรือข้อมูลบูธไม่สำเร็จ{" "}
                      <button
                        type="button"
                        className="underline"
                        onClick={retry}>
                        ลองใหม่
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {selected.length > 0 && (
                <div
                  className={sectionClass + " min-w-0"}
                  id="sales-contact-outcome">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-red-600 font-medium">ผลการติดต่อ</h2>
                    <span className="text-sm text-zinc-600">
                      1 ครั้ง · {selected.length} งาน
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selected.map((id) => {
                      const exhibition = exhibitions.find((ex) => ex.id === id);
                      return (
                        <div
                          key={id}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 text-red-800 px-2 text-sm min-w-0">
                          <span className="break-words">
                            {exhibitionLabel(exhibition)}
                          </span>
                          <button
                            type="button"
                            className="shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
                            aria-label={
                              "นำ " + exhibitionLabel(exhibition) + " ออก"
                            }
                            onClick={() => toggleExhibition(id)}>
                            <FiX size={18} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <Field label="ผลการติดต่อ *">
                    <select
                      className={inputClass + " appearance-auto"}
                      value={draft.outcome}
                      onChange={(e) => changeOutcome(e.target.value)}>
                      <option value="">-- เลือกผลการติดต่อ --</option>
                      {outcomes.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </Field>
                  {selected.length > 1 && documentForOutcome(draft.outcome) && (
                    <p className="text-xs text-zinc-600">หากต้องการออกเอกสาร กรุณาเลือก Exhibition เพียง 1 งาน</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start min-w-0">
                    <BoothCountInput
                      key={draft.customer?.id + "-expected"}
                      field="expected"
                      label="จำนวนบูธคาดหมาย"
                      exhibitions={selectableExhibitions}
                      events={draft.events}
                      onChange={changeBoothCount}
                    />
                    <BoothCountInput
                      key={draft.customer?.id + "-proposed"}
                      field="proposed"
                      label="จำนวนบูธที่เสนอ"
                      exhibitions={selectableExhibitions}
                      events={draft.events}
                      onChange={changeBoothCount}
                    />
                    <p className="text-xs text-zinc-500 sm:col-span-2">
                      จำนวนบูธที่ได้จริงจะมาจากสัญญาในขั้นตอนถัดไป
                    </p>
                  </div>
                  <Field
                    label={
                      "รายละเอียดเพิ่มเติม " + (noteRequired ? "*" : "(ถ้ามี)")
                    }>
                    <textarea
                      rows="3"
                      maxLength={2000}
                      required={noteRequired}
                      className={inputClass}
                      placeholder={
                        draft.outcome === "เจรจาต่อรอง"
                          ? "ระบุเงื่อนไขที่อยู่ระหว่างเจรจา"
                          : draft.outcome === "ปฏิเสธเข้าร่วมงาน"
                            ? "ระบุเหตุผลที่ลูกค้าปฏิเสธ"
                            : draft.outcome === "อื่น ๆ"
                              ? "ระบุผลการติดต่อเพิ่มเติม"
                              : "รายละเอียดเพิ่มเติม (ถ้ามี)"
                      }
                      value={draft.note}
                      onChange={(e) => update({ note: e.target.value })}
                    />
                  </Field>
                  <div className="border-t pt-3 space-y-2">
                    <h4 className="font-medium text-sm flex items-center gap-2">
                      <FiClock /> นัดหมายติดตาม (ถ้ามี)
                    </h4>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                      <Field label="วันและเวลา">
                        <input
                          type="datetime-local"
                          className={inputClass}
                          value={draft.followUp}
                          onChange={(e) => update({ followUp: e.target.value })}
                        />
                      </Field>
                      <Field label="สิ่งที่ต้องทำ">
                        <input
                          maxLength={500}
                          className={inputClass}
                          placeholder="โทรกลับ / เข้าพบ / ส่งใบเสนอราคา"
                          value={draft.followNote}
                          onChange={(e) =>
                            update({ followNote: e.target.value })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-md">
                  {error}
                </p>
              )}
              {success && (
                <p
                  role="status"
                  className="text-sm text-green-800 bg-green-50 border border-green-200 p-3 rounded-md flex gap-2 items-center">
                  <FiCheckCircle className="shrink-0" />
                  {success}
                </p>
              )}
              <div
                className="flex flex-col-reverse sm:flex-row justify-end gap-2"
                id="sales-contact-actions">
                <button
                  type="button"
                  className="btn-gray min-h-[44px] px-4"
                  onClick={() => {
                    setDraft(initialDraft());
                    setQuery("");
                    setError("");
                    setSuccess("");
                    setLastSavedId("");
                    setFilter("");
                    setPage(1);
                    setRecords([]);
                    pendingSave.current = null;
                  }}>
                  ล้างฟอร์ม
                </button>
                <button
                  type="submit"
                  disabled={
                    refreshingContacts ||
                    saving ||
                    !defaultsReady ||
                    exhibitionStatus !== "ready"
                  }
                  className="btn-primary min-h-[44px] px-5 sm:flex-1">
                  {saving
                    ? "กำลังบันทึก..."
                    : selected.length === 1 && documentForOutcome(draft.outcome) === "quotation" ? "บันทึกและออกใบเสนอราคา"
                    : selected.length === 1 && documentForOutcome(draft.outcome) === "contract" ? "บันทึกและพิมพ์สัญญา"
                    : "บันทึกการติดต่อ " +
                      (selected.length ? "(" + selected.length + " งาน)" : "")}
                </button>
              </div>
            </div>
          </div>
        </fieldset>
      </form>
      <div ref={historyRef} id="sales-activity-history" className={sectionClass + " mt-5 scroll-mt-4"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-red-600 font-medium">ประวัติการติดต่อ</h2>
          {customerId && <span className="text-sm text-zinc-500">{history.length} ครั้งในหน้านี้</span>}
        </div>
        {historyEditNotice && <p role="status" className="text-sm text-green-700">{historyEditNotice}</p>}
        <div className="lg:max-w-sm">
          <Field label="แสดงประวัติ">
            <select
              className={inputClass + " appearance-auto"}
              value={filter}
              disabled={!customerId}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}>
              <option value="">ทุก Exhibition</option>
              {historyExhibitions.map((ex) => (
                <option value={ex.id} key={ex.id}>
                  {exhibitionLabel(ex)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {customerId && (historyStatus === "ready" || historyStatus === "error") && !history.length && (
          <p className="text-sm text-zinc-500">ไม่พบประวัติการติดต่อ</p>
        )}
        <div className="space-y-3">
          {history.map((r) => {
            const contactName = r.customer.contacts?.find(c => c.id === r.contact)?.name;
            const isLatest = success && r.groupId === lastSavedId;
            const ChannelIcon = r.channel === "โทรศัพท์" ? FiPhone
              : r.channel === "Email" ? FiMail
              : r.channel === "LINE" ? FiMessageCircle
              : r.channel === "เข้าพบ" ? FiUser : FiMessageCircle;
            return (
              <article key={r.groupId}
                className={"w-full border rounded-lg overflow-hidden break-words " +
                  (isLatest ? "border-green-400 bg-green-50/40" : "border-zinc-200 bg-white")}>
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)_minmax(0,1.2fr)]">
                  <div className="min-w-0 p-3 sm:p-4 space-y-2">
                    <div className="flex items-center flex-wrap gap-2 text-xs text-zinc-500">
                      <FiClock className="shrink-0"/>
                      <span>{r.contactedAt.replace("T", " ")}</span>
                      {isLatest && <span className="text-green-700 font-medium">บันทึกล่าสุด</span>}

                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
                      <ChannelIcon className="shrink-0 text-red-600"/>
                      {r.channel}
                    </div>
                    <div className="flex items-start gap-2 text-sm text-zinc-700">
                      <FiUser className="mt-0.5 shrink-0 text-zinc-400"/>
                      <span>ผู้ติดต่อ: {contactName || "ไม่ระบุ"}</span>
                    </div>
                    {r.saleName && (
                      <p className="text-xs text-zinc-500">ผู้บันทึก: {r.saleName}</p>
                    )}
                  </div>
                  <div className="min-w-0 p-3 sm:p-4 border-t lg:border-t-0 lg:border-l border-zinc-200 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-medium text-zinc-500">ผลการติดต่อ</h3>
                      {r.canEdit === true && Array.isArray(r.editExhibitions) && r.editExhibitions.length > 0 && (
                        <button type="button" disabled={saving} className="inline-flex shrink-0 items-center gap-1 min-h-[36px] lg:min-h-[28px] px-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 hover:border-blue-300 disabled:opacity-50"
                          aria-label="แก้ไขประวัติการติดต่อ" onClick={() => { setHistoryEditNotice(""); setEditingActivity(r); }}>
                          <FiEdit2 size={13} aria-hidden="true"/> Edit
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-zinc-700 whitespace-pre-wrap">
                      <span className="font-semibold text-zinc-900">{r.outcome}</span>
                      {r.note && <span> — {r.note}</span>}
                    </p>
                    {(r.documentAction === 1 || r.documentAction === 2) && (
                      <p className="flex items-start gap-2 text-xs text-zinc-600 pt-1">
                        <FiFileText className="shrink-0 mt-0.5 text-red-600"/>
                        <span>{r.documentAction === 1 ? "กดเปิดหน้าใบเสนอราคา" : "กดเปิดหน้าพิมพ์สัญญา"}
                          {r.documentActionAt ? " · " + r.documentActionAt.replace("T", " ") : ""}
                        </span>
                      </p>
                    )}
                    {r.followUp && (
                      <p className="flex gap-2 pt-1 text-xs text-amber-800">
                        <FiCalendar className="mt-0.5 shrink-0"/>
                        <span>นัดหมาย {r.followUp.replace("T", " ")}{r.followNote ? " · " + r.followNote : ""}</span>
                      </p>
                    )}
                  </div>
                  <div className="min-w-0 p-3 sm:p-4 border-t lg:border-t-0 lg:border-l border-zinc-200 space-y-2">
                    <h3 className="text-xs font-medium text-zinc-500">งานที่เสนอ</h3>
                    <div className="divide-y divide-zinc-100">
                      {r.exhibitions.map(ex => (
                        <div key={ex.id} className="py-1.5 first:pt-0 last:pb-0 text-sm">
                          <p className="font-medium text-zinc-800">{exhibitionLabel(
                            exhibitions.find(item => item.id === ex.exhibitionId) || { id: ex.exhibitionId }
                          )}</p>
                          {ex.proposed != null && <p className="mt-0.5 text-xs text-zinc-600">เสนอ {formatBoothCount(ex.proposed)} บูธ</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {customerId && (page > 1 || hasMore) && (
          <div className="flex gap-3 items-center justify-end">
            <button
              type="button"
              className="btn-gray"
              disabled={page === 1 || historyStatus === "loading"}
              onClick={() => setPage((n) => n - 1)}>
              ก่อนหน้า
            </button>
            <span className="text-sm">หน้า {page}</span>
            <button
              type="button"
              className="btn-gray"
              disabled={!hasMore || historyStatus === "loading"}
              onClick={() => setPage((n) => n + 1)}>
              ถัดไป
            </button>
          </div>
        )}
      </div>
      {documentKind && selected.length === 1 && (
        <DocumentConfirmation kind={documentKind} events={draft.events} exhibitions={selectableExhibitions}
          busy={saving} error={error}
          onCancel={() => { setDocumentKind(""); setError(""); }}
          onSaveOnly={() => persistActivity()}
          onConfirm={exhibitionId => persistActivity({ kind: documentKind, exhibitionId })}/>
      )}
      {pendingCall && (
        <CallConfirmation
          call={pendingCall}
          onCancel={() => setPendingCall(null)}
          onConfirm={() => {
            selectContactChannel("โทรศัพท์");
            setPendingCall(null);
          }}
        />
      )}
      {editingContact && (
        <ContactDetailsEditor
          key={editingContact.person.id}
          person={editingContact.person}
          companyName={editingContact.companyName}
          onClose={() => setEditingContact(null)}
          onSave={saveContactDetails}
        />
      )}
      {editingActivity && draft.customer && (
        <ActivityHistoryEditor key={editingActivity.groupId} record={editingActivity} customer={draft.customer} exhibitions={exhibitions} defaults={defaults.rows}
          onClose={() => setEditingActivity(null)} onSave={async payload => {
            await updateActivity(bearer, payload);
            setEditingActivity(null);
            setHistoryEditNotice("แก้ไขประวัติการติดต่อเรียบร้อยแล้ว");
            setPage(1);
            setReload(n => n + 1);
          }}/>
      )}
      {showCustomerEditor && draft.customer && (
        <ModalEditAddr show={true} cid={draft.customer.id} onHide={closeCustomerEditor} aftEditSign={closeCustomerEditor} />
      )}
      <ModalEditSign
        show={showContactEditor}
        cid={draft.customer?.id}
        onHide={closeContactEditor}
        aftEditSign={closeContactEditor}
      />
    </section>
  );
}
