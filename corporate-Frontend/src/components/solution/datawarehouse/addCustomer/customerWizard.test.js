import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import AddNewCus from "../addNewCus";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: { fromSales: true, customerName: "Example" } }),
}));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("axios", () => ({
  __esModule: true,
  default: { defaults: { headers: {} }, get: jest.fn(), post: jest.fn() },
}));

let container, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/getCType") ? [{ id: 1, type: "none" }] : [] }));
  Axios.post.mockResolvedValue({ data: 123 });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  jest.clearAllMocks();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});
const render = async () => {
  await act(async () => { root.render(<AddNewCus />); });
  await act(async () => { jest.advanceTimersByTime(350); });
};
const save = () => Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Save & Next");

test("new customer with no address can save atomically and navigate to contact step", async () => {
  await render();
  expect(container.querySelector("#txtname").value).toBe("Example");
  await act(async () => { save().click(); });
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/addNewCus"),
    expect.objectContaining({ Name: "Example", TypeID: 1, Address: expect.objectContaining({ Province: "", District: "", SubDistrict: "", Tel: "" }) }),
    expect.objectContaining({ headers: { Authorization: "Bearer mock-token" } }));
  expect(mockNavigate).toHaveBeenCalledWith("/solution/datawarehouse/addnewsign/123",
    { replace: true, state: { customerWizard: true, fromSales: true } });
});

test("exact name from global lookup blocks submit, while similar names are informative", async () => {
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/customerNameMatches") ? [{ name: "Example", exact: true }] : [] }));
  await render();
  expect(container.textContent).toContain("Already exists");
  expect(save().disabled).toBe(true);
  act(() => {
    const input = container.querySelector("#txtname");
    input.value = "Example 2";
    Simulate.change(input);
  });
  Axios.get.mockResolvedValue({ data: [{ name: "Example", exact: false }] });
  await act(async () => { jest.advanceTimersByTime(350); });
  expect(save().disabled).toBe(false);
  expect(container.textContent).toContain("Existing customers");
});

test("duplicate rejected by server even when suggestion did not find it", async () => {
  Axios.post.mockRejectedValue({ response: { status: 409, data: { message: "Customer name already exists in the system." } } });
  await render();
  await act(async () => { save().click(); });
  expect(container.textContent).toContain("Customer name already exists");
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("optional nickname is sent with the new customer without replacing the legal name", async () => {
  await render();
  act(() => {
    const field = container.querySelector("#txtNickname");
    field.value = "Example alias";
    Simulate.change(field);
  });
  await act(async () => { save().click(); });
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/addNewCus"),
    expect.objectContaining({ Name: "Example", Nickname: "Example alias" }), expect.any(Object));
});
