import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import Department from "./Department";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

jest.mock("axios", () => ({ get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");

const departments = [
  { id: 2, name: "Sales", employeeCount: 4, canDelete: false, deleteReason: "Current employees exist." },
  { id: 20, name: "New Department", employeeCount: 0, canDelete: true },
];

let container, root;
const button = (name) => [...container.querySelectorAll("button")].find(b => b.textContent === name);
const action = (name) => container.querySelector('button[aria-label="' + name + '"]');

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/getEmp") ? [
    { id: "S01", name: "Sales Employee", department: 2, position: "Sales Executive" },
    { id: "S02", name: "Second Sales Employee", department: 2, position: "Sales Assistant" },
    { id: "M01", name: "Other Employee", department: 3, position: "Marketing" },
  ] : departments }));
  Axios.post.mockResolvedValue({});
  Axios.put.mockResolvedValue({});
  Axios.delete.mockResolvedValue({});
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("displays headcount and disables deletion for occupied departments", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  expect(container.querySelector("tbody tr").textContent).toContain("4");
  expect(action("Delete Sales").disabled).toBe(true);
  expect(container.textContent).not.toContain("Current employees exist.");
  expect(action("Delete New Department").disabled).toBe(false);
});

test("changes the display order without changing ids and saves explicitly", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  act(() => Simulate.click(action("Move New Department up")));
  expect(container.querySelector("tbody tr").textContent).toContain("New Department");
  expect(action("Delete New Department").disabled).toBe(true);
  expect(Axios.put).not.toHaveBeenCalled();
  Axios.get.mockResolvedValue({ data: [...departments].reverse() });
  await act(async () => Simulate.click(button("Save Order")));
  expect(Axios.put.mock.calls[0][1]).toEqual({ ids: [20, 2] });
});

test("deletes an empty department only after confirmation", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  jest.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  await act(async () => Simulate.click(action("Delete New Department")));
  expect(Axios.delete).not.toHaveBeenCalled();
  Axios.get.mockResolvedValue({ data: [departments[0]] });
  await act(async () => Simulate.click(action("Delete New Department")));
  expect(Axios.delete.mock.calls[0][0]).toMatch(/\/departments\/20$/);
  expect(container.querySelectorAll("tbody tr")).toHaveLength(1);
});

test("adds a trimmed department name", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  const input = container.querySelector("input");
  act(() => {
    input.value = "  Design  ";
    Simulate.change(input);
  });
  await act(async () => Simulate.submit(container.querySelector("form")));
  expect(Axios.post.mock.calls[0][1]).toEqual({ name: "Design" });
});


test("expands only the selected department and hides the employee list when collapsed", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  expect(Axios.get.mock.calls.some(([url]) => url.endsWith("/getEmp"))).toBe(false);
  await act(async () => Simulate.click(button("Sales")));
  expect(button("Sales").getAttribute("aria-expanded")).toBe("true");
  expect(container.textContent).toContain("Sales Employee");
  expect(container.textContent).not.toContain("Other Employee");
  expect(container.querySelector("a").getAttribute("href")).toBe("/solution/management/editemployee/S01");
  await act(async () => Simulate.click(button("Sales")));
  expect(container.textContent).not.toContain("Sales Employee");
  await act(async () => Simulate.click(button("New Department")));
  expect(container.textContent).toContain("No current employees.");
});

test("employee navigation passes the source department to the edit page", async () => {
  function Destination() {
    const location = useLocation();
    return <div>{location.pathname} / {location.state?.departmentId} / {String(location.state?.fromDepartment)}</div>;
  }
  await act(async () => root.render(
    <MemoryRouter initialEntries={["/solution/management/department"]}>
      <Routes>
        <Route path="/solution/management/department" element={<Department />} />
        <Route path="/solution/management/editemployee/:eid" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  ));
  await act(async () => Simulate.click(button("Sales")));
  await act(async () => container.querySelector("a").click());
  expect(container.textContent).toContain("/solution/management/editemployee/S01 / 2 / true");
});

test("restores the expanded department when returning from edit", async () => {
  await act(async () => root.render(
    <MemoryRouter initialEntries={[{ pathname: "/solution/management/department", state: { expandedDepartmentId: 2 } }]}>
      <Department />
    </MemoryRouter>
  ));
  expect(button("Sales").getAttribute("aria-expanded")).toBe("true");
  expect(container.textContent).toContain("Sales Employee");
});


test("reorders employees only within the expanded department and saves their ids", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  await act(async () => Simulate.click(button("Sales")));
  expect(button("Sales").className).not.toContain("text-blue");
  expect(action("Move employee Sales Employee up").disabled).toBe(true);
  act(() => Simulate.click(action("Move employee Second Sales Employee up")));
  expect(container.querySelector("li").textContent).toContain("Second Sales Employee");
  expect(button("Sales").disabled).toBe(true);
  expect(Axios.put).not.toHaveBeenCalled();

  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/getEmp") ? [
    { id: "S02", name: "Second Sales Employee", department: 2 },
    { id: "S01", name: "Sales Employee", department: 2 },
  ] : departments }));
  await act(async () => Simulate.click(button("Save Employee Order")));
  expect(Axios.put.mock.calls[0][0]).toMatch(/\/departments\/2\/employees\/order$/);
  expect(Axios.put.mock.calls[0][1]).toEqual({ ids: ["S02", "S01"] });
  expect(button("Sales").disabled).toBe(false);
  expect(container.querySelector("li").textContent).toContain("Second Sales Employee");
});

test("cancels an unsaved employee order without calling the API", async () => {
  await act(async () => root.render(<MemoryRouter><Department /></MemoryRouter>));
  await act(async () => Simulate.click(button("Sales")));
  act(() => Simulate.click(action("Move employee Second Sales Employee up")));
  act(() => Simulate.click(button("Cancel Employee Order")));
  expect(container.querySelector("li").textContent).not.toContain("Second Sales Employee");
  expect(button("Save Employee Order").disabled).toBe(true);
  expect(Axios.put).not.toHaveBeenCalled();
});
