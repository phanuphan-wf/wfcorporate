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
 
  const [banks, setbanks] = useState([
    {
      bankID: 1,
      fullName: "กสิกรไทย",
      code: "KBank"
    },
    {
       bankID: 5,
       fullName: "กรุงศรีอยุธยา",
       code: "BAY"
    }
  ]);  

  const [selectedBankID, setSelectedBankID] = useState("");

  const [accounts, setAccounts] = useState([]);
  const [accountData, setAccountData] = useState({
    accId: "",
    accNo: "",
    accName: "",
  });
  const [selectedAccount, setSelectedAccount] = useState([]);


  const handleSelectBank = (e) => {
    const value = e.target.value;
    setSelectedBankID(value);
  };


  const getAccounts = async () => {
    try {
      const res = await Axios.get(url + "/accounts?bankId=" + selectedBankID);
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
  const [latestBook, setLatestBook] = useState(0);

  const [refresh, setRefresh] = useState(0);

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

  
  const [checkNumber, setCheckNumber] = useState("");
  const [chequeSelected, setChequeSelected] = useState("");
  const [selectedIndex, setSelectedIndex] = useState("");

  const handleSelectCheque = (chequeNo, index, item) => {
    setSelectedIndex(index);
    setCheckNumber(chequeNo);
    setChequeSelected(item);
  };



  const refreshBookNo = async () =>{
    setRefresh((props) => props + 1);
    await getAccountsByBank(); 
  };

  useEffect(() => {  
    if (selectedBankID) {
      getAccounts();
    }else {
      setSelectedBankID("");
      setAccounts([]);
      setBookNo([]);
    }
  }, [selectedBankID]);

  useEffect(() => {
    if (accountData?.accId) {
      getAccountsByBank(accountData.accId);
    } else {
      setBookNo([]);
      setSelectedBookNo("");
    }
  }, [accountData]);
  

  useEffect(() => {
    if (accountData?.accId && selectedBookNo) {
      getChequeList();
    } else {
      setChequeList([]);
    }
  }, [accountData.accId, selectedBookNo]);

  useEffect(() => {
      if (Array.isArray(bookNo)) {
        setLatestBook(bookNo.length);
      } else {
        setLatestBook(0);
      }
    }, [bookNo]);

    
  // useEffect(() => {    
  //   console.log("1. ค่า bearer:", bearer); 
  // }, [bearer]);


  useEffect(() => {
    console.log("selected state updated:", {
      selectedIndex,
      checkNumber,
      chequeSelected,
    });
  }, [selectedIndex, checkNumber, chequeSelected]);

  

  return (

    <dataContext.Provider
      value={{
        bankDataC: [selectedBankID, setSelectedBankID],
        accountDataC: [selectedAccount, setSelectedAccount],
        selectedBookNoC: [selectedBookNo, setSelectedBookNo], 
        latestBookC:[latestBook, setLatestBook], 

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
                value={selectedBankID}
                onChange={handleSelectBank}
                className="border border-gray-300 rounded px-2 py-1 bg-white w-100 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              >
                <option value="">-- เลือกธนาคาร --</option>
                {banks.map((item, i) => (
                  <option key={item.bankID} value={item.bankID}>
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
                    disabled={!selectedBankID}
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
              <AddNewBook
                  key={refresh}
                  onSuccess={refreshBookNo}
              />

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
                  key={item.chequeId ?? `${item.chequeNo}-${index}`}
                  onClick={() => handleSelectCheque(item.chequeNo, index, item)}
                  className={`grid grid-cols-12 gap-2 items-center p-1.5 cursor-pointer text-xs border-b border-gray-100 ${
                    selectedIndex === index
                      ? "bg-red-400 text-white"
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