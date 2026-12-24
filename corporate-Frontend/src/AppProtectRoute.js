import SalesActivity from "./components/solution/sales/activity/SalesActivity";
import SalesQuotation from "./components/solution/sales/quotation/SalesQuotation";
import { preExhibitionQuotationAccess } from "./components/solution/sales/quotation/quotationAccess";
import { salesActivityAccess } from "./components/solution/sales/activity/salesAccess";
import Dashbord from "./components/solution/dashboard/dashboard";
import VisitorCheck from "./components/solution/frontdesk/visitorcheck/visitorcheck";
import Redemption from "./components/solution/frontdesk/redemption/redemption";
import VisitorData from "./components/solution/frontdesk/visitordata/visdata";
import ExhibitorBadge from "./components/solution/frontdesk/exhibitorBadge/exhibitorBadge";
import BuyerReport from "./components/solution/Report/buyerReport";
import ContractReceive from "./components/solution/preexhibition/contractReceive";
import AddNewCus from "./components/solution/datawarehouse/addNewCus";
import AddNewSign from "./components/solution/datawarehouse/addNewSign";
import AddNewProduct from "./components/solution/datawarehouse/addNewProduct";
import EditCustomer from "./components/solution/datawarehouse/editCus";
import CustomerHistoryData from "./components/solution/datawarehouse/customerHistoryData/customerHistoryData";
import CustomerData from "./components/solution/datawarehouse/customerData/customerData";
import CustomerDetail from "./components/solution/datawarehouse/customerData/customerDetail";
import VisitorSurvey from "./components/solution/frontdesk/survey/survey";
import ContractPrint from "./components/solution/preexhibition/contractPrint/contractPrint";
import CreateExhibition from "./components/solution/datawarehouse/createExhibition/createExhibition";
import SmsNumber from "./components/solution/datawarehouse/sms/smsNumber";
import CreateBooth from "./components/solution/datawarehouse/createBooth/createBooth";
import CreditList from "./components/solution/datawarehouse/creditterm/creditlist";
import FinancePageRoute from "./components/solution/finance/FinancePageRoute";
import { creditListAccess, visitorDataAccess, buyerReportAccess } from "./components/solution/finance/financePageAccess";
import CreateZone from "./components/solution/datawarehouse/createZone/createZone";

import Herobanner from "./components/solution/datawarehouse/Information/herobanner";
import HighlightEx from "./components/solution/datawarehouse/Information/highlight";
import Calenderexpo from "./components/solution/datawarehouse/Information/calendarexpo";
import News from "./components/solution/datawarehouse/Information/news";
import Joinus from "./components/solution/datawarehouse/Information/joinus";

import { path } from "d3";

import ServiceReceive from "./components/solution/frontdesk/ServiceReceive";
import ServiceQuota from "./components/solution/preexhibition/serviceQuota";

import CustomerFloorplan from "./components/solution/preexhibition/customerfloorplan/CustomerFloorplan";
import { shiftX } from "@observablehq/plot";


