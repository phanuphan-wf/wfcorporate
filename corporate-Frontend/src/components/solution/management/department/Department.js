import React, { useEffect, useState } from "react";
import Axios from "axios";
import { MdArrowUpward, MdArrowDownward, MdDeleteOutline, MdAdd, MdKeyboardArrowDown, MdKeyboardArrowRight, MdOutlineEdit } from "react-icons/md";
import { Link, useLocation } from "react-router-dom";
import useHeader from "../../../hook/useHeader";

const employeeUrl = process.env.REACT_APP_API_URI + process.env.REACT_APP_eml;
const url = employeeUrl + "/departments";
const actionClass = "rounded border border-zinc-300 p-1.5 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed";
const buttonClass = "rounded px-3 py-1.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed";
const errorText = (error) => typeof error?.response?.data === "string"
  ? error.response.data : error?.response?.data?.title || "Unable to complete the request. Please try again.";

function DepartmentEmployees({ department, bearer, dirty, onDraftChange }) {
  const [employees, setEmployees] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const orderDirty = employees.some((employee, index) => employee.id !== savedIds[index]);

  const headers = { Authorization: "Bearer " + bearer };
  const applyEmployees = data => {
    const list = data.filter(employee => String(employee.department) === String(department.id));
    setEmployees(list);
    setSavedIds(list.map(employee => employee.id));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Axios.get(employeeUrl + "/getEmp", { headers })
      .then(result => { if (!cancelled) applyEmployees(result.data); })
      .catch(err => { if (!cancelled) setError(errorText(err)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // Only reload the selected department when it changes or is explicitly retried.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [department.id, bearer, retry]);

  useEffect(() => {
    onDraftChange(orderDirty || saving);
    return () => onDraftChange(false);
  }, [orderDirty, saving, onDraftChange]);

  const move = (index, offset) => {
    const target = index + offset;
    if (dirty || saving || target < 0 || target >= employees.length) return;
    setEmployees(previous => {
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setMessage("");
  };

  const cancel = () => {
    setEmployees(savedIds.map(id => employees.find(employee => employee.id === id)));
    setMessage("");
  };

  const save = async () => {
    if (!orderDirty || dirty || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await Axios.put(url + "/" + department.id + "/employees/order",
        { ids: employees.map(employee => employee.id) }, { headers });
      const result = await Axios.get(employeeUrl + "/getEmp", { headers });
      applyEmployees(result.data);
      setMessage("Employee order saved.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p role="status" className="text-sm text-zinc-500">Loading employees...</p>;
  if (error) return <p role="alert" className="text-sm text-red-700">{error}
    <button type="button" className="ml-2 underline" onClick={() => setRetry(value => value + 1)}>Reload employees</button>
  </p>;
  if (!employees.length) return <p className="text-sm text-zinc-500">No current employees.</p>;

  return <div className="space-y-2">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <span className="text-xs text-zinc-500">Employee order</span>
      <div className="flex gap-2">
        {orderDirty && <button type="button" className={buttonClass + " border border-zinc-300"} disabled={saving} onClick={cancel}>Cancel Employee Order</button>}
        <button type="button" className={buttonClass + " bg-blue-600 text-white hover:bg-blue-700"} disabled={!orderDirty || dirty || saving} onClick={save}>Save Employee Order</button>
      </div>
    </div>
    {message && <p role="status" className="text-sm text-green-700">{message}</p>}
    <ul className="rounded-md border border-zinc-200 bg-white divide-y">
      {employees.map((employee, index) => (
        <li key={employee.id} className="flex items-center gap-2 pr-2">
          <Link to={"/solution/management/editemployee/" + encodeURIComponent(employee.id)}
            state={{ fromDepartment: true, departmentId: department.id }}
            onClick={event => {
              if (saving || ((dirty || orderDirty) && !window.confirm("Discard unsaved order and edit employee?"))) event.preventDefault();
            }}
            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 hover:bg-zinc-50 focus-visible:bg-zinc-50">
            <span className="w-6 shrink-0 text-center text-xs text-zinc-500 tabular-nums">{index + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-zinc-900 break-words">{employee.name}</div>
              {employee.position && <div className="text-xs text-zinc-500">{employee.position}</div>}
            </div>
            <MdOutlineEdit className="shrink-0 text-zinc-500" size={18} aria-hidden="true" />
          </Link>
          <div className="flex shrink-0 gap-1">
            <button type="button" title="Move employee up" aria-label={"Move employee " + employee.name + " up"} className={actionClass}
              disabled={dirty || saving || index === 0} onClick={() => move(index, -1)}><MdArrowUpward size={18} /></button>
            <button type="button" title="Move employee down" aria-label={"Move employee " + employee.name + " down"} className={actionClass}
              disabled={dirty || saving || index === employees.length - 1} onClick={() => move(index, 1)}><MdArrowDownward size={18} /></button>
          </div>
        </li>
      ))}
    </ul>
  </div>;
}

export default function Department() {
  const bearer = useHeader();
  const location = useLocation();
  const [expandedId, setExpandedId] = useState(location.state?.expandedDepartmentId ?? null);
  const [employeeDraft, setEmployeeDraft] = useState(false);
  const [rows, setRows] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const dirty = rows.some((row, index) => row.id !== savedIds[index]);

  const headers = { Authorization: "Bearer " + bearer };
  const applyRows = (data) => {
    setRows(data);
    setSavedIds(data.map(row => row.id));
    setExpandedId(previous => data.some(row => row.id === previous) ? previous : null);
    setReady(true);
  };

  const load = async () => {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await Axios.get(url, { headers });
      applyRows(result.data);
    } catch (err) {
      setError(errorText(err));
      setReady(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (bearer) load();
    // Load again only when the authentication token changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bearer]);

  const perform = async (request, success, after) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request();
      if (after) after();
      const result = await Axios.get(url, { headers });
      applyRows(result.data);
      setMessage(success);
    } catch (err) {
      setError(errorText(err));
      // The mutation may have succeeded even if refreshing failed.
      // Reload before allowing any further writes.
      setReady(false);
    } finally {
      setBusy(false);
    }
  };

  const add = (event) => {
    event.preventDefault();
    if (!name.trim() || !ready || locked || dirty) return;
    perform(() => Axios.post(url, { name: name.trim() }, { headers }), "Department added.", () => setName(""));
  };

  const move = (index, offset) => {
    const target = index + offset;
    if (locked || target < 0 || target >= rows.length) return;
    setRows(previous => {
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setMessage("");
  };

  const saveOrder = () => {
    if (locked || !dirty) return;
    perform(() => Axios.put(url + "/order", { ids: rows.map(row => row.id) }, { headers }), "Department order saved.");
  };

  const remove = (row) => {
    if (locked || dirty || !row.canDelete || !window.confirm('Delete department "' + row.name + '"?')) return;
    perform(() => Axios.delete(url + "/" + row.id, { headers }), "Department deleted.");
  };

  const locked = loading || busy || !ready || employeeDraft;

  return (
    <section className="mx-auto max-w-4xl space-y-4 pb-10">
      <h1 className="text-xl border-b pb-3">Department</h1>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}
        {!ready && <button type="button" className="ml-3 underline" disabled={loading || busy} onClick={load}>Reload</button>}
      </div>}
      {message && <div role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</div>}

      <form onSubmit={add} className="rounded-lg border bg-white p-4">
        <label htmlFor="department-name" className="block text-sm font-medium mb-2">Department name</label>
        <div className="flex flex-wrap gap-2">
          <input id="department-name" className="min-w-0 flex-1 rounded border border-zinc-300 px-3 py-2 text-sm" placeholder="Enter department name" value={name}
            onChange={event => setName(event.target.value)} disabled={locked || dirty} required />
          <button type="submit" className={buttonClass + " flex items-center gap-1 bg-green-600 text-white hover:bg-green-700"} disabled={locked || dirty || !name.trim()}>
            <MdAdd size={18} /> Add Department
          </button>
        </div>
      </form>

      <div className="rounded-lg border bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b">
          <div>
            <h2 className="font-semibold">Department list</h2>
            <p className="text-xs text-zinc-500">Click a department to view employees. Use the arrows to change its order.</p>
          </div>
          <div className="flex gap-2">
            {dirty && <button type="button" className={buttonClass + " border border-zinc-300"} disabled={locked}
              onClick={() => setRows(savedIds.map(id => rows.find(row => row.id === id)))}>Cancel</button>}
            <button type="button" className={buttonClass + " bg-blue-600 text-white hover:bg-blue-700"} disabled={locked || !dirty} onClick={saveOrder}>Save Order</button>
          </div>
        </div>
        {loading ? <p role="status" className="p-4 text-sm text-zinc-500">Loading departments...</p> :
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr><th className="px-3 py-3 text-left w-12">Order</th><th className="px-3 py-3 text-left">Department</th><th className="px-3 py-3 text-center">Current Employees</th><th className="px-3 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row, index) => (
                  <React.Fragment key={row.id}>
                  <tr className={expandedId === row.id ? "bg-zinc-50" : ""}>
                    <td className="px-3 py-3 text-zinc-500 tabular-nums">{index + 1}</td>
                    <td className="px-3 py-3 font-medium">
                      <button type="button" className="flex items-center gap-1.5 text-left text-zinc-900 hover:underline"
                        disabled={employeeDraft} aria-expanded={expandedId === row.id} aria-controls={expandedId === row.id ? "department-employees-" + row.id : undefined}
                        onClick={() => setExpandedId(previous => previous === row.id ? null : row.id)}>
                        {expandedId === row.id ? <MdKeyboardArrowDown size={20} className="shrink-0" /> : <MdKeyboardArrowRight size={20} className="shrink-0" />}
                        {row.name}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums font-medium">{row.employeeCount}</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" aria-label={"Move " + row.name + " up"} title="Move up" className={actionClass} disabled={locked || index === 0} onClick={() => move(index, -1)}><MdArrowUpward size={18} /></button>
                        <button type="button" aria-label={"Move " + row.name + " down"} title="Move down" className={actionClass} disabled={locked || index === rows.length - 1} onClick={() => move(index, 1)}><MdArrowDownward size={18} /></button>
                        <button type="button" aria-label={"Delete " + row.name} title={row.canDelete ? "Delete" : "Delete unavailable"} className={actionClass + " text-red-600"} disabled={locked || dirty || !row.canDelete} onClick={() => remove(row)}><MdDeleteOutline size={18} /></button>
                      </div>
                    </td>
                  </tr>
                  {expandedId === row.id && <tr id={"department-employees-" + row.id} className="bg-zinc-50">
                    <td colSpan={4} className="px-4 sm:px-8 py-3">
                      <DepartmentEmployees key={row.id} department={row} bearer={bearer} dirty={dirty || busy || loading || !ready} onDraftChange={setEmployeeDraft} />
                    </td>
                  </tr>}
                  </React.Fragment>
                ))}
                {ready && !rows.length && <tr><td colSpan={4} className="p-4 text-center text-zinc-500">No departments found.</td></tr>}
              </tbody>
            </table>
          </div>}
        <p className="border-t px-4 py-3 text-xs text-zinc-500">Only departments with no current employees can be deleted.</p>
      </div>
    </section>
  );
}
