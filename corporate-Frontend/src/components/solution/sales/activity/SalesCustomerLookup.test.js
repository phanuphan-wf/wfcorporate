import { getBoothDefaults, getActivityHistory, getExhibitions, saveActivity, updateActivity } from "./salesActivityApi";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import SalesActivity from "./SalesActivity";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: null }),
}));
jest.mock("../../preexhibition/contractReceive/modalEditSign", () => ({ show, cid, onHide, aftEditSign }) =>
  show ? <div role="dialog" data-customer={cid}>
    <button type="button" onClick={onHide}>Cancel contact</button>
    <button type="button" onClick={aftEditSign}>Finish contact</button>
  </div> : null
);
jest.mock("../../preexhibition/contractPrint/modalEditAddr", () => ({ show, cid, aftEditSign }) =>
  show ? <div role="dialog" data-customer={cid}>
    <button type="button" onClick={aftEditSign}>Finish address</button>
  </div> : null
);
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: { Dept: 2, ALevel: 2, name: "Sales" } }) }));
jest.mock("axios", () => ({ __esModule: true, default: { get: jest.fn(), put: jest.fn() } }));

jest.mock("./salesActivityApi", () => ({
  getExhibitions: jest.fn(), getBoothDefaults: jest.fn(), getActivityHistory: jest.fn(), saveActivity: jest.fn(), updateActivity: jest.fn(),
}));

let container, root;
beforeEach(async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockResolvedValue({ data: [] });
  getExhibitions.mockResolvedValue([
    { id: "I001", name: "Home Mega Show 2027", endDate: "2027-01-22T00:00:00", selectable: true },
    { id: "I002", name: "Furniture Grand Sale 2027", endDate: "2027-03-05T00:00:00", selectable: true },
    { id: "I003", name: "Past Exhibition", endDate: "2026-05-30T00:00:00", selectable: false },
  ]);
  getBoothDefaults.mockResolvedValue([]);
  getActivityHistory.mockResolvedValue({ rows: [], hasMore: false });
  saveActivity.mockResolvedValue({ activityId: "test" });
  if (!window.crypto) window.crypto = {};
  if (!window.crypto.randomUUID) window.crypto.randomUUID = () => "12345678-1234-4234-8234-123456789012";
  Axios.put.mockResolvedValue({ status: 200 });
  await act(async () => root.render(<SalesActivity />));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  jest.clearAllMocks();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});
const search = async value => {
  act(() => {
    const input = container.querySelector('input[type="search"]');
    input.value = value;
    Simulate.change(input);
  });
  await act(async () => { jest.advanceTimersByTime(350); });
};

test("empty owned-customer search suggests add and prefills company name", async () => {
  await search("Example");
  expect(Axios.get).toHaveBeenCalledWith(expect.stringContaining("/salesCustomerSearch"), {
    params: { q: "Example", mode: "company" },
    headers: { Authorization: "Bearer mock-token" },
  });
  const button = Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === "Add new");
  expect(button).toBeTruthy();
  act(() => button.click());
  expect(mockNavigate).toHaveBeenCalledWith("/solution/datawarehouse/addnewcustomer",
    { state: { fromSales: true, customerName: "Example" } });
});

test("server lookup failure does not offer new customer", async () => {
  Axios.get.mockRejectedValue(new Error("network error"));
  await search("Example");
  expect(container.textContent).toContain("ค้นหาไม่สำเร็จ");
  expect(container.textContent).not.toContain("Add new");
});

test("similar customer names do not prevent opening the new customer form", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: {
    id: "1", name: "Example Ltd", address: "Bangkok", contacts: [],
  }, contact: null }] });
  await search("Example");
  expect(container.textContent).toContain("Example Ltd");
  const buttons = Array.from(container.querySelectorAll("button")).filter(b => b.textContent.trim() === "Add new");
  expect(buttons).toHaveLength(1);
  act(() => buttons[0].click());
  expect(mockNavigate).toHaveBeenCalledWith("/solution/datawarehouse/addnewcustomer",
    { state: { fromSales: true, customerName: "Example" } });
});

test("adding during a person search leaves the company name blank", async () => {
  act(() => Array.from(container.querySelectorAll("button")).find(b => b.textContent === "ชื่อบุคคล").click());
  await search("Example Person");
  act(() => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === "Add new").click());
  expect(mockNavigate).toHaveBeenCalledWith("/solution/datawarehouse/addnewcustomer",
    { state: { fromSales: true, customerName: "" } });
});

