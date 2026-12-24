import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Axios from "axios";
import ContractPrint from "../../preexhibition/contractPrint/contractPrint";

const mockNavigate = jest.fn();
let mockState, mockUser;
jest.mock("react-router-dom", () => ({
  useLocation: () => ({ state: mockState }),
  useNavigate: () => mockNavigate,
}));
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("axios", () => ({
  __esModule: true, default: { get: jest.fn(), defaults: { headers: { common: {} } } },
}));
// Isolate the actual company and exhibition prefill from unrelated print sections.
jest.mock("react-to-print", () => () => null);
jest.mock("../../preexhibition/contractPrint/contractheader", () => () => null);
jest.mock("../../preexhibition/contractPrint/contractInfo", () => () => null);
jest.mock("../../preexhibition/contractPrint/contractDeco", () => () => null);
jest.mock("../../preexhibition/contractPrint/contractProduct", () => () => null);
jest.mock("../../preexhibition/contractPrint/contractPrintForm/contractPrintForm", () => () => null);
jest.mock("../../preexhibition/contractPrint/modalSearch", () => () => null);
jest.mock("../../preexhibition/contractPrint/modalEditSign", () => () => null);
jest.mock("../../preexhibition/contractPrint/modalEditAddr", () => () => null);

let container, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  mockUser = { Dept: 2, ALevel: 2, EmID: "S01" };
  mockState = { salesActivity: {
    activityId: "activity-123", customerId: 123, customerName: "Example Company",
    contactId: 9, exhibitionId: "I002", proposedBooths: 2.5,
  }};
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockImplementation(url => {
    if (url.includes("/getSign/123")) return Promise.resolve({ data: { name: "Authorized Signer", position: "Director", personalID: "" } });
    if (url.includes("/getAddr/123")) return Promise.resolve({ data: { street: "99 Test Road", province: "กรุงเทพมหานคร", tel: "02-1234567", email: "sales@example.test" } });
    if (url.includes("/getExhibition/false")) return Promise.resolve({ data: [
      { exhibitionID: "I001", name: "Other Exhibition", startDate: "2027-01-01T00:00:00", endDate: "2027-01-09T00:00:00", venueName: "Other Venue", showTime: "11.00" },
      { exhibitionID: "I002", name: "Selected Exhibition", startDate: "2027-02-01T00:00:00", endDate: "2027-02-09T00:00:00", venueName: "Selected Venue", showTime: "10.00" },
    ] });
    return Promise.reject(new Error("Unexpected request"));
  });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
  jest.clearAllMocks();
});

test("sales contract reuses existing company and exhibition components with authorized signer and selected show", async () => {
  await act(async () => root.render(<ContractPrint salesMode/>));
  expect(container.querySelector("#txt-company").value).toBe("Example Company");
  expect(container.querySelector("#txt-signname").value).toBe("Authorized Signer");
  expect(container.querySelector("#txt-addr").value).toContain("99 Test Road");
  expect(container.querySelector("#cmb-exhibition").value).toBe("I002");
  expect(container.querySelector("#txt-venue").value).toBe("Selected Venue");
  expect(container.textContent).toContain("จำนวนบูธที่เสนอจาก Sales Activity: 2.5 บูธ");
  expect(Axios.get).toHaveBeenCalledWith(expect.stringContaining("/getSign/123"), { headers: { Authorization: "Bearer mock-token" } });
  expect(Axios.get).toHaveBeenCalledWith(expect.stringContaining("/getExhibition/false?sales=true"));
});

test("unapproved sales level cannot mount contract data loaders", async () => {
  mockUser = { Dept: 2, ALevel: 3, EmID: "S01" };
  await act(async () => root.render(<ContractPrint salesMode/>));
  expect(container.textContent).toContain("not authorized");
  expect(Axios.get).not.toHaveBeenCalled();
});
