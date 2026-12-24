// Department administration is intentionally separate from employee administration.
export const departmentManagementAccess = [
  { dept: 1, acc: 1 },
  { dept: 7, acc: 1 },
  { dept: 7, acc: 2 },
];

export function canManageDepartments(user) {
  return departmentManagementAccess.some(({ dept, acc }) =>
    String(user?.Dept) === String(dept) &&
    String(user?.ALevel) === String(acc)
  );
}