test("contact details are shown after selecting a company, not in company search", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: {
    id: "1", name: "Example Ltd", brand: "Example Brand", address: "Bangkok", phone: "02-1234567", email: "sales@example.invalid", web: "www.example.com", line: "@example_company",
    contacts: [{ id: "9", name: "Example Person", position: "Manager", phone: "081-1234567" }]
  }, contact: null }] });
  await search("Example");
  expect(container.textContent).toContain("Example Ltd");
  expect(container.textContent).not.toContain("02-1234567");
  expect(container.textContent).not.toContain("sales@example.invalid");
  expect(container.textContent).not.toContain("www.example.com");
  expect(container.textContent).not.toContain("@example_company");
  await act(async () => Array.from(container.querySelectorAll("button")).find(b => b.textContent.includes("Example Ltd")).click());
  expect(container.textContent).toContain("02-1234567");
  expect(container.textContent).toContain("sales@example.invalid");
  expect(container.textContent).not.toContain("Example Brand");
  expect(container.querySelector('a[href="https://www.example.com/"]').target).toBe("_blank");
  const companyLine = container.querySelector('a[href="https://line.me/R/ti/p/%40example_company"]');
  expect(companyLine.target).toBe("_blank");
  act(() => Simulate.click(companyLine, { preventDefault: () => {} }));
  expect(Array.from(container.querySelectorAll("button")).find(b => b.textContent === "LINE").getAttribute("aria-pressed")).toBe("true");
});


const companyWithRoles = {
  id: "1", name: "Example Ltd", address: "Bangkok",
  contacts: [
    { id: "9", name: "Signer", position: "Director", sign: true, billing: true, contact: false },
    { id: "10", name: "Sales Contact", position: "Manager", sign: false, billing: false, contact: true },
  ],
};
const selectCustomer = async name => act(async () =>
  Array.from(container.querySelectorAll("button")).find(b => b.textContent.includes(name)).click()
);
const contactSelect = () => Array.from(container.querySelectorAll("select"))
  .find(select => Array.from(select.options).some(option => option.value === "9"));

test("company selection defaults to sales contact and permits switching to Authorize/Bill", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  expect(contactSelect().value).toBe("10");
  expect(contactSelect().selectedOptions[0].textContent).toContain("[Contact]");
  expect(container.textContent).toContain("Authorize · Bill");
  act(() => {
    contactSelect().value = "9";
    Simulate.change(contactSelect());
  });
  expect(contactSelect().value).toBe("9");
  expect(contactSelect().selectedOptions[0].textContent).toContain("[Authorize · Bill]");
  expect(container.querySelector(".bg-green-100").textContent).toBe("Authorize");
  expect(container.querySelector(".bg-pink-100").textContent).toBe("Bill");
});

test("explicit person search is preferred over the company's default contact", async () => {
  act(() => Array.from(container.querySelectorAll("button")).find(b => b.textContent === "ชื่อบุคคล").click());
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: companyWithRoles.contacts[0] }] });
  await search("Signer");
  await selectCustomer("Signer");
  expect(contactSelect().value).toBe("9");
});

test("company without a marked contact leaves selection empty", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: { ...companyWithRoles, contacts: [companyWithRoles.contacts[0]] }, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  expect(contactSelect().value).toBe("");
});


test("company with no contacts can add one without leaving the activity draft", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: { ...companyWithRoles, contacts: [] }, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  const peopleSelect = Array.from(container.querySelectorAll("select"))
    .find(select => select.options[0].textContent.includes("เลือกผู้ติดต่อ"));
  expect(peopleSelect.value).toBe("");
  expect(peopleSelect.disabled).toBe(true);
  expect(container.textContent).toContain("บริษัทยังไม่มีรายชื่อผู้ติดต่อ");
  const channel = Array.from(container.querySelectorAll("button")).find(b => b.textContent === "LINE");
  act(() => channel.click());
  await selectCustomer("Add Contact Person");
  const dialog = container.querySelector('[role="dialog"]');
  expect(dialog.getAttribute("data-customer")).toBe("1");
  expect(dialog.closest("form")).toBeNull();
  Axios.get.mockResolvedValueOnce({ data: [{ authorizeID: 9, name: "New Contact", position: "Manager", tel: "0123456789", contact: true, sign: true, billing: true }] });
  await act(async () => Array.from(dialog.querySelectorAll("button")).find(b => b.textContent === "Finish contact").click());
  expect(Axios.get).toHaveBeenLastCalledWith(expect.stringContaining("/GetSignList/1"), {
    headers: { Authorization: "Bearer mock-token" }
  });
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(contactSelect().value).toBe("9");
  expect(container.textContent).toContain("0123456789");
  expect(channel.getAttribute("aria-pressed")).toBe("true");
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("closing contact editor without inserting leaves contact blank and add button available", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: { ...companyWithRoles, contacts: [] }, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  await selectCustomer("Add Contact Person");
  Axios.get.mockResolvedValueOnce({ data: [] });
  await act(async () => Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Cancel contact").click());
  expect(container.textContent).toContain("บริษัทยังไม่มีรายชื่อผู้ติดต่อ");
  expect(container.textContent).toContain("Add Contact Person");
});

test("editing company details refreshes the primary address without losing the sales draft", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  const channel = Array.from(container.querySelectorAll("button")).find(b => b.textContent === "LINE");
  act(() => channel.click());
  await act(async () => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === "Edit").click());
  const dialog = container.querySelector('[role="dialog"]');
  expect(dialog.getAttribute("data-customer")).toBe("1");
  expect(dialog.closest("form")).toBeNull();
  Axios.get.mockResolvedValueOnce({ data: [
    { useAdd: false, street: "Tax address" },
    { useAdd: true, street: "New address", province: "Bangkok", tel: "021234567", email: "new@example.com", web: "example.com", fax: "@newcompany" },
  ] });
  Axios.get.mockResolvedValueOnce({ data: { nickname: "Example alias" } });
  await act(async () => dialog.querySelector("button").click());
  expect(Axios.get).toHaveBeenCalledWith(expect.stringContaining("/getAddr/1"), { headers: { Authorization: "Bearer mock-token" } });
  expect(container.textContent).toContain("New address Bangkok");
  expect(container.textContent).toContain("Example alias");
  expect(container.textContent).not.toContain("Tax address");
  expect(container.textContent).toContain("@newcompany");
  expect(container.textContent).toContain("new@example.com");
  expect(contactSelect().value).toBe("10");
  expect(channel.getAttribute("aria-pressed")).toBe("true");
  expect(mockNavigate).not.toHaveBeenCalled();
});


const openContactDetails = async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  await selectCustomer("Edit Contact");
  return container.querySelector('[role="dialog"]');
};

const editField = (dialog, label, value) => {
  const input = Array.from(dialog.querySelectorAll("label")).find(l => l.textContent.includes(label)).querySelector("input");
  act(() => { input.value = value; Simulate.change(input); });
};

test("edit selected contact opens prefilled details and saves only editable fields without losing activity", async () => {
  const dialog = await openContactDetails();
  expect(dialog.closest("form")).toBeNull();
  expect(dialog.querySelector("input").value).toBe("Sales Contact");
  editField(dialog, "ชื่อผู้ติดต่อ", "Updated Contact");
  editField(dialog, "โทรศัพท์", "0812345678");
  editField(dialog, "LINE", "contact.line");
  editField(dialog, "Email", "contact@example.invalid");
  const channel = Array.from(container.querySelectorAll("button")).find(b => b.textContent === "LINE");
  act(() => channel.click());
  await act(async () => Simulate.submit(dialog.querySelector("form")));
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editSignname?contactDetailsOnly=true"), {
    authorizeID: 10, customerID: 1, name: "Updated Contact", position: "Manager",
    tel: "0812345678", line: "contact.line", email: "contact@example.invalid",
  }, { headers: { Authorization: "Bearer mock-token" } });
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(contactSelect().value).toBe("10");
  expect(container.textContent).toContain("Updated Contact");
  expect(container.textContent).toContain("0812345678");
  expect(container.textContent).toContain("contact.line");
  expect(container.textContent).toContain("contact@example.invalid");
  expect(container.querySelector(".bg-blue-100").textContent).toBe("Contact");
  expect(channel.getAttribute("aria-pressed")).toBe("true");
});

