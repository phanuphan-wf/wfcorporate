import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Axios from "axios";
import AddNewProduct from "../addNewProduct";

const mockNavigate = jest.fn();
let mockUser;
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ cid: "123" }),
  useLocation: () => ({ state: { customerWizard: true, fromSales: true } }),
}));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("../addNewProduct/productInput", () => require("react").forwardRef(() => null));
jest.mock("../addNewProduct/productList", () => () => null);
jest.mock("axios", () => ({ __esModule: true, default: { defaults: { headers: {} }, get: jest.fn() } }));

let container, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  mockNavigate.mockClear();
  Axios.get.mockResolvedValue({ data: { name: "Example" } });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test.each([
  [{ Dept: 2, ALevel: 1 }, { centralCustomerCreated: true }],
  [{ Dept: 2, ALevel: 2 }, { customerId: "123", customerName: "Example" }],
  [{ Dept: 1, ALevel: 1 }, { customerId: "123", customerName: "Example" }],
])("customer wizard return respects the creator role %j", async (user, expectedState) => {
  mockUser = user;
  await act(async () => root.render(<AddNewProduct />));
  const finish = Array.from(container.querySelectorAll("button")).find(button => button.textContent === "Finish");
  await act(async () => finish.click());
  expect(mockNavigate).toHaveBeenCalledWith("/solution/sales/activity", { replace: true, state: expectedState });
});
