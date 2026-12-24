import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import Axios from "axios";
import AdsBudget from "./AdsBudget";

jest.mock("axios", () => ({ get: jest.fn(), put: jest.fn() }));
jest.mock("../../../hook/useAuth", () => ({ useAuth: () => ({ user: { Dept: 1, ALevel: 2 } }) }));
jest.mock("../../../hook/useHeader", () => () => "mock-token");

const exhibitions = [
  { id: "later", name: "Later Exhibition", startDate: "2099-03-01", endDate: "2099-03-05" },
  { id: "next", name: "Next Exhibition", startDate: "2099-02-01", endDate: "2099-02-05" }
];
const snapshot = {
  media: [{ id: "tv", label: "TV", online: false }],
  budgets: [{ ads: "tv", budget: 250 }],
  campaigns: [],
  version: "mock"
};

let container, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/exhibitions") ? exhibitions : snapshot }));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("automatically loads the next exhibition and displays names without dates", async () => {
  await act(async () => root.render(<AdsBudget />));
  const select = container.querySelector("#ads-exhibition");
  expect(select.value).toBe("next");
  expect([...select.options].map(o => o.text)).toEqual(["Select an exhibition", "Later Exhibition (later)", "Next Exhibition (next)"]);
  expect(Axios.get.mock.calls[1][0]).toMatch(/\/api\/adsBudget\/next$/);
  expect(container.textContent).toContain("250.00");
});

test("edit and delete are inline icon buttons with hover titles and staged deletion", async () => {
  await act(async () => root.render(<AdsBudget />));
  const edit = container.querySelector('button[title="Edit"]');
  const remove = container.querySelector('button[title="Delete"]');
  expect(edit.textContent).toBe("");
  expect(remove.textContent).toBe("");
  expect(edit.querySelector("svg")).not.toBeNull();
  expect(remove.parentElement).toBe(edit.parentElement);
  expect(edit.parentElement.parentElement.querySelector("input")).not.toBeNull();

  act(() => Simulate.click(edit));
  expect(container.querySelector('button[title="Cancel edit"]')).not.toBeNull();
  expect(container.querySelector("input").disabled).toBe(false);
  jest.spyOn(window, "confirm").mockReturnValue(true);
  act(() => Simulate.click(remove));
  expect(container.textContent).toContain("Pending deletion upon save.");
  expect(container.querySelector('button[title="Undo deletion"]')).not.toBeNull();
  expect(Axios.put).not.toHaveBeenCalled();
});

test("formats budget and campaign amounts with commas and saves numeric values", async () => {
  const budgetSnapshot = {
    ...snapshot,
    media: [...snapshot.media, { id: "facebook", label: "Facebook", online: true }],
    budgets: [{ ads: "tv", budget: 2500.5 }, { ads: "facebook", budget: 12345.6 }],
    campaigns: [{ code: "c1", source: "facebook", campaign: "Reach", adstype: "Video", budget: 12345.6 }]
  };
  Axios.get.mockImplementation(url => Promise.resolve({ data: url.endsWith("/exhibitions") ? exhibitions : budgetSnapshot }));
  Axios.put.mockResolvedValue({ data: budgetSnapshot });
  await act(async () => root.render(<AdsBudget />));
  const [tv, campaign] = container.querySelectorAll("input");
  expect(tv.value).toBe("2,500.50");
  expect(campaign.value).toBe("12,345.60");
  const [tvEdit, campaignEdit] = container.querySelectorAll('button[title="Edit"]');
  act(() => Simulate.click(tvEdit));
  act(() => Simulate.click(campaignEdit));
  act(() => {
    tv.value = "1234567.89";
    Simulate.change(tv);
  });
  act(() => {
    campaign.value = "987654.32";
    Simulate.change(campaign);
  });
  expect(tv.value).toBe("1,234,567.89");
  expect(campaign.value).toBe("987,654.32");
  const submit = [...container.querySelectorAll("button")].find(b => b.textContent === "Submit / Save All");
  await act(async () => Simulate.click(submit));
  expect(Axios.put.mock.calls[0][1].changes).toEqual([
    { ads: "tv", budget: 1234567.89 },
    { ads: "facebook", campaigns: [{ code: "c1", budget: 987654.32 }] }
  ]);
});
