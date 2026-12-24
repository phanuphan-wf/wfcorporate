import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Axios from "axios";
import CustomerDetail from "./customerDetail";

jest.mock("react-router-dom", () => ({ useParams: () => ({ id: "123" }), useNavigate: () => jest.fn() }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("./customerEdit", () => () => null);
jest.mock("../../preexhibition/contractReceive/modalEditSign", () => () => null);
jest.mock("../../preexhibition/contractReceive/modalEditAddr", () => () => null);
jest.mock("../../preexhibition/contractReceive/modalEditProduct", () => () => null);
jest.mock("axios", () => ({ __esModule: true, default: { defaults: { headers: {} }, get: jest.fn() } }));

test("customer detail renders the two address phone numbers and saved main and other products", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  Axios.get.mockResolvedValue({ data: {
    customer: { id: 123, name: "Company" },
    mainAddr: { street: "Main address", tel: "02-1111111" },
    taxAddr: { street: "Tax address", tel: "02-2222222" },
    product: [{ productID: 1, name: "First product", pro_def: true }, { productID: 2, name: "Second product", pro_def: false }],
  } });
  try {
    await act(async () => root.render(<CustomerDetail />));
    expect(container.textContent).toContain("02-1111111");
    expect(container.textContent).toContain("02-2222222");
    expect(container.textContent).toContain("First product");
    expect(container.textContent).toContain("Second product");
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});
