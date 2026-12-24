import { departmentManagementAccess } from "../solution/management/department/departmentAccess";
import { adsBudgetAccess } from "../solution/management/adsBudget/adsBudgetAccess";
import { preExhibitionQuotationAccess } from "../solution/sales/quotation/quotationAccess";
import { salesActivityAccess } from "../solution/sales/activity/salesAccess";
import { documentAccess } from "../solution/finance/documentAccess";
import { collectionHistoryAccess, collectionReportAccess, creditListAccess, salesReportFinanceAccess, salesReportReportAccess, printChequeAccess, visitorDataAccess, buyerReportAccess } from "../solution/finance/financePageAccess";
const NavItems = [
  {
    title: "Dashboard",
    url: "/solution/dashboard",
    show: "all",
  },
  {
    title: "Front Desk",
    url: "",
    show: "all",
    sub: [
      {
        title: "Visitor Check",
        url: "/solution/frontdesk/visitorcheck",
        show: "all",
      },
      {
        title: "Redemption",
        url: "/solution/frontdesk/redemption",
        show: "all",
      },
      {
        title: "Badge Receiving",
        url: "/solution/frontdesk/badgereceiving",
        show: "all",
      },
      {
        title: "Services Receiving",
        url: "/solution/frontdesk/servicereceive",
        show: "all",
      },
      {
        title: "Visitor Survey",
        url: "/solution/frontdesk/survey",
        show: "all",
      },
    ],
  },
  {
    title: "Pre Exhibition",
    url: "",
    show: "all",
    sub: [
      {
        title: "Contract Receiving",
        url: "/solution/preexhibition/contractreceive",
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
        title: "Quotation",
        url: "/solution/preexhibition/quotation",
        show: preExhibitionQuotationAccess,
      },
      {
        title: "Contract Print",
        url: "/solution/preexhibition/contractprint",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },
          { dept: 1, acc: 2 },
          { dept: 3, acc: 2 },
        ],
      },
      {
        title: "Services Quota",
        url: "/solution/preexhibition/servicequota",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },
          { dept: 3, acc: 2 },
        ],
      },
      {
        title: "Customer Floorplan",
        url: "solution/preexhibition/customerfloorplan",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },
          { dept: 3, acc: 2 },
        ],
      },
    ],
  },
  {
    title: "Sales",
    url: "",
    show: salesActivityAccess,
    sub: [
      { title: "Sales Activity", url: "/solution/sales/activity", show: salesActivityAccess },
      { title: "Quotation", url: "/solution/sales/quotation", show: salesActivityAccess },
    ],
  },
  {
    title: "Finance",
    url: "",
    show: [
      { dept: 1, acc: 1 },
      { dept: 6, acc: 1 },
      { dept: 6, acc: 2 },
    ],
    sub: [
      {
        title: "Invoice",
        url: "/solution/finance/invoice",
        show: documentAccess,
      },
      {
        title: "Tax Invoice",
        url: "/solution/finance/taxinvoice",
        show: documentAccess,
      },
      {
        title: "Collection Record",
        url: "/solution/finance/collection",
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },
        ],
      },
      {
        title: "Collection History",
        url: "/solution/finance/collectionhistory",
        show: collectionHistoryAccess,
      },
      {
        title: "Commission Report",
        url: "/solution/finance/commissionreport",
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },
        ],
      },
      {
        title: "Cheque Report",
        url: "/solution/finance/chequereport",
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },
        ],
      },
      {
        title: "Receiving Report",
        url: "/solution/finance/receivingreport",
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },
        ],
      },
      {
        title: "Collection Report",
        url: "/solution/finance/collectionreport",
        show: collectionReportAccess,
      },
      {
        title: "Sales Report",
        url: "/solution/finance/salereport",
        show: salesReportFinanceAccess,
      },
      {
        title: "Credit List",
        url: "/solution/datawarehouse/creditlist",
        show: creditListAccess,
      },
    ],
  },

  {
    title: "Accounting",
    url: "",
    show: printChequeAccess,
    sub: [
      {
        title: "Print Cheque",
        url: "/solution/accounting/printcheque",
        show: printChequeAccess,
      },      
    ],
  },

  {
    title: "Report",
    url: "",
    show: [
      { dept: 1, acc: 1 },
      { dept: 2, acc: 1 },
      { dept: 2, acc: 2 },
      { dept: 3, acc: 1 },
      { dept: 3, acc: 2 },
    ],
    sub: [
      {
        title: "Buyer Report",
        url: "/solution/inside/report/buyerReport",
        show: buyerReportAccess,
      },
      {
        title: "Visitor Data",
        url: "/solution/frontdesk/visitordata",
        show: visitorDataAccess,
      },
      {
        title: "Sales Report",
        url: "/solution/finance/salereport",
        show: salesReportReportAccess,
      },
    ],
  },
  {
    title: "Data Warehouse",
    url: "",
    show: "all",
    sub: [
      {
        title: "Add New Customer",
        url: "/solution/datawarehouse/addnewcustomer",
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
        title: "Customer Data",
        url: "/solution/datawarehouse/customerdata",
        show: [
          { dept: 1, acc: 1 },
          { dept: 2, acc: 1 },
          { dept: 3, acc: 1 },         
        ],
      },
      {
        title: "Customer History Data",
        url: "/solution/datawarehouse/customerhistorydata",
        show: [
          { dept: 1, acc: 1 },
          { dept: 2, acc: 1 },
          { dept: 3, acc: 1 },
          { dept: 6, acc: 1 },
          { dept: 1, acc: 2 },
          { dept: 3, acc: 2 },
          { dept: 6, acc: 2 },
        ],
      },           
      {
        title: "SMS Number",
        url: "/solution/datawarehouse/sms",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },
          { dept: 3, acc: 2 },
        ],
      },
      {
        title: "Employee List",
        url: "/solution/datawarehouse/employeelist",
        show: "all",
      },      
    ],
  },
    
  {
    title: "Web Information",
    url: "",
    show: "all",
    sub: [
      {
        title: "Hero Banner",
        url: "/solution/datawarehouse/herobanner",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },         
        ],
      },
      {
        title: "Highlights Banner",
        url: "/solution/datawarehouse/highlightEx",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },         
        ],
      },
      {
        title: "Event Calendar",
        url:"/solution/datawarehouse/calenderexpo",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },         
        ],
      },

      {
        title: "News",
        url:"/solution/datawarehouse/news",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },         
        ],
      },

      {
        title: "Job List",
        url:"/solution/datawarehouse/joinus",
        show: [
          { dept: 1, acc: 1 },
          { dept: 3, acc: 1 },  
          { dept: 7, acc: 1 },
          { dept: 7, acc: 2 },       
        ],
      },
         
    ],

  },

  {
    title: "Management",
    url: "",
    show: [
      { dept: 1, acc: 1 },
      { dept: 1, acc: 2 },
      { dept: 3, acc: 1 },
      { dept: 3, acc: 2 },
      { dept: 6, acc: 1 },
      { dept: 7, acc: 1 },
      { dept: 7, acc: 2 },
    ],
    sub: [
      { title: "Ads Budget", url: "/solution/management/adsbudget", show: adsBudgetAccess },
      { title: "Department", url: "/solution/management/department", show: departmentManagementAccess },
      {
        title: "New Employee",
        url: "/solution/management/newemployee",
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },
          { dept: 7, acc: 1 },
          { dept: 7, acc: 2 },
        ],
      },
      {
        title: "New Apply",
        url: "/solution/management/jobapplication", 
        show: [
          { dept: 1, acc: 1 },
          { dept: 6, acc: 1 },  
          { dept: 7, acc: 1 },
          { dept: 7, acc: 2 },
        ],
      },
      {
        title: "Create Exhibition",
        url: "/solution/datawarehouse/createexhibition",
        show: [
          { dept: 1, acc: 1 },
          { dept: 1, acc: 2 },
          { dept: 3, acc: 1 },
          { dept: 3, acc: 2 },
          { dept: 6, acc: 1 }, 
          { dept: 6, acc: 2 },
        ],
      },
      {
        title: "Create Booth",
        url: "/solution/datawarehouse/createbooth",
        show: [
          { dept: 1, acc: 1 },          
          { dept: 1, acc: 2 },
          { dept: 3, acc: 1 },          
          { dept: 3, acc: 2 },
          { dept: 6, acc: 1 },
          { dept: 6, acc: 2 },
          
        ],
      },
      {
        title: "Create Zone",
        url: "/solution/datawarehouse/createzone",
        show: [
          { dept: 1, acc: 1 },             
          { dept: 1, acc: 2 },
          { dept: 3, acc: 1 },  
          { dept: 3, acc: 2 },       
        ],
      }, 
    ],
  },
];

export default NavItems;
