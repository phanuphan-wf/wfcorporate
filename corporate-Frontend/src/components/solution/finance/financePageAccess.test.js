import { Navigate } from "react-router-dom";
import NavItems from "../../login/navItem";
import { useAuth } from "../../hook/useAuth";
import { canViewMenuItem } from "../../../config/itPageAccess";
import { isMarketing, canViewMarketingItem, canViewMarketingRoute } from "../../../config/marketingPageAccess";
import FinancePageRoute from "./FinancePageRoute";
import {
  creditListAccess,
  collectionHistoryAccess,
  collectionReportAccess,
  salesReportAccess,
  printChequeAccess,
  visitorDataAccess,
  buyerReportAccess,
} from "./financePageAccess";

jest.mock("../../hook/useAuth", () => ({ useAuth: jest.fn() }));

const pages = [
  ["/solution/datawarehouse/creditlist", creditListAccess, ["1/1", "6/1", "13/1"]],
  ["/solution/finance/collectionhistory", collectionHistoryAccess, ["1/1", "6/1", "6/2", "13/1"]],
  ["/solution/finance/collectionreport", collectionReportAccess, ["1/1", "6/1", "13/1"]],
  ["/solution/finance/salereport", salesReportAccess, ["1/1", "2/1", "6/1", "13/1"]],
  ["/solution/accounting/printcheque", printChequeAccess, ["1/1", "11/1", "11/2", "13/1"]],
  ["/solution/frontdesk/visitordata", visitorDataAccess, ["1/1", "2/1", "2/2", "3/1", "3/2", "13/1", "14/1"]],
  ["/solution/inside/report/buyerReport", buyerReportAccess, ["1/1", "2/1", "2/2", "13/1", "14/1"]],
];

test.each(pages)("menu and direct route are consistent for %s", (path, access, allowedRoles) => {
  const placements = NavItems.flatMap(parent =>
    (parent.sub || []).filter(child => child.url === path).map(item => ({ parent, item }))
  );
  expect(placements.length).toBeGreaterThan(0);
  const child = <div>Page</div>;

  for (const Dept of Array.from({ length: 14 }, (_, i) => i + 1)) {
    for (const ALevel of [1, 2, 3]) {
      const expected = allowedRoles.includes(`${Dept}/${ALevel}`);
      for (const user of [{ Dept, ALevel }, { Dept: String(Dept), ALevel: String(ALevel) }]) {
        useAuth.mockReturnValue({ user });
        const menuVisible = placements.some(({ parent, item }) => isMarketing(user)
          ? canViewMarketingItem(user, item, parent)
          : canViewMenuItem(user, parent.show) && canViewMenuItem(user, item.show));
        expect(menuVisible).toBe(expected);
        if (expected) expect(canViewMarketingRoute(user, path, NavItems)).toBe(true);
        const result = FinancePageRoute({ access, children: child });
        if (expected) {
          expect(result).toBe(child);
        } else {
          expect(result.type).toBe(Navigate);
          expect(result.props.to).toBe("/solution/dashboard");
        }
      }
    }
  }
});

test("Sales Report remains in the original menu groups for Sales and Finance", () => {
  const sales = NavItems.find(item => item.title === "Report");
  const finance = NavItems.find(item => item.title === "Finance");
  const paths = parent => parent.sub.find(item => item.url === "/solution/finance/salereport").show;
  expect(canViewMenuItem({ Dept: 2, ALevel: 1 }, paths(sales))).toBe(true);
  expect(canViewMenuItem({ Dept: 2, ALevel: 1 }, paths(finance))).toBe(false);
  expect(canViewMenuItem({ Dept: 6, ALevel: 1 }, paths(finance))).toBe(true);
  expect(canViewMenuItem({ Dept: 6, ALevel: 1 }, paths(sales))).toBe(false);
});

test("unauthenticated users are redirected to login instead of rendering reviewed pages", () => {
  useAuth.mockReturnValue({ user: null });
  for (const [, access] of pages) {
    const result = FinancePageRoute({ access, children: <div>Page</div> });
    expect(result.type).toBe(Navigate);
    expect(result.props.to).toBe("/");
  }
});