test("failed contact update keeps editor and original activity contact", async () => {
  const dialog = await openContactDetails();
  editField(dialog, "ชื่อผู้ติดต่อ", "Unsaved Name");
  Axios.put.mockRejectedValueOnce({ response: { status: 403 } });
  await act(async () => Simulate.submit(dialog.querySelector("form")));
  expect(dialog.querySelector('[role="alert"]').textContent).toContain("ไม่มีสิทธิ์");
  expect(dialog.querySelector("input").value).toBe("Unsaved Name");
  expect(contactSelect().selectedOptions[0].textContent).toContain("Sales Contact");
  act(() => Array.from(dialog.querySelectorAll("button")).find(b => b.textContent === "ยกเลิก").click());
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(contactSelect().selectedOptions[0].textContent).toContain("Sales Contact");
});

test("blank contact name is rejected before any save request", async () => {
  const dialog = await openContactDetails();
  editField(dialog, "ชื่อผู้ติดต่อ", "  ");
  await act(async () => Simulate.submit(dialog.querySelector("form")));
  expect(dialog.querySelector('[role="alert"]').textContent).toContain("กรุณากรอกชื่อผู้ติดต่อ");
  expect(Axios.put).not.toHaveBeenCalled();
});

test("fluid layout keeps contact details, outcome and actions together in the right column", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  const left = container.querySelector("#sales-customer-column");
  const right = container.querySelector("#sales-workflow-column");
  const details = container.querySelector("#sales-contact-details");
  const actions = container.querySelector("#sales-contact-actions");
  expect(left.parentElement).toBe(right.parentElement);
  expect(details.parentElement).toBe(right);
  expect(container.querySelector("#sales-contact-outcome")).toBeNull();
  await act(async () => {});
  await selectCustomer("เลือก Exhibition");
  act(() => details.querySelector('input[type="checkbox"]').click());
  const outcome = container.querySelector("#sales-contact-outcome");
  expect(outcome.parentElement).toBe(right);
  expect(details.nextElementSibling).toBe(outcome);
  expect(outcome.nextElementSibling).toBe(actions);
  expect(left.contains(outcome)).toBe(false);
  const fields = Array.from(outcome.querySelectorAll("select, input, textarea"));
  expect(fields[0].tagName).toBe("SELECT");
  expect(fields[1].type).toBe("number");
  expect(fields[2].type).toBe("number");
  expect(fields[3].tagName).toBe("TEXTAREA");
  act(() => {
    fields[0].value = "ลูกค้าสนใจ";
    Simulate.change(fields[0]);
  });
  act(() => Array.from(details.querySelectorAll("button")).find(b => b.textContent === "LINE").click());
  await act(async () => Simulate.submit(actions.closest("form")));
  expect(saveActivity).toHaveBeenCalledWith("mock-token", expect.objectContaining({
    customerId: 1, contactId: 10, channel: "LINE", outcome: "ลูกค้าสนใจ",
    exhibitions: [{ exhibitionId: "I001", expectedBooths: null, proposedBooths: null }],
  }));
  expect(container.textContent).toContain("บันทึกการติดต่อเรียบร้อยแล้ว");
});

