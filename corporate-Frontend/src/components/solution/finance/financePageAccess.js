import { marketingLeadAccess } from "../../../config/marketingPageAccess";

// Only explicitly reviewed pages; the remaining routes keep their existing rules.
export const creditListAccess = [
  { dept: 1, acc: 1 },
  { dept: 6, acc: 1 },
];

export const collectionHistoryAccess = [
  { dept: 1, acc: 1 },
  { dept: 6, acc: 1 },
  { dept: 6, acc: 2 },
];

export const collectionReportAccess = [
  { dept: 1, acc: 1 },
  { dept: 6, acc: 1 },
];

// Sales Report appears under two menus; the route allows the union of both.
export const salesReportFinanceAccess = [
  { dept: 1, acc: 1 },
  { dept: 6, acc: 1 },
];
export const salesReportReportAccess = [
  { dept: 1, acc: 1 },
  { dept: 2, acc: 1 },
];
export const salesReportAccess = [
  ...salesReportFinanceAccess,
  { dept: 2, acc: 1 },
];

export const printChequeAccess = [
  { dept: 1, acc: 1 },
  { dept: 11, acc: 1 },
  { dept: 11, acc: 2 },
];

export const visitorDataAccess = [
  { dept: 1, acc: 1 },
  { dept: 2, acc: 1 },
  { dept: 2, acc: 2 },
  { dept: 3, acc: 1 },
  { dept: 3, acc: 2 },
  marketingLeadAccess,
];

export const buyerReportAccess = [
  { dept: 1, acc: 1 },
  { dept: 2, acc: 1 },
  { dept: 2, acc: 2 },
  marketingLeadAccess,
];