const AppProtectRoute = [
  { path: "sales/activity", element: <SalesActivity />, show: salesActivityAccess },
  { path: "sales/quotation", element: <SalesQuotation />, show: salesActivityAccess },
  { path: "preexhibition/quotation", element: <SalesQuotation preExhibition />, show: preExhibitionQuotationAccess },
  { path: "sales/contractprint", element: <ContractPrint salesMode />, show: salesActivityAccess },
  {
    path: "dashboard",
    element: <Dashbord />,
  },
  {
    path: "frontdesk/visitorcheck",
    element: <VisitorCheck />,
  },
  {
    path: "frontdesk/redemption",
    element: <Redemption />,
  },
  {
    path: "frontdesk/visitordata",
    element: <FinancePageRoute access={visitorDataAccess}><VisitorData /></FinancePageRoute>,
    show: visitorDataAccess,
  },
  {
    path: "frontdesk/badgereceiving",
    element: <ExhibitorBadge />,
  },
  {
    path: "frontdesk/servicereceive",
    element: <ServiceReceive />,
  },
  {
    path: "frontdesk/survey",
    element: <VisitorSurvey />,
  },
  {
    path: "inside/report/buyerReport",
    element: <FinancePageRoute access={buyerReportAccess}><BuyerReport /></FinancePageRoute>,
    show: buyerReportAccess,
  },
  {
    path: "preexhibition/contractreceive",
    element: <ContractReceive />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 6, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 2 },
      { dept: 6, acc: 2 },
    ],
  },
  {
    path: "preexhibition/contractprint",
    element: <ContractPrint />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 2 },
    ],
  },
  {
    path: "preexhibition/servicequota",
    element: <ServiceQuota />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 3, acc: 2 },
    ],
  },
  {
    path: "preexhibition/customerfloorplan",
    element: <CustomerFloorplan />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 3, acc: 2 },
    ],
  },
  {
    path: "datawarehouse/addnewcustomer",
    element: <AddNewCus />,
    show: [
      { dept: 2, acc: 1 },
      { dept: 2, acc: 2 },
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 6, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 2 },
      { dept: 6, acc: 2 },
    ],
  },
  {
    path: "datawarehouse/addnewsign/:cid",
    element: <AddNewSign />, 
  },
  {
    path: "datawarehouse/addnewproduct/:cid",
    element: <AddNewProduct />,
  },
  {
    path: "datawarehouse/editcustomer/:cid",
    element: <EditCustomer />,
  },
  {
    path: "datawarehouse/editcustomer/:cid",
    element: <EditCustomer />,
  },
  {
    path: "datawarehouse/customerhistorydata",
    element: <CustomerHistoryData />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 2, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 6, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 2, acc: 2 },
      { dept: 3, acc: 2 },
      { dept: 6, acc: 2 },
    ],
  },
  {
    path: "datawarehouse/customerdata",
    element: <CustomerData />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 2, acc: 1 },
      { dept: 3, acc: 1 },       
    ],
  },
  {
    path: "datawarehouse/customerDetail/:id",
    element: <CustomerDetail />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 2, acc: 1 },
      { dept: 3, acc: 1 },       
    ],
  },
  {
    path: "datawarehouse/createexhibition",
    element: <CreateExhibition />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 6, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 2 },
      { dept: 6, acc: 2 },
    ],
  },
  {
    path: "datawarehouse/createbooth",
    element: <CreateBooth />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 1 }, 
      { dept: 3, acc: 2 },
      { dept: 6, acc: 2 },
      { dept: 6, acc: 1 },
    ],
  },
  {
    path: "datawarehouse/createzone",
    element: <CreateZone />,
    show: [
      { dept: 1, acc: 1 },       
      { dept: 1, acc: 2 },
      { dept: 3, acc: 1 },   
      { dept: 3, acc: 2 },      
    ],
  },
  {
    path: "datawarehouse/sms",
    element: <SmsNumber />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },
      { dept: 3, acc: 2 },
    ],
  },
  {
    path: "datawarehouse/creditlist",
    element: <FinancePageRoute access={creditListAccess}><CreditList /></FinancePageRoute>,
    show: creditListAccess,
  },

  {
    path: "datawarehouse/herobanner",
    element:<Herobanner />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },     
    ],
  },

  {
    path: "datawarehouse/highlightEx",
    element:<HighlightEx />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },     
    ],
  },

  {
    path: "datawarehouse/calenderexpo",
    element:<Calenderexpo />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },     
    ],
  },

  {
    path: "datawarehouse/news",
    element:<News />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },     
    ],
  },

  {
    path: "datawarehouse/joinus",
    element:<Joinus />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },      
      { dept: 7, acc: 1 },
      { dept: 7, acc: 2 },    
    ],
  },
  {
    path: "datawarehouse/joinus/:id",
    element:<Joinus />,
    show: [
      { dept: 1, acc: 1 },
      { dept: 3, acc: 1 },      
      { dept: 7, acc: 1 },
      { dept: 7, acc: 2 }, 
          
    ],
  },

];

export default AppProtectRoute;