test("contact links preselect activity channel without submitting or discarding the draft", async () => {
  const contact = {
    ...companyWithRoles.contacts[1], phone: "081-123-4567",
    line: "contact.line", email: "contact@example.invalid",
  };
  Axios.get.mockResolvedValue({ data: [{ customer: {
    ...companyWithRoles, phone: "02-123-4567", email: "office@example.invalid",
    contacts: [contact],
  }, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  const details = container.querySelector("#sales-contact-details");
  const date = details.querySelector('input[type="datetime-local"]').value;
  const assertChannel = name => {
    expect(Array.from(details.querySelectorAll("button")).find(b => b.textContent === name).getAttribute("aria-pressed")).toBe("true");
  };
  const clickLink = href => {
    const link = Array.from(container.querySelectorAll("a")).find(a => a.getAttribute("href") === href);
    expect(link).toBeTruthy();
    act(() => Simulate.click(link));
    return link;
  };
  // No dial URL exists until the user requests a call and sees the confirmation.
  expect(container.querySelector('a[href^="tel:"]')).toBeNull();
  await selectCustomer("LINE");
  act(() => container.querySelector('button[aria-label="โทร 081-123-4567"]').click());
  let dialog = container.querySelector('[role="dialog"]');
  expect(dialog.textContent).toContain("081-123-4567");
  assertChannel("LINE");
  expect(document.activeElement.textContent).toBe("ยกเลิก");
  act(() => dialog.querySelector("button").click());
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(container.querySelector('a[href^="tel:"]')).toBeNull();
  assertChannel("LINE");

  act(() => container.querySelector('button[aria-label="โทร 081-123-4567"]').click());
  dialog = container.querySelector('[role="dialog"]');
  expect(dialog.querySelector("a").getAttribute("href")).toBe("tel:0811234567");
  clickLink("tel:0811234567");
  assertChannel("โทรศัพท์");
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  const line = clickLink("https://line.me/ti/p/~contact.line");
  expect(line.target).toBe("_blank");
  assertChannel("LINE");
  clickLink("mailto:contact@example.invalid");
  assertChannel("Email");
  act(() => container.querySelector('button[aria-label="โทร 02-123-4567"]').click());
  assertChannel("Email");
  dialog = container.querySelector('[role="dialog"]');
  expect(dialog.textContent).toContain("02-123-4567");
  clickLink("tel:021234567");
  assertChannel("โทรศัพท์");
  clickLink("mailto:office@example.invalid");
  assertChannel("Email");
  expect(details.querySelector('input[type="datetime-local"]').value).toBe(date);
  expect(container.textContent).not.toContain("บันทึกการติดต่อเรียบร้อยแล้ว");
  expect(Axios.put).not.toHaveBeenCalled();
  await selectCustomer("LINE");
  assertChannel("LINE");
});

test("single-select keeps the chosen exhibition booth values and removes other selected exhibitions", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  await act(async () => {});
  await selectCustomer("เลือก Exhibition");
  const details = container.querySelector("#sales-contact-details");
  const checks = details.querySelectorAll('input[type="checkbox"]');
  act(() => checks[0].click());
  act(() => checks[1].click());
  const outcome = container.querySelector("#sales-contact-outcome");
  const expected = outcome.querySelector('input[type="number"]');
  act(() => { expected.value = "7"; Simulate.change(expected); });
  const single = Array.from(details.querySelectorAll("button")).find(b => b.textContent.includes("Home Mega Show 2027") && !b.hasAttribute("aria-expanded"));
  act(() => single.click());
  expect(details.querySelector('[aria-expanded]').getAttribute("aria-expanded")).toBe("false");
  expect(outcome.querySelectorAll('button[aria-label^="นำ "]')).toHaveLength(1);
  expect(outcome.querySelector('input[type="number"]').value).toBe("7");
  expect(outcome.textContent).not.toContain("Furniture Grand Sale 2027");
});

test("failed save retains draft and retry reuses the request ID", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  getBoothDefaults.mockResolvedValue([{ customer: { id: "1" }, exhibitionId: "I001", expected: 4, proposed: 2 }]);
  await search("Example");
  await selectCustomer("Example Ltd");
  await act(async () => {});
  await selectCustomer("เลือก Exhibition");
  const details = container.querySelector("#sales-contact-details");
  act(() => details.querySelector('input[type="checkbox"]').click());
  const outcome = container.querySelector("#sales-contact-outcome");
  const fields = outcome.querySelectorAll("select, input");
  expect(fields[1].value).toBe("4");
  expect(fields[2].value).toBe("2");
  act(() => { fields[0].value = "ลูกค้าสนใจ"; Simulate.change(fields[0]); });
  await selectCustomer("LINE");
  saveActivity.mockRejectedValueOnce(new Error("network"));
  const form = details.closest("form");
  await act(async () => Simulate.submit(form));
  expect(container.textContent).toContain("ข้อมูลในฟอร์มยังอยู่");
  expect(container.textContent).toContain("Example Ltd");
  expect(container.textContent).not.toContain("บันทึกการติดต่อเรียบร้อยแล้ว");
  const first = saveActivity.mock.calls[0][1];
  await act(async () => Simulate.submit(form));
  expect(saveActivity.mock.calls[1][1]).toEqual(first);
  expect(container.textContent).toContain("บันทึกการติดต่อเรียบร้อยแล้ว");
});

test("successful save reloads actual history and marks the confirmed record in the history section", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  await selectCustomer("เลือก Exhibition");
  const details = container.querySelector("#sales-contact-details");
  act(() => details.querySelector('input[type="checkbox"]').click());
  const outcome = container.querySelector("#sales-contact-outcome select");
  act(() => { outcome.value = "ลูกค้าสนใจ"; Simulate.change(outcome); });
  await selectCustomer("LINE");
  const confirmedId = "12345678-1234-4234-8234-123456789012";
  saveActivity.mockResolvedValueOnce({ activityId: confirmedId });
  const historyRow = {
    id: confirmedId + "-I001", groupId: confirmedId, customer: companyWithRoles,
    contactedAt: "2026-12-14T14:00", channel: "LINE", outcome: "ลูกค้าสนใจ",
    contact: "10", exhibitionId: "I001", expected: 2.25, proposed: 1.5,
  };
  getActivityHistory.mockResolvedValueOnce({ rows: [historyRow], hasMore: false });
  const section = container.querySelector("#sales-activity-history");
  section.scrollIntoView = jest.fn();
  await act(async () => Simulate.submit(details.closest("form")));
  expect(getActivityHistory).toHaveBeenLastCalledWith("mock-token", "1", "", 1);
  expect(section.scrollIntoView).toHaveBeenCalled();
  expect(section.textContent).toContain("บันทึกล่าสุด");
  expect(section.textContent).not.toContain("Example Ltd");
  expect(section.textContent).not.toContain("คาดหมาย");
  expect(section.textContent).toContain("เสนอ 1.5 บูธ");
  expect(section.textContent).toContain("Sales Contact");
  expect(section.textContent).not.toContain("ผู้บันทึก:");
  expect(section.querySelector("article").className).toContain("w-full");
});

test("history loads only for the selected customer, hides errors, and refreshes on a new selection", async () => {
  const section = container.querySelector("#sales-activity-history");
  expect(getActivityHistory).not.toHaveBeenCalled();
  expect(section.querySelector("select").disabled).toBe(true);
  const otherCompany = { ...companyWithRoles, id: "2", name: "Second Company" };
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  getActivityHistory.mockRejectedValueOnce({ response: { status: 500 } });
  await search("Example");
  await selectCustomer("Example Ltd");
  expect(getActivityHistory).toHaveBeenLastCalledWith("mock-token", "1", "", 1);
  expect(section.textContent).toContain("ไม่พบประวัติการติดต่อ");
  expect(section.textContent).not.toContain("HTTP 500");
  expect(section.textContent).not.toContain("ลองใหม่");
  expect(section.querySelector("article")).toBeNull();
  expect(section.querySelectorAll("button")).toHaveLength(0);
  const options = Array.from(section.querySelector("select").options).map(o => o.value);
  expect(options).toEqual(["", "I002", "I001", "I003"]);
  await act(async () => container.querySelector('button[aria-label="เปลี่ยนลูกค้า"]').click());
  Axios.get.mockResolvedValue({ data: [{ customer: otherCompany, contact: null }] });
  const row = { id: "new", groupId: "new", customer: otherCompany, contactedAt: "2026-12-14T14:00", channel: "LINE", outcome: "รอพิจารณา", note: "ขอพิจารณาขนาดพื้นที่", saleName: "Previous Salesperson", exhibitionId: "I002", expected: 2.25 };
  getActivityHistory.mockResolvedValueOnce({ rows: [row], hasMore: false });
  await search("Second");
  await selectCustomer("Second Company");
  expect(getActivityHistory).toHaveBeenLastCalledWith("mock-token", "2", "", 1);
  expect(section.textContent).not.toContain("Second Company");
  expect(section.textContent).toContain("ผู้บันทึก: Previous Salesperson");
  expect(section.textContent).toContain("รอพิจารณา — ขอพิจารณาขนาดพื้นที่");
  expect(section.textContent).not.toContain("คาดหมาย");
  expect(section.textContent).not.toContain("เสนอ ");
  expect(section.textContent).not.toContain("ไม่พบประวัติการติดต่อ");
  expect(section.querySelectorAll("article")).toHaveLength(1);
});

async function prepareDocumentOutcome(outcomeName, multiple = false) {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  await search("Example");
  await selectCustomer("Example Ltd");
  await selectCustomer("LINE");
  await selectCustomer("เลือก Exhibition");
  const details = container.querySelector("#sales-contact-details");
  const checks = details.querySelectorAll('input[type="checkbox"]');
  act(() => checks[0].click());
  if (multiple) act(() => checks[1].click());
  const outcome = container.querySelector("#sales-contact-outcome select");
  act(() => { outcome.value = outcomeName; Simulate.change(outcome); });
  return details.closest("form");
}

test.each([
  ["ขอใบเสนอราคา", "/solution/sales/quotation", 1],
  ["ยืนยันเข้าร่วมงาน", "/solution/sales/contractprint", 2],
])("single-exhibition %s confirms, saves once and navigates with saved activity context", async (outcome, route, documentAction) => {
  await prepareDocumentOutcome(outcome);
  const dialog = container.querySelector('[role="dialog"]');
  expect(dialog).not.toBeNull();
  expect(dialog.textContent).toContain("Home Mega Show 2027 (I001)");
  expect(saveActivity).not.toHaveBeenCalled();
  expect(mockNavigate).not.toHaveBeenCalled();
  const confirm = Array.from(dialog.querySelectorAll("button")).find(b => b.textContent.includes("ยืนยันและไปหน้า"));
  await act(async () => confirm.click());
  expect(saveActivity).toHaveBeenCalledTimes(1);
  expect(saveActivity).toHaveBeenCalledWith("mock-token", expect.objectContaining({
    customerId: 1, outcome, documentAction, exhibitions: [{ exhibitionId: "I001", expectedBooths: null, proposedBooths: null }],
  }));
  expect(mockNavigate).toHaveBeenCalledWith(route, { state: { salesActivity: expect.objectContaining({
    activityId: "test", customerId: 1, exhibitionId: "I001", customerName: "Example Ltd",
  }) } });
  expect(saveActivity.mock.invocationCallOrder[0]).toBeLessThan(mockNavigate.mock.invocationCallOrder[0]);
});

test("multiple exhibitions can save shared outcome but cannot open document confirmation or navigate", async () => {
  const form = await prepareDocumentOutcome("ขอใบเสนอราคา", true);
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(container.textContent).toContain("หากต้องการออกเอกสาร กรุณาเลือก Exhibition เพียง 1 งาน");
  await act(async () => Simulate.submit(form));
  expect(saveActivity).toHaveBeenCalledTimes(1);
  expect(saveActivity.mock.calls[0][1].exhibitions.map(e => e.exhibitionId)).toEqual(["I001", "I002"]);
  expect(saveActivity.mock.calls[0][1].documentAction).toBeNull();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("document confirmation cancel keeps the draft and failed save never navigates", async () => {
  const form = await prepareDocumentOutcome("ยืนยันเข้าร่วมงาน");
  const dialog = container.querySelector('[role="dialog"]');
  act(() => Array.from(dialog.querySelectorAll("button")).find(b => b.textContent === "กรอกข้อมูลต่อ").click());
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(saveActivity).not.toHaveBeenCalled();
  await act(async () => Simulate.submit(form));
  const confirm = Array.from(container.querySelector('[role="dialog"]').querySelectorAll("button")).find(b => b.textContent.includes("ยืนยันและไปหน้า"));
  saveActivity.mockRejectedValueOnce(new Error("network"));
  await act(async () => confirm.click());
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(container.querySelector('[role="dialog"]').textContent).toContain("ข้อมูลในฟอร์มยังอยู่");
  await act(async () => confirm.click());
  expect(saveActivity.mock.calls[1][1]).toEqual(saveActivity.mock.calls[0][1]);
  expect(mockNavigate).toHaveBeenCalledWith("/solution/sales/contractprint", expect.any(Object));
});

test("save only records the special result without navigation", async () => {
  await prepareDocumentOutcome("ขอใบเสนอราคา");
  const dialog = container.querySelector('[role="dialog"]');
  await act(async () => Array.from(dialog.querySelectorAll("button")).find(b => b.textContent === "บันทึกอย่างเดียว").click());
  expect(saveActivity).toHaveBeenCalledTimes(1);
  expect(saveActivity.mock.calls[0][1].documentAction).toBeNull();
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(container.querySelector('[role="dialog"]')).toBeNull();
});

test("history shows only persisted document confirmation and distinguishes quote and contract", async () => {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  const base = { customer: companyWithRoles, contactedAt: "2026-12-14T10:00", channel: "LINE", exhibitionId: "I001" };
  getActivityHistory.mockResolvedValueOnce({ rows: [
    { ...base, id: "quote", groupId: "quote", outcome: "ขอใบเสนอราคา", documentAction: 1, documentActionAt: "2026-12-14T15:00" },
    { ...base, id: "contract", groupId: "contract", outcome: "ยืนยันเข้าร่วมงาน", documentAction: 2 },
    { ...base, id: "plain", groupId: "plain", outcome: "ขอใบเสนอราคา", documentAction: null },
  ], hasMore: false });
  await search("Example");
  await selectCustomer("Example Ltd");
  const rows = container.querySelectorAll("#sales-activity-history article");
  expect(rows).toHaveLength(3);
  expect(rows[0].textContent).toContain("กดเปิดหน้าใบเสนอราคา · 2026-12-14 15:00");
  expect(rows[1].textContent).toContain("กดเปิดหน้าพิมพ์สัญญา");
  expect(rows[2].textContent).not.toContain("กดเปิดหน้า");
});

const historyEditRow = {
  id: "own-I001", groupId: "12345678-1234-4234-8234-123456789012", customer: companyWithRoles,
  contact: "10", contactedAt: "2026-12-14T14:00", channel: "LINE", outcome: "รอพิจารณา", note: "Original note",
  exhibitionId: "I001", expected: 1, proposed: 2, canEdit: true,
  editExhibitions: [{ exhibitionId: "I001", expected: 1, proposed: 2 }, { exhibitionId: "I003", expected: 3, proposed: 4 }],
};
async function openHistoryEditor(row) {
  Axios.get.mockResolvedValue({ data: [{ customer: companyWithRoles, contact: null }] });
  getActivityHistory.mockResolvedValue({ rows: [row, { ...row, id: "other", groupId: "other", canEdit: false, editExhibitions: null, saleName: "Other Salesperson" }], hasMore: false });
  await search("Example");
  await selectCustomer("Example Ltd");
  const buttons = container.querySelectorAll('button[aria-label="แก้ไขประวัติการติดต่อ"]');
  expect(buttons).toHaveLength(1);
  expect(buttons[0].parentElement.querySelector("h3").textContent).toBe("ผลการติดต่อ");
  expect(buttons[0].className).toContain("text-blue-700");
  await act(async () => buttons[0].click());
  return container.querySelector('[role="dialog"]');
}

test("only the original author can edit and editing a filtered row retains all exhibitions", async () => {
  const dialog = await openHistoryEditor(historyEditRow);
  expect(dialog.textContent).toContain("Past Exhibition");
  act(() => { const note = dialog.querySelector("textarea"); note.value = "Updated note"; Simulate.change(note); });
  updateActivity.mockResolvedValueOnce({ activityId: historyEditRow.groupId });
  await act(async () => Simulate.submit(dialog.querySelector("form")));
  expect(updateActivity).toHaveBeenCalledWith("mock-token", expect.objectContaining({ activityId: historyEditRow.groupId, customerId: 1, note: "Updated note", exhibitions: [
    { exhibitionId: "I001", expectedBooths: 1, proposedBooths: 2 }, { exhibitionId: "I003", expectedBooths: 3, proposedBooths: 4 },
  ] }));
  expect(saveActivity).not.toHaveBeenCalled();
  expect(container.textContent).toContain("แก้ไขประวัติการติดต่อเรียบร้อยแล้ว");
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(contactSelect().value).toBe("10");
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("document history locks outcome and exhibition, and failed edits retain the form", async () => {
  const dialog = await openHistoryEditor({ ...historyEditRow, documentAction: 1, outcome: "ขอใบเสนอราคา", editExhibitions: [historyEditRow.editExhibitions[0]] });
  const outcome = Array.from(dialog.querySelectorAll("select")).find(s => s.value === "ขอใบเสนอราคา");
  expect(outcome.disabled).toBe(true);
  expect(dialog.querySelector('button[aria-controls]')).toBeNull();
  updateActivity.mockRejectedValueOnce({ response: { status: 403 } });
  await act(async () => Simulate.submit(dialog.querySelector("form")));
  expect(dialog.textContent).toContain("ไม่มีสิทธิ์แก้ไขรายการนี้");
  expect(container.querySelector('[role="dialog"]')).toBeTruthy();
  expect(updateActivity.mock.calls[0][1]).not.toHaveProperty("documentAction");
});
