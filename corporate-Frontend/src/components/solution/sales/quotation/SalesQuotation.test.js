import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import SalesQuotation from "./SalesQuotation";
import { renderInvoicePreview } from "../../finance/invoice/InvoicePrint";

let mockUser, mockState;
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("react-router-dom", () => ({ useLocation: () => ({ state: mockState, key: "test" }), useNavigate: () => jest.fn() }));
jest.mock("../../finance/invoice/InvoicePrint", () => ({ renderInvoicePreview: jest.fn(), printInvoiceMarkup: jest.fn() }));

let root, container;
const field = name => [...container.querySelectorAll("label")].find(l => l.querySelector("span")?.textContent === name)?.querySelector("input, select, textarea");
const change = (name, value) => act(() => { const el = field(name); el.value = value; Simulate.change(el); });
const click = name => act(() => Simulate.click([...container.querySelectorAll("button")].find(b => b.textContent === name)));
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  mockUser = { Dept: 2, ALevel: 2, name: "Demo", surname: "Sales" };
  mockState = null;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("standalone Sales form can select sample masters, calculate, validate and save an in-page draft", async () => {
  act(() => root.render(<SalesQuotation />));
  click("Save Draft");
  expect(container.querySelector('[role="alert"]').textContent).toContain("ลูกค้า");
  change("Exhibition", "demo-e1");
  change("Customer", "demo-c1");
  expect(field("Contact Person").value).toBe("demo-p1");
  change("จำนวน", "2");
  change("ราคา/หน่วย", "64200");
  expect(container.textContent).toContain("128,400.00");
  click("Save Draft");
  expect(container.textContent).toContain("บันทึกร่างทดลองในหน้านี้แล้ว");
  change("ราคา/หน่วย", "64000");
  click("เปิดร่างที่บันทึก");
  expect(field("ราคา/หน่วย").value).toBe("64200");
  jest.spyOn(window, "open").mockReturnValue({ close: jest.fn() });
  await act(async () => { Simulate.click([...container.querySelectorAll("button")].find(b => b.textContent === "Preview")); });
  expect(renderInvoicePreview).toHaveBeenCalledWith(expect.anything(), expect.stringContaining("ตัวอย่างก่อนพิมพ์"));
});

test("handoff keeps customer and exhibition fixed and copies proposed booth count", () => {
  mockState = { salesActivity: { activityId: "activity-1", customerId: 10, customerName: "Real handoff", customerAddress: "Address", exhibitionId: "I001", exhibitionName: "Show", proposedBooths: 2.5, contactId: 12, contactName: "Contact" } };
  act(() => root.render(<SalesQuotation />));
  expect(field("Customer").disabled).toBe(true);
  expect(field("Customer").value).toBe("10");
  expect(field("Exhibition").disabled).toBe(true);
  expect(field("จำนวน").value).toBe("2.5");
  expect(field("Contact Person").value).toBe("12");
});

test("Pre Exhibition uses the same form and denies other departments", () => {
  mockUser = { Dept: 3, ALevel: 2, name: "Pre" };
  act(() => root.render(<SalesQuotation preExhibition />));
  expect(field("Customer")).toBeTruthy();
  mockUser = { Dept: 6, ALevel: 1 };
  act(() => root.render(<SalesQuotation preExhibition />));
  expect(container.textContent).toContain("not authorized");
  expect(field("Customer")).toBeUndefined();
});
