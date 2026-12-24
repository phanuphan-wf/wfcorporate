import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import PrintAddressModal from "../../preexhibition/contractPrint/modalEditAddr";
import ReceiveAddressModal from "../../preexhibition/contractReceive/modalEditAddr";
import EditCustomer from "../editCus";

jest.mock("react-router-dom", () => ({ useParams: () => ({}) }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useLocalStorage", () => ({ useLocalStorage: () => [{ ALevel: 2 }] }));
jest.mock("axios", () => ({ __esModule: true, default: { defaults: { headers: {} }, get: jest.fn(), post: jest.fn(), put: jest.fn() } }));

const address = { addrID: 8, street: "Old address", province: "Bangkok", district: "District 1", subDistrict: "Subdistrict 1", postal: "10100", tel: "02-1111111", fax: "old-line", web: "old.example.com", email: "old@example.com", taxID: "", taxName: "", branch: "1", subBranch: "000", useAdd: true, taxAdd: true };
let container, root, onClose;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  onClose = jest.fn();
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.includes("/getAddr/") ? [address] : url.includes("/getCustomer/") ? { id: 123, name: "Example", nickname: "Old alias" } : url.endsWith("/getProvince") ? [{ id: 1, name: "Bangkok" }, { id: 2, name: "Chiang Mai" }] : url.endsWith("/getDistrict/1") ? [{ id: 11, name: "District 1" }] : url.endsWith("/getSubDistrict/11") ? [{ id: 111, name: "Subdistrict 1", zip: 10100 }] : [] }));
  Axios.put.mockResolvedValue({ status: 200 });
  Axios.post.mockResolvedValue({ status: 200 });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});
const button = text => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === text);
const click = async text => act(async () => button(text).click());
const change = async (id, value) => act(async () => {
  const field = container.querySelector(`#${id}`);
  field.value = value;
  Simulate.change(field);
});
const renderModal = async Modal => act(async () => root.render(<Modal show cid={123} onHide={onClose} aftEditSign={onClose} />));

test.each([PrintAddressModal, ReceiveAddressModal])("Save & Close sends the edited address before closing (%p)", async Modal => {
  await renderModal(Modal);
  await click("edit");
  await change("line", "new-line");
  await change("website", "new.example.com");
  let resolveSave;
  Axios.put.mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve; }));
  await click("Save & Close");
  expect(onClose).not.toHaveBeenCalled();
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editAddr/123"), expect.objectContaining({ addrID: 8, Fax: "new-line", web: "new.example.com", Province: "Bangkok", District: "District 1", useAdd: true, taxAdd: true }), expect.any(Object));
  await act(async () => resolveSave({ status: 200 }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("failed request keeps the form open and retains input", async () => {
  await renderModal(PrintAddressModal);
  await click("edit");
  await change("line", "new-line");
  Axios.put.mockRejectedValueOnce({ response: { status: 403 } });
  await click("Save & Close");
  expect(onClose).not.toHaveBeenCalled();
  expect(container.querySelector("#line").value).toBe("new-line");
  expect(container.querySelector('[role="alert"]').textContent).toContain("permission");
});

test("closing after saving within the form does not save twice", async () => {
  await renderModal(PrintAddressModal);
  await click("edit");
  await change("tel", "02-2222222");
  await click("Save Address");
  await click("Save & Close");
  expect(Axios.put).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("changing province clears older district, subdistrict and postal values", async () => {
  await act(async () => root.render(<EditCustomer cid={123} />));
  await click("edit");
  expect(container.querySelector("#districtcmb").value).toBe("District 1");
  await change("province", "Chiang Mai");
  expect(container.querySelector("#districtcmb").value).toBe("");
  expect(container.querySelector("#subdistrictcmb").value).toBe("");
  await click("Save Address");
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editAddr/123"), expect.objectContaining({ Province: "Chiang Mai", District: "", SubDistrict: "", Postal: "" }), expect.any(Object));
});

test("Save & Close with an unopened or empty add form does not insert an address", async () => {
  await renderModal(PrintAddressModal);
  await click("Add new address");
  await click("Save & Close");
  expect(Axios.post).not.toHaveBeenCalled();
  expect(Axios.put).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("Save & Close saves only the changed nickname when the address is unchanged", async () => {
  await renderModal(PrintAddressModal);
  expect(container.querySelector("#customerNickname").value).toBe("Old alias");
  await change("customerNickname", "New alias");
  await click("Save & Close");
  expect(Axios.put).toHaveBeenCalledTimes(1);
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editCustomer/123"), { nickname: "New alias" }, expect.any(Object));
  expect(onClose).toHaveBeenCalledTimes(1);
});
