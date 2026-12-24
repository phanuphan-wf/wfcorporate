import TaxInvoice from "./components/solution/finance/taxinvoice/TaxInvoice";
import Invoice from "./components/solution/finance/invoice/Invoice";
import { documentAccess } from "./components/solution/finance/documentAccess";
import Collection from "./components/solution/finance/collection/collection";
import CommReport from "./components/solution/finance/commReport/CommReport";
import CollectionHistory from "./components/solution/finance/collectionHistory/collectionHistory";
import Cheque from "./components/solution/finance/chequeReport/report";
import Receiving from "./components/solution/finance/receivingReport/report";
import CollectionReport from "./components/solution/finance/collectionReport/report";
import SaleReport from "./components/solution/finance/saleReport/salereport";
import PrintCheque from "./components/solution/accounting/printCheque/printCheque";
import FinancePageRoute from "./components/solution/finance/FinancePageRoute";
import { collectionHistoryAccess, collectionReportAccess, salesReportAccess, printChequeAccess } from "./components/solution/finance/financePageAccess";

const AppRouteFinance = [
  { path: "finance/taxinvoice", element: <TaxInvoice />, show: documentAccess },
  { path: "finance/invoice", element: <Invoice />, show: documentAccess },
  {
    path: "finance/collection",
    element: <Collection />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 6, acc: 1 },
    ],
  },
  {
    path: "finance/commissionreport",
    element: <CommReport />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 6, acc: 1 },
    ],
  },
  {
    path: "finance/collectionhistory",
    element: <FinancePageRoute access={collectionHistoryAccess}><CollectionHistory /></FinancePageRoute>,
    show: collectionHistoryAccess,
  },
  {
    path: "finance/chequereport",
    element: <Cheque />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 6, acc: 1 },
    ],
  },
  {
    path: "finance/receivingreport",
    element: <Receiving />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 6, acc: 1 },
    ],
  },
  {
    path: "finance/collectionreport",
    element: <FinancePageRoute access={collectionReportAccess}><CollectionReport /></FinancePageRoute>,
    show: collectionReportAccess,
  },
  {
    path: "finance/salereport",
    element: <FinancePageRoute access={salesReportAccess}><SaleReport /></FinancePageRoute>,
    show: salesReportAccess,
  },
  {
    path: "accounting/printcheque",
    element: <FinancePageRoute access={printChequeAccess}><PrintCheque /></FinancePageRoute>,
    show: printChequeAccess,
  },
];

export default AppRouteFinance;
