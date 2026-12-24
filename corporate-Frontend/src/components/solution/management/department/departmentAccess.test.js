import { canManageDepartments } from "./departmentAccess";

test.each([[1, 1], [7, 1], [7, 2]])("permits Dept %s ALevel %s", (Dept, ALevel) => {
  expect(canManageDepartments({ Dept, ALevel })).toBe(true);
  expect(canManageDepartments({ Dept: String(Dept), ALevel: String(ALevel) })).toBe(true);
});

test.each([[1, 2], [6, 1], [6, 2], [7, 3], [2, 1], [10, 1], [12, 1]])(
  "denies Dept %s ALevel %s", (Dept, ALevel) => {
    expect(canManageDepartments({ Dept, ALevel })).toBe(false);
  }
);

test("denies missing authentication data", () => {
  expect(canManageDepartments(null)).toBe(false);
  expect(canManageDepartments({ Dept: 7 })).toBe(false);
});
