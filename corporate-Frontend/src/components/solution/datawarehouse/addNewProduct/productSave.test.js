import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import AddNewProduct from "../addNewProduct";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ cid: "123" }),
  useLocation: () => ({ state: { customerWizard: true, fromSales: true } }),
}));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: { Dept: 2, ALevel: 2 } }) }));
jest.mock("@azure/storage-blob", () => ({ BlobServiceClient: jest.fn() }));
jest.mock("axios", () => ({ __esModule: true, default: { defaults: { headers: {} }, get: jest.fn(), post: jest.fn(), put: jest.fn() } }));

let container, root, records;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  records = [];
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.includes("/getProduct/") ? [...records] : { name: "Company" } }));
  Axios.post.mockImplementation((url, data) => {
    const saved = { productID: 7, customerID: data.CustomerID, name: data.Name, brand: data.Brand, detail: data.Detail, picture: data.Picture, pro_def: true };
    records.push(saved);
    return Promise.resolve({ status: 200, data: saved });
  });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});
const button = text => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === text);
const fill = async () => {
  await act(async () => root.render(<AddNewProduct />));
  act(() => { const input = container.querySelector("#name"); input.value = "Sample Product"; Simulate.change(input); });
};

test("submitting a product sends the numeric customer ID and reloads the list", async () => {
  await fill();
  await act(async () => button("Save & Add Another").click());
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/addProduct"), expect.objectContaining({ CustomerID: 123, Name: "Sample Product" }), expect.any(Object));
  expect(container.querySelector("#sign-list").textContent).toContain("Sample Product");
  expect(container.textContent).toContain("Product saved.");
  expect(container.querySelector("#name").value).toBe("");
});

test("an acknowledged save absent from the refreshed list is clearly reported", async () => {
  await fill();
  Axios.post.mockResolvedValueOnce({ status: 200, data: { productID: 7, name: "Sample Product" } });
  await act(async () => button("Save & Add Another").click());
  expect(container.textContent).toContain("product is not in the returned list");
  expect(container.textContent).not.toContain("Product saved.");
});

test("failed product save retains the input and reports the status", async () => {
  await fill();
  Axios.post.mockRejectedValueOnce({ response: { status: 409 } });
  await act(async () => button("Save & Add Another").click());
  expect(container.querySelector("#name").value).toBe("Sample Product");
  expect(container.textContent).toContain("HTTP 409");
});

test("wizard cannot finish during product submission", async () => {
  await fill();
  let finish;
  Axios.post.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await act(async () => button("Save & Add Another").click());
  expect(button("Save & Finish").disabled).toBe(true);
  await act(async () => finish({ status: 200, data: { productID: 7 } }));
  expect(button("Finish").disabled).toBe(false);
});

test("Finish saves the pending product before returning to sales", async () => {
  await fill();
  await act(async () => button("Save & Finish").click());
  expect(Axios.post).toHaveBeenCalledTimes(1);
  expect(mockNavigate).toHaveBeenCalledWith("/solution/sales/activity", expect.any(Object));
});

test("Finish skips a blank product form without writing", async () => {
  await act(async () => root.render(<AddNewProduct />));
  await act(async () => button("Finish").click());
  expect(Axios.post).not.toHaveBeenCalled();
  expect(mockNavigate).toHaveBeenCalled();
});

test("partially entered product must include a name or be cleared", async () => {
  await act(async () => root.render(<AddNewProduct />));
  act(() => { const input = container.querySelector("#brand"); input.value = "Sample Brand"; Simulate.change(input); });
  expect(button("Save & Finish").disabled).toBe(true);
  expect(container.textContent).toContain("Product name is required");
  act(() => button("Clear Data").click());
  expect(button("Finish").disabled).toBe(false);
});

test("failed Save & Finish stays on the form and retains the draft", async () => {
  await fill();
  Axios.post.mockRejectedValueOnce({ response: { status: 409 } });
  await act(async () => button("Save & Finish").click());
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(container.querySelector("#name").value).toBe("Sample Product");
});

test("Save & Add Another then Finish does not duplicate a product", async () => {
  await fill();
  await act(async () => button("Save & Add Another").click());
  await act(async () => button("Finish").click());
  expect(Axios.post).toHaveBeenCalledTimes(1);
  expect(mockNavigate).toHaveBeenCalled();
});
