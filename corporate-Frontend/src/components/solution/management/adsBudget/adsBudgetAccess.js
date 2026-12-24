import { marketingLeadAccess } from "../../../../config/marketingPageAccess";

export const adsBudgetAccess = [{ dept: 1, acc: 1 }, { dept: 1, acc: 2 }, marketingLeadAccess];

export function canManageAdsBudget(user) {
  return adsBudgetAccess.some(({ dept, acc }) =>
    String(user?.Dept) === String(dept) && String(user?.ALevel) === String(acc));
}
