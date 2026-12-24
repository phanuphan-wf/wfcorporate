import {
  canViewMarketingItem, canViewMarketingRoute, isMarketingLead, canManageMarketingWeb,
} from "./marketingPageAccess";
import { canManageAdsBudget } from "../components/solution/management/adsBudget/adsBudgetAccess";
import NavItems from "../components/login/navItem";

const allPages = [
  "/solution/dashboard",
  "/solution/frontdesk/visitorcheck",
  "/solution/frontdesk/redemption",
  "/solution/frontdesk/badgereceiving",
  "/solution/frontdesk/servicereceive",
  "/solution/frontdesk/survey",
  "/solution/datawarehouse/employeelist",
];
const webPages = [
  "/solution/datawarehouse/herobanner",
  "/solution/datawarehouse/highlightEx",
  "/solution/datawarehouse/calenderexpo",
  "/solution/datawarehouse/news",
  "/solution/datawarehouse/joinus",
];
const reports = [
  "/solution/management/adsbudget",
  "/solution/inside/report/buyerReport",
  "/solution/frontdesk/visitordata",
];

test.each([
  [1, [...allPages, ...webPages, ...reports]],
  [2, [...allPages, ...webPages]],
  [3, allPages],
])("Marketing A%s exposes exactly the requested menu pages", (ALevel, expected) => {
  const user = { Dept: 14, ALevel };
  const visible = NavItems.flatMap(parent => parent.sub
    ? parent.sub.filter(item => canViewMarketingItem(user, item, parent)).map(item => item.url)
    : canViewMarketingItem(user, parent) ? [parent.url] : []);
  expect(visible.sort()).toEqual([...expected].sort());
  for (const path of expected) expect(canViewMarketingRoute(user, path, NavItems)).toBe(true);
});

test("Marketing cannot bypass page access by directly entering restricted URLs", () => {
  for (const level of [1, 2, 3]) {
    const user = { Dept: 14, ALevel: level };
    for (const path of ["/solution/finance/invoice", "/solution/finance/collectionhistory",
      "/solution/sales/activity", "/solution/management/department",
      "/solution/management/editemployee/17", "/solution/datawarehouse/editcustomer/12",
      "/solution/management/jobapplication/jobform/1"]) {
      expect(canViewMarketingRoute(user, path, NavItems)).toBe(false);
    }
  }
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 2 }, reports[0], NavItems)).toBe(false);
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 2 }, reports[2], NavItems)).toBe(false);
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 3 }, webPages[0], NavItems)).toBe(false);
});

test("Job List detail routes follow the Web Information access", () => {
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 1 }, "/solution/datawarehouse/joinus/123", NavItems)).toBe(true);
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 2 }, "/solution/datawarehouse/joinus/123", NavItems)).toBe(true);
  expect(canViewMarketingRoute({ Dept: 14, ALevel: 3 }, "/solution/datawarehouse/joinus/123", NavItems)).toBe(false);
});

test("Ads Budget management is expanded only to Marketing A1", () => {
  expect(canManageAdsBudget({ Dept: 14, ALevel: 1 })).toBe(true);
  expect(canManageAdsBudget({ Dept: 14, ALevel: 2 })).toBe(false);
  expect(canManageAdsBudget({ Dept: 14, ALevel: 3 })).toBe(false);
  expect(canManageAdsBudget({ Dept: 1, ALevel: 1 })).toBe(true);
  expect(canManageAdsBudget({ Dept: 1, ALevel: 2 })).toBe(true);
  expect(canManageAdsBudget({ Dept: 13, ALevel: 1 })).toBe(false);
});

test("Other departments are not subject to the marketing route allowlist", () => {
  expect(canViewMarketingRoute({ Dept: 13, ALevel: 1 }, "/solution/finance/invoice", NavItems)).toBe(true);
  expect(canViewMarketingRoute({ Dept: 1, ALevel: 1 }, "/solution/management/department", NavItems)).toBe(true);
  expect(isMarketingLead({ Dept: "14", ALevel: "1" })).toBe(true);
  expect(canManageMarketingWeb({ Dept: "14", ALevel: "2" })).toBe(true);
});
