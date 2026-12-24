// Preview access mirrors the existing Sales Activity and Pre Exhibition Contract Print roles.
import { salesActivityAccess } from "../activity/salesAccess";
export const preExhibitionQuotationAccess = [
  { dept: 1, acc: 1 },
  { dept: 1, acc: 2 },
  { dept: 3, acc: 1 },
  { dept: 3, acc: 2 },
];
export function canAccessQuotation(user, preExhibition = false) {
  return (
    preExhibition ? preExhibitionQuotationAccess : salesActivityAccess
  ).some(
    ({ dept, acc }) =>
      Number(user?.Dept) === dept && Number(user?.ALevel) === acc,
  );
}
