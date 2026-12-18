import React, { createContext, useState, useEffect } from "react";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";


import ChequeDetails from "./chequeDetails";
import AddNewBook from "./addNewbook";
import ManageAccounts from "./manageAccounts";

export const dataContext = createContext();

function PrintCheque(props) {

  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_pch;
  const bearer = useHeader();

  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  // --- Demo Data ---
  const [banks, setbanks] = useState([]);

  const [bankData, setBankData] = useState({
    bankID: "",
    fullName: "",
    code: "",
  });

  const [selectedBank, setSelectedBank] = useState([]);


  const [accounts, setAccounts] = useState([]);
  const [accountData, setAccountData] = useState({
    accId: "",
    accNo: "",
    accName: "",
  });
  const [selectedAccount, setSelectedAccount] = useState([]);


  const getBank = async () => {
    try {
      const res = await Axios.get(url + "/banks");
      setbanks(res.data);
    } catch (error) {
      console.error("Error fetching banks:", error);
    }
  }

  const handleSelectBank = (e) => {
    const selectedCode = e.target.value;
    const foundBank = banks.find((item) => item.code === selectedCode);
    if (foundBank) {
      setBankData({
        bankID: foundBank.bankID,
        fullName: foundBank.fullName,
        code: foundBank.code,
      });
      setSelectedBank(foundBank);
    } else {
      setBankData({
        bankID: "",
        fullName: "",
        code: "",
      });
      setSelectedBank("");
    }
  };


  const getAccounts = async () => {
    try {
      const res = await Axios.get(url + "/accounts");
      setAccounts(res.data);
    } catch (error) {
      console.error("Error fetching accounts:", error);
    }
  };

  const handleSelectAccount = (e) => {
    const selectedAccId = e.target.value;
    const foundAccount = accounts.find((acc) => acc.accId == selectedAccId);
    if (foundAccount) {
      setAccountData({
        accId: foundAccount.accId,
        accNo: foundAccount.accNo,
        accName: foundAccount.accName,
      });
      setSelectedAccount(foundAccount);
    } else {
      setAccountData({
        accId: "",
        accNo: "",
        accName: "",
      });
      setSelectedAccount("");
    }
  };

  const [bookNo, setBookNo] = useState([]);
  const [selectedBookNo, setSelectedBookNo] = useState("");

  const getAccountsByBank = async () => {
    try {
      const res = await Axios.get(url + "/accounts/" + accountData.accId + "/books");
      setBookNo(res.data);
    } catch (error) {
      console.error("Error fetching accounts by bank:", error);
    }
  };

  const [chequeList, setChequeList] = useState([]);

  const getChequeList = async () => {
    try {
      const res = await Axios.get(url + "/accounts/" + accountData.accId + "/books/" + selectedBookNo + "/cheques");
      setChequeList(res.data);
    } catch (error) {
      console.error("Error fetching cheque list:", error);
    }
  };


  const [selectedIndex, setSelectedIndex] = useState(null);

  const handleSelectCheque = (index) => {
    setSelectedIndex(index);
  };

  useEffect(() => {
    getBank();
    getAccounts();
  }, []);


  // useEffect(() => {    
  //   console.log("1. ค่า bearer:", bearer); 
  // }, [bearer]);


  // useEffect(() => {
  //   console.log(bankData);
  //   console.log("Selected Bank:", selectedBank);
  // }, [bankData]);


  //useEffect(() => {
  // console.log(accountData);
  // console.log("Selected Account:", selectedAccount.accId);
  //}, [accountData]);

  useEffect(() => {
    if (accountData?.accId) {
      getAccountsByBank(accountData.accId);
    } else {
      setBookNo([]);
      setSelectedBookNo("");
    }
  }, [accountData]);

  // useEffect(() => {
  //console.log("Book No:", bookNo);   
  //}, [bookNo]);

  useEffect(() => {
    //console.log("accountId:", accountData.accId);
  }, [accountData.accId]);


  useEffect(() => {
   // console.log("Selected Book No:", selectedBookNo);
  }, [selectedBookNo]);

  useEffect(() => {
    if (accountData?.accId && selectedBookNo) {
      getChequeList();
    } else {
      setChequeList([]);
    }
  }, [accountData.accId, selectedBookNo]);

  useEffect(() => {
   // console.log("Cheque List:", chequeList);
  }, [chequeList]);

  return (

    <dataContext.Provider
      value={{
        bankDataC: [selectedBank, setSelectedBank],
        accountDataC: [selectedAccount, setSelectedAccount],
        selectedBookNoC: [selectedBookNo, setSelectedBookNo],
      }}
    >
      <section id="printCheque" className="p-4 bg-white min-h-screen text-sm text-gray-800">
        <div className="max-w-full mx-auto bg-white border border-gray-300 shadow-md p-4 rounded">


          <div className="flex flex-row items-center gap-4 border-b pb-4 mb-4">
            {/* ฝั่งซ้าย: โลโก้ และ ชื่อหน้า Print Check (สัดส่วน 1/3) */}
            <div className="basis-1/3">
              <div className="flex flex-row items-center">
                <div className="basis-1/2 flex justify-start">
                  <img
                    src="/android-chrome-192x192.png"
                    alt="World Fair Logo"
                    className="w-12 h-12 object-contain"
                  />
                </div>
                <div className="basis-1/2">
                  <div className="text-lg font-semibold text-red-700 border-l pl-4">
                    Print Check
                  </div>
                </div>
              </div>
            </div>

            {/* ฝั่งขวา: เลือกธนาคาร ชิดซ้าย (สัดส่วน 2/3) */}
            <div className="basis-2/3 flex items-center justify-start gap-2">
              <label className="font-medium">Bank : </label>
              <select
                value={bankData.code}
                onChange={handleSelectBank}
                className="border border-gray-300 rounded px-2 py-1 bg-white w-100 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              >
                <option value="">-- เลือกธนาคาร --</option>
                {banks.map((item, i) => (
                  <option key={item.bankID || i} value={item.code}>
                    {item.fullName}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* แถวบน: Account, Book No และ ปุ่มจัดการ (ปรับระยะห่าง mb-4 ให้พอดีสวยงาม) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">

            {/* ฝั่งซ้าย: Account และ Book No. (สัดส่วน 1/3) */}
            <div className="md:col-span-4">
              <div className="flex flex-row gap-2">
                {/* Account (สัดส่วน 2/3 ของฝั่งซ้าย) */}
                <div className="basis-2/3">
                  <label htmlFor="account-select" className="block mb-1 text-base font-medium text-gray-700">
                    Account
                  </label>
                  <select
                    id="account-select"
                    value={accountData.accId}
                    onChange={handleSelectAccount}
                    className="bg-white border border-gray-300 text-gray-800 text-sm rounded px-2 py-2 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm"
                  >
                    <option value="">-- เลือกบัญชี --</option>
                    {accounts.map((acc, i) => (
                      <option key={acc.accId || i} value={acc.accId}>
                        {acc.accNo} - {acc.accName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Book No. (สัดส่วน 1/3 ของฝั่งซ้าย) */}
                <div className="basis-1/3">
                  <label htmlFor="book-no" className="block mb-1 text-base font-medium text-gray-700">
                    Book No.
                  </label>

                  <select
                    id="book-no"
                    value={selectedBookNo}
                    onChange={(e) => setSelectedBookNo(e.target.value)}
                    disabled={bookNo.length === 0}
                    className="bg-white border border-gray-300 text-gray-800 text-sm rounded px-2 py-2 focus:ring-red-500 focus:border-red-500 block w-full shadow-sm"
                  >

                    <option value="">-- เลือกเล่มเช็ค --</option>
                    {bookNo.map((book, i) => (
                      <option key={book.bookNo || i} value={book.bookNo}>
                        {book.bookNo}
                      </option>
                    ))}

                  </select>

                </div>
              </div>
            </div>

            {/* ฝั่งขวา: ปุ่ม Add New Book และ Manage Accounts (สัดส่วน 2/3) */}
            <div className="md:col-span-8 flex items-center justify-between pb-0.5">
              <AddNewBook />
              <ManageAccounts />
            </div>

          </div>

          {/* Main Content: Split Left-Right (Cheque List & Form) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-3">

            {/* Left Table: Cheque List */}
            <div className="md:col-span-4 border border-gray-300 rounded flex flex-col h-[400px]">
              <div className="bg-gray-200 grid grid-cols-12 gap-2 p-2 font-semibold border-b border-gray-300 ">
                <span className="col-span-4">Cheque No.</span>
                <span className="col-span-8">Payee</span>
              </div>
              <div className="overflow-y-auto flex-1 bg-white">
                {chequeList.map((item, index) => (
                  <div
                    key={item.chequeId ?? index}
                    onClick={() => handleSelectCheque(index)}
                    className={`grid grid-cols-12 gap-2 items-center p-1.5 cursor-pointer text-xs border-b border-gray-100 ${selectedIndex === index
                        ? "bg-blue-600 text-white"
                        : "hover:bg-gray-50"
                      }`}
                  >
                    <span className="col-span-4 text-sm">{item.chequeNo}</span>
                    <span className="col-span-8 text-sm">{item.payee}</span>
                  </div>
                ))}
              </div>
            </div>


            {/* Right Form: Cheque Details */}
            <ChequeDetails />

          </div>

        </div>
      </section>

    </dataContext.Provider>
  );
}

export default PrintCheque;