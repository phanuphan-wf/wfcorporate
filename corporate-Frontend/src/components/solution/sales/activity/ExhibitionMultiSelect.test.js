import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import ExhibitionMultiSelect from "./ExhibitionMultiSelect";

const exhibitions = [
  { id: "one", name: "Home Mega Show" },
  { id: "two", name: "Furniture Fair" },
  { id: "three", name: "Furniture Grand Sale" },
];

function Harness({ disabled = false }) {
  const [selected, setSelected] = useState([]);
  return (
    <ExhibitionMultiSelect
      exhibitions={exhibitions}
      disabled={disabled}
      selected={selected}
      onSelectSingle={id => setSelected([id])}
      onToggle={(id) =>
        setSelected((prev) =>
          prev.includes(id)
            ? prev.filter((value) => value !== id)
            : [...prev, id],
        )
      }
    />
  );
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

test("dropdown hides options by default, filters by search, and preserves multiple selections when reopened", () => {
  act(() => root.render(<Harness />));
  const trigger = container.querySelector("button");
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
  act(() => trigger.click());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(3);
  act(() => container.querySelector('input[type="checkbox"]').click());
  const search = container.querySelector('input[type="search"]');
  act(() => {
    search.value = "Furniture";
    Simulate.change(search);
  });
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(2);
  act(() => container.querySelector('input[type="checkbox"]').click());
  act(() =>
    Array.from(container.querySelectorAll("button"))
      .find((b) => b.textContent === "เสร็จสิ้น")
      .click(),
  );
  expect(trigger.textContent).toContain("เลือกแล้ว 2 งาน");
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
  act(() => trigger.click());
  expect(
    container.querySelectorAll('input[type="checkbox"]:checked'),
  ).toHaveLength(2);
  act(() =>
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
  );
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

test("disabled until customer is selected and closes when clicking outside", () => {
  act(() => root.render(<Harness disabled />));
  const trigger = container.querySelector("button");
  expect(trigger.disabled).toBe(true);
  act(() => trigger.click());
  expect(container.querySelector('input[type="search"]')).toBeNull();
  act(() => root.render(<Harness />));
  act(() => trigger.click());
  act(() =>
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })),
  );
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

test("exhibition labels include their ID and the search accepts an ID", () => {
  act(() => root.render(<Harness />));
  const trigger = container.querySelector("button");
  act(() => trigger.click());
  expect(container.textContent).toContain("Home Mega Show (one)");
  const search = container.querySelector('input[type="search"]');
  act(() => {
    search.value = "two";
    Simulate.change(search);
  });
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
  expect(container.textContent).toContain("Furniture Fair (two)");
  act(() => container.querySelector('input[type="checkbox"]').click());
  expect(trigger.textContent).toContain("Furniture Fair (two)");
});


test("clicking an exhibition row replaces multiple selections and immediately closes; checkboxes keep it open", () => {
  act(() => root.render(<Harness />));
  const trigger = container.querySelector("button");
  act(() => trigger.click());
  let checks = container.querySelectorAll('input[type="checkbox"]');
  act(() => checks[0].click());
  act(() => checks[1].click());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(trigger.textContent).toContain("เลือกแล้ว 2 งาน");
  const single = Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Furniture Grand Sale (three)");
  act(() => single.click());
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(trigger.textContent).toContain("Furniture Grand Sale (three)");
  act(() => trigger.click());
  checks = container.querySelectorAll('input[type="checkbox"]');
  expect(Array.from(checks).map(c => c.checked)).toEqual([false, false, true]);
  act(() => checks[0].click());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(trigger.textContent).toContain("เลือกแล้ว 2 งาน");
  act(() => Array.from(container.querySelectorAll("button")).find(b => b.textContent === "เสร็จสิ้น").click());
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});
