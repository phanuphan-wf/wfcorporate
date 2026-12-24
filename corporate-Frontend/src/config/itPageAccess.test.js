import { canViewMenuItem, isItLead } from "./itPageAccess";
import NavItems from "../components/login/navItem";

test.each([{ Dept: 13, ALevel: 1 }, { Dept: "13", ALevel: "1" }])(
  "IT lead can view every menu entry: %o", user => {
    expect(isItLead(user)).toBe(true);
    for (const parent of NavItems) {
      expect(canViewMenuItem(user, parent.show)).toBe(true);
      for (const child of parent.sub || []) {
        expect(canViewMenuItem(user, child.show)).toBe(true);
      }
    }
  });

test.each([[13, 2], [13, 3], [11, 1], [11, 2], [1, 1], [7, 1]])(
  "does not grant the IT exception to %s/%s", (Dept, ALevel) => {
    const user = { Dept, ALevel };
    expect(isItLead(user)).toBe(false);
    expect(canViewMenuItem(user, [{ dept: 2, acc: 2 }])).toBe(false);
    expect(canViewMenuItem(user, "all")).toBe(true);
  }
);

test("retains previous menu permissions and rejects missing users for restricted pages", () => {
  expect(canViewMenuItem({ Dept: 11, ALevel: 2 }, [{ dept: 11, acc: 2 }])).toBe(true);
  expect(canViewMenuItem({ Dept: "7", ALevel: "1" }, [{ dept: 7, acc: 1 }])).toBe(true);
  expect(canViewMenuItem(null, [{ dept: 13, acc: 1 }])).toBe(false);
  expect(isItLead(undefined)).toBe(false);
});
