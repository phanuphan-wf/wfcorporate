// Administrator preview and confirmed Sales department access.
export const salesActivityAccess = [
  { dept: 1, acc: 1 },
  { dept: 2, acc: 1 },
  { dept: 2, acc: 2 },
];

export function canAccessSalesActivity(user) {
  return salesActivityAccess.some(({ dept, acc }) =>
    Number(user?.Dept) === dept && Number(user?.ALevel) === acc
  );
}
