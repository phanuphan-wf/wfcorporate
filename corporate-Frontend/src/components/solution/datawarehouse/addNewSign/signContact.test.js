import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import { dataContext } from "../addNewSign";
import SignInput from "./signInput";
import SignList from "./signList";

jest.mock("../addNewSign", () => ({ dataContext: require("react").createContext() }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");
jest.mock("../../../hook/useLocalStorage", () => ({ useLocalStorage: () => [{ ALevel: 1 }] }));
jest.mock("@azure/storage-blob", () => ({ BlobServiceClient: jest.fn() }));
jest.mock("./modalDelSign", () => () => null);
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    defaults: { headers: {} },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

const savedContact = {
  authorizeID: 11, customerID: 7, name: "Example", position: "Manager",
  tel: "", personalID: "", sign: true, billing: true, signature: "0", picture: "0",
  line: "example.line", email: "example@example.invalid",
};
function Harness() {
  const uploadC = useState(false);
  const signnameC = useState({ name: "", position: "", tel: "", personalID: "", line: "", email: "" });
  const editlistC = useState(false);
  return <dataContext.Provider value={{ cusID: 7, uploadC, signnameC, editlistC }}>
    <SignInput /><SignList />
  </dataContext.Provider>;
}

let container;
let root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockResolvedValue({ data: [savedContact] });
  Axios.post.mockResolvedValue({ status: 200 });
  Axios.put.mockResolvedValue({ status: 200 });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

const setInput = (id, value) => act(() => {
  const input = container.querySelector("#" + id);
  input.value = value;
  Simulate.change(input);
});
const clickButton = label => Array.from(container.querySelectorAll("button")).find(b => b.textContent.trim() === label);

test("new contact submits LINE and email through existing add API and resets fields", async () => {
  await act(async () => root.render(<Harness />));
  setInput("name", "New Contact");
  setInput("signLine", "new.line");
  setInput("signEmail", "new@example.invalid");
  await act(async () => clickButton("Submit").click());
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/addSignname"), expect.objectContaining({
    name: "New Contact", line: "new.line", email: "new@example.invalid",
  }));
  expect(container.querySelector("#signLine").value).toBe("");
  expect(container.querySelector("#signEmail").value).toBe("");
});

test("list shows LINE and email; edit preloads and saves changes including clearing LINE", async () => {
  await act(async () => root.render(<Harness />));
  const list = container.querySelector("#sign-list");
  expect(list.textContent).toContain("example.line");
  expect(list.textContent).toContain("example@example.invalid");
  act(() => clickButton("edit").click());
  expect(container.querySelector("#signLine").value).toBe("example.line");
  expect(container.querySelector("#signEmail").value).toBe("example@example.invalid");
  setInput("signLine", "");
  setInput("signEmail", "updated@example.invalid");
  await act(async () => clickButton("Edit Data").click());
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editSignname"), expect.objectContaining({
    authorizeID: 11, line: null, email: "updated@example.invalid",
  }));
});

test("contacts with null values render empty editable inputs and placeholders in the list", async () => {
  Axios.get.mockResolvedValue({ data: [{ ...savedContact, line: null, email: null }] });
  await act(async () => root.render(<Harness />));
  expect(container.querySelector("#sign-list").textContent).toContain("LINE :-");
  expect(container.querySelector("#sign-list").textContent).toContain("Email :-");
  act(() => clickButton("edit").click());
  expect(container.querySelector("#signLine").value).toBe("");
  expect(container.querySelector("#signEmail").value).toBe("");
});


test("set contact sends only the intended role and refreshes the list", async () => {
  const other = { ...savedContact, authorizeID: 12, name: "Other Contact", sign: false, billing: false, contact: true };
  Axios.get.mockResolvedValueOnce({ data: [{ ...savedContact, contact: false }, other] });
  await act(async () => root.render(<Harness />));
  expect(container.textContent).toContain("Contact Person");
  Axios.get.mockResolvedValueOnce({ data: [{ ...savedContact, contact: true }, { ...other, contact: false }] });
  await act(async () => clickButton("set contact").click());
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/editSignname?contactOnly=true"), {
    authorizeID: 11, customerID: 7, contact: true,
  });
  const rows = container.querySelector("#sign-list").querySelectorAll(".border.rounded-md");
  expect(rows[0].textContent).toContain("Contact Person");
  expect(rows[0].textContent).toContain("Sign Person");
  expect(rows[0].textContent).toContain("Bill Person");
  expect(rows[1].textContent).not.toContain("Contact Person");
  expect(clickButton("clear contact")).toBeUndefined();
  expect(rows[0].textContent).not.toContain("set contact");
  expect(rows[1].textContent).toContain("set contact");
  Axios.get.mockResolvedValueOnce({ data: [{ ...savedContact, contact: false }, { ...other, contact: true }] });
  await act(async () => clickButton("set contact").click());
  expect(Axios.put).toHaveBeenLastCalledWith(expect.stringContaining("/editSignname?contactOnly=true"), {
    authorizeID: 12, customerID: 7, contact: true,
  });
  expect(clickButton("clear contact")).toBeUndefined();
});

test("Sign Person API 500 shows a recoverable error and retry loads the list", async () => {
  Axios.get.mockRejectedValueOnce({ response: { status: 500 } });
  await act(async () => root.render(<Harness />));
  expect(container.querySelector('[role="alert"]').textContent).toContain("HTTP 500");
  expect(container.querySelector("#sign-list").textContent).not.toContain("No sign person has been added.");
  await act(async () => clickButton("Retry").click());
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.querySelector("#sign-list").textContent).toContain("example.line");
});

test("Sign Person API 403 shows permission error without crashing", async () => {
  Axios.get.mockRejectedValueOnce({ response: { status: 403 } });
  await act(async () => root.render(<Harness />));
  expect(container.querySelector('[role="alert"]').textContent).toContain("do not have permission");
  expect(container.querySelector("#sign-list").textContent).not.toContain("No sign person has been added.");
});

test("Sign Person API invalid data is not rendered as a list", async () => {
  Axios.get.mockResolvedValueOnce({ data: { message: "unexpected response" } });
  await act(async () => root.render(<Harness />));
  expect(container.querySelector('[role="alert"]').textContent).toContain("Invalid response");
});

test("empty Sign Person list is a normal state, not an error", async () => {
  Axios.get.mockResolvedValueOnce({ data: [] });
  await act(async () => root.render(<Harness />));
  expect(container.querySelector("#sign-list").textContent).toContain("No sign person has been added.");
  expect(container.querySelector('[role="alert"]')).toBeNull();
});
