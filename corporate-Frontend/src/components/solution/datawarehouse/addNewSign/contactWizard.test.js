import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import AddNewSign from "../addNewSign";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ cid: "123" }),
  useLocation: () => ({ state: { customerWizard: true, fromSales: true } }),
}));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useLocalStorage", () => ({ useLocalStorage: () => [{ ALevel: 2 }] }));
jest.mock("@azure/storage-blob", () => ({ BlobServiceClient: jest.fn() }));
jest.mock("./modalDelSign", () => () => null);
jest.mock("axios", () => ({
  __esModule: true, default: { defaults: { headers: {} }, get: jest.fn(), post: jest.fn(), put: jest.fn() }
}));

let container, root;
const button = text => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === text);
const fill = (id, value) => act(() => {
  const input = container.querySelector("#" + id);
  input.value = value;
  Simulate.change(input);
});
beforeEach(async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.includes("/GetSignList/") ? [] : { name: "Company" } }));
  Axios.post.mockResolvedValue({ status: 200 });
  await act(async () => root.render(<AddNewSign />));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

test("Next skips an empty contact form", async () => {
  await act(async () => button("Next: Products").click());
  expect(Axios.post).not.toHaveBeenCalled();
  expect(mockNavigate).toHaveBeenCalledWith("/solution/datawarehouse/addnewproduct/123", expect.any(Object));
});
test("Save & Next waits for contact API before navigating", async () => {
  fill("name", "Sample Person");
  fill("signLine", "sample.line");
  let resolveSave;
  Axios.post.mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve; }));
  await act(async () => button("Save & Next").click());
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/addSignname"), expect.objectContaining({ name: "Sample Person", line: "sample.line" }));
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(button("Save & Next").disabled).toBe(true);
  await act(async () => resolveSave({ status: 200 }));
  expect(mockNavigate).toHaveBeenCalledTimes(1);
});
test("partial contact needs a name or can be cleared to skip", () => {
  fill("tel", "0123456789");
  expect(button("Save & Next").disabled).toBe(true);
  expect(container.textContent).toContain("Name is required");
  act(() => button("Clear Data").click());
  expect(button("Next: Products").disabled).toBe(false);
});
test("save failure retains contact and does not navigate", async () => {
  fill("name", "Sample Person");
  Axios.post.mockRejectedValueOnce({ response: { status: 409 } });
  await act(async () => button("Save & Next").click());
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(container.querySelector("#name").value).toBe("Sample Person");
  expect(container.textContent).toContain("HTTP 409");
});
test("save separately then Next avoids a duplicate", async () => {
  fill("name", "Sample Person");
  await act(async () => button("Save & Add Another").click());
  await act(async () => button("Next: Products").click());
  expect(Axios.post).toHaveBeenCalledTimes(1);
  expect(mockNavigate).toHaveBeenCalledTimes(1);
});
