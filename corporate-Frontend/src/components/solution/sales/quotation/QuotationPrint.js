import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ThaiBahtText from "thai-baht-text";
import logo from "../../../img/logo-wf.png";
import invoicePrintStyle from "../../finance/invoice/invoicePrintStyle";
import { money, formatInvoiceDate } from "../../finance/invoice/invoiceValues";
import { lineAmount, MAX_LINES, quotationTotals } from "./quotationValues";

const dateText = date => formatInvoiceDate(date, "th-TH");
const style = invoicePrintStyle + `
  body{--heading:#b3232c;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  section{page-break-after:auto} .quotation-watermark{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-24deg);font-size:26px;color:#b4b9c1;opacity:.4;pointer-events:none;white-space:nowrap;font-weight:bold;z-index:1}
  .sign div{width:35%}.sign .organizer{border-top:0}
  .payment{white-space:pre-wrap;overflow-wrap:anywhere}.notes{height:auto}
  .parties article,.project,td{overflow-wrap:anywhere}
  .summary .total{padding:8px 10px!important}
`;

export function quotationMarkup(doc) {
  const sum = quotationTotals(doc);
  const contact = doc.customer.contacts.find(c => String(c.id) === String(doc.contactId));
  return "<!doctype html>" + renderToStaticMarkup(
    <html lang="th"><head><meta charSet="utf-8" /><title>Quotation Preview</title><base href={window.location.origin + "/"} /><style dangerouslySetInnerHTML={{ __html: style }} /></head>
      <body><section>
        <div className="quotation-watermark">ตัวอย่างก่อนพิมพ์</div>
        <header>
          <div><img className="logo" src={new URL(logo, window.location.href).href} alt="World Fair" />
            <h3>บริษัท เวิลด์ แฟร์ จำกัด</h3><small>1,3,5,7 ซอยลาดพร้าว 128/1 ถนนลาดพร้าว<br />แขวงคลองจั่น เขตบางกะปิ กรุงเทพมหานคร 10240<br />เลขประจำตัวผู้เสียภาษี 0105527012401 • สำนักงานใหญ่<br />02-7311331</small>
          </div>
          <div className="right"><label>ตัวอย่าง / SAMPLE</label><h1>ใบเสนอราคา</h1><h2>QUOTATION</h2><p>เลขที่ — (ยังไม่ออกเอกสาร)</p><small>วันที่ {dateText(doc.date)}<br />ยืนราคาถึง {dateText(doc.validUntil)}</small></div>
        </header>
        <div className="parties">
          <article><label>ลูกค้า / CUSTOMER</label><h3>{doc.customer.name}</h3><small style={{ whiteSpace: "pre-line" }}>{doc.customer.address}{contact?.name && <><br />เรียน: {contact.name}</>}{(contact?.phone || doc.customer.phone) && <><br />โทร. {contact?.phone || doc.customer.phone}</>}</small></article>
          <div className="project"><label>Exhibition</label><h2>{doc.exhibition.name}</h2><div>{dateText(doc.exhibition.startDate)} – {dateText(doc.exhibition.endDate)}<span className="sep">|</span>{doc.exhibition.venue}</div></div>
        </div>
        <table><thead><tr>{["ลำดับ", "รายการ", "จำนวน", "ราคา/หน่วย", doc.priceIncludesVat ? "มูลค่ารวม VAT" : "มูลค่าก่อนภาษี"].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{doc.items.map((item, i) => <tr key={i}><td>{String(i + 1).padStart(2, "0")}</td><td>{item.description}{Number(item.discount) > 0 && <><br /><small>ส่วนลด {money(item.discount)} บาท</small></>}</td><td>{item.quantity} {item.unit}</td><td>{money(item.unitPrice)}</td><td>{money(lineAmount(item))}</td></tr>)}
          {Array.from({ length: MAX_LINES - doc.items.length }, (_, i) => <tr key={"empty-" + i} className="empty"><td /><td /><td /><td /><td /></tr>)}</tbody></table>
        <div className="summary"><div><label>จำนวนเงินตัวอักษร</label><p>{ThaiBahtText(sum.total)}</p><small>สกุลเงิน: บาท (THB)</small></div><div>
          {sum.discount > 0 && <><p>รวมก่อนส่วนลด <b>{money(sum.beforeDiscount)}</b></p><p>ส่วนลด <b>{money(sum.discount)}</b></p></>}
          <p>รวมมูลค่าก่อนภาษี <b>{money(sum.subtotal)}</b></p><p>ภาษีมูลค่าเพิ่ม {doc.vatRate}% <b>{money(sum.vat)}</b></p><p className="total">จำนวนเงินทั้งสิ้น <b>{money(sum.total)}</b></p>
        </div></div>
        <div className="payment"><label>เงื่อนไขการเสนอราคา / QUOTATION TERMS</label><p>• ใบเสนอราคานี้มีผลถึงวันที่ {dateText(doc.validUntil)}</p>{doc.terms.split("\n").filter(t => t.trim()).map((term, i) => <p key={i}>• {term.trim()}</p>)}</div>
        <div className="notes" />
        <div className="sign"><div><p>{doc.preparedBy}</p>ผู้เสนอราคา / Sales Representative</div><div className="organizer"><p>บริษัท เวิลด์ แฟร์ จำกัด</p>ผู้จัดงาน / Organizer</div></div>
        <footer>WORLD FAIR<span>ตัวอย่างเอกสาร • ยังไม่ออกใบเสนอราคา</span>1 / 1</footer>
      </section></body>
    </html>
  );
}
