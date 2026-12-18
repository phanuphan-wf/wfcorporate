import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import BoothCountInput from "./BoothCountInput";
import { updateBoothCount } from "./activityDraft";

const exhibitions = [{ id: "a", name: "Home Mega Show" }, { id: "b", name: "Furniture Fair" }];

function Harness({ initial }) {
  const [events, setEvents] = useState(initial);
  return <BoothCountInput field="expected" label="จำนวนบูธคาดหมาย" exhibitions={exhibitions} events={events}
    onChange={(field, value, id) => setEvents(prev => updateBoothCount(prev, field, value, id))}/>;
}

let container;
let root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

const values = () => Array.from(container.querySelectorAll('input[type="number"]')).map(input => input.value);
const edit = (index, value) => act(() => {
  const input = container.querySelectorAll('input[type="number"]')[index];
  input.value = value;
  Simulate.change(input);
});

test("equal counts share one input; split preserves values and distinct edits cannot be collapsed accidentally", () => {
  act(() => root.render(<Harness initial={{ a: { expected: "6" }, b: { expected: "6" } }}/>));
  expect(values()).toEqual(["6"]);
  edit(0, "8");
  act(() => container.querySelector("button").click());
  expect(values()).toEqual(["8", "8"]);
  edit(1, "3");
  expect(values()).toEqual(["8", "3"]);
  expect(container.querySelector("button").disabled).toBe(true);
  edit(1, "8");
  expect(values()).toEqual(["8", "8"]);
  act(() => container.querySelector("button").click());
  expect(values()).toEqual(["8"]);
});

test("different saved values automatically open multiple number inputs, including zero vs unknown", () => {
  act(() => root.render(<Harness initial={{ a: { expected: "0" }, b: { expected: "" } }}/>));
  expect(values()).toEqual(["0", ""]);
  expect(container.textContent).toContain("Home Mega Show (a)");
  expect(container.textContent).toContain("Furniture Fair (b)");
});


test("booth input supports decimal keyboard and hundredth steps in shared and split mode", () => {
  act(() => root.render(<Harness initial={{ a: { expected: "1.5" }, b: { expected: "1.50" } }}/>));
  expect(container.querySelector("input").step).toBe("0.01");
  expect(container.querySelector("input").inputMode).toBe("decimal");
  edit(0, "2.25");
  act(() => container.querySelector("button").click());
  expect(values()).toEqual(["2.25", "2.25"]);
  edit(1, "1.75");
  expect(values()).toEqual(["2.25", "1.75"]);
});
