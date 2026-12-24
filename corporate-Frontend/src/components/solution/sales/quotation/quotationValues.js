import { roundMoney } from "../../finance/invoice/invoiceValues";

export const MAX_LINES = 6;
export const emptyLine = () => ({ description: "", quantity: "1", unit: "บูธ", unitPrice: "", discount: "0" });

export function lineAmount(line) {
  const gross = roundMoney(Number(line.quantity) * Number(line.unitPrice));
  return roundMoney(gross - Number(line.discount));
}
export function quotationTotals(doc) {
  const beforeDiscount = roundMoney(doc.items.reduce((sum, line) => sum + roundMoney(Number(line.quantity) * Number(line.unitPrice)), 0));
  const discount = roundMoney(doc.items.reduce((sum, line) => sum + Number(line.discount), 0));
  const lineTotal = roundMoney(doc.items.reduce((sum, line) => sum + lineAmount(line), 0));
  const vatRate = Number(doc.vatRate);
  const vat = doc.priceIncludesVat
    ? roundMoney(lineTotal * vatRate / (100 + vatRate))
    : roundMoney(lineTotal * vatRate / 100);
  const subtotal = doc.priceIncludesVat ? roundMoney(lineTotal - vat) : lineTotal;
  return { beforeDiscount, discount, lineTotal, subtotal, vat, total: doc.priceIncludesVat ? lineTotal : roundMoney(subtotal + vat) };
}

const decimal = (value, max) => /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(String(value)) && Number(value) <= max;
const nonblank = (value, max) => typeof value === "string" && !!value.trim() && value.length <= max;

export function validateQuotation(doc) {
  if (!doc.customer?.id || !doc.exhibition?.id) return "กรุณาเลือกลูกค้าและ Exhibition";
  if (!nonblank(doc.customer.name, 250) || !nonblank(doc.customer.address, 1000)) return "กรุณาตรวจสอบชื่อและที่อยู่ลูกค้า";
  if (!doc.date || !doc.validUntil || doc.validUntil < doc.date) return "วันยืนราคาต้องไม่ก่อนวันที่เสนอราคา";
  if (!doc.exhibition.name || !doc.exhibition.venue.trim() || !doc.exhibition.startDate || !doc.exhibition.endDate || doc.exhibition.endDate < doc.exhibition.startDate) return "กรุณาตรวจสอบสถานที่และวันที่จัดงาน";
  if (doc.contactId && !doc.customer.contacts.some(c => String(c.id) === String(doc.contactId))) return "ผู้ติดต่อไม่อยู่ในบริษัทที่เลือก";
  if (!nonblank(doc.preparedBy, 100)) return "กรุณาระบุผู้เสนอราคา";
  if (doc.items.length < 1 || doc.items.length > MAX_LINES || doc.items.some(line =>
    !nonblank(line.description, 250) || !nonblank(line.unit, 30) ||
    !decimal(line.quantity, 999999) || Number(line.quantity) <= 0 ||
    !decimal(line.unitPrice, 99999999) || !decimal(line.discount, 99999999) || lineAmount(line) < 0
  )) return "ตรวจสอบรายการ จำนวน ราคา และส่วนลด (ทศนิยมไม่เกิน 2 ตำแหน่ง ส่วนลดไม่เกินมูลค่ารายการ)";
  if (!decimal(doc.vatRate, 100)) return "กรุณาตรวจสอบอัตรา VAT";
  const sum = quotationTotals(doc);
  if (sum.subtotal <= 0 || sum.total > 99999999.99) return "ยอดรวมต้องมากกว่า 0 และไม่เกิน 99,999,999.99 บาท";
  if (doc.terms.length > 1000) return "เงื่อนไขต้องไม่เกิน 1,000 ตัวอักษร";
  return "";
}
export function dateInBangkok(now = new Date()) {
  return new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10);
}
export function addDays(date, days) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}
export function initialQuotation(user, activity, today = dateInBangkok()) {
  const handoff = activity?.activityId && activity.customerId && activity.exhibitionId ? activity : null;
  return {
    activityId: handoff?.activityId || null,
    customer: handoff ? { id: handoff.customerId, name: handoff.customerName, nickname: handoff.customerNickname || "", address: handoff.customerAddress || "", phone: handoff.customerPhone || "", contacts: handoff.contactId ? [{ id: handoff.contactId, name: handoff.contactName || "", phone: handoff.contactPhone || "" }] : [] } : null,
    exhibition: handoff ? { id: handoff.exhibitionId, name: handoff.exhibitionName, venue: "", startDate: "", endDate: "" } : null,
    contactId: handoff?.contactId || "",
    date: today, validUntil: addDays(today, 14),
    items: [{ ...emptyLine(), description: "ค่าบริการพื้นที่แสดงสินค้า (3 × 3 ม.)", quantity: String(handoff?.proposedBooths > 0 ? handoff.proposedBooths : 1) }],
    priceIncludesVat: true, vatRate: "7",
    terms: "การจัดสรรพื้นที่ขึ้นอยู่กับพื้นที่ว่างและการยืนยันจากผู้จัดงาน\nเงื่อนไขการชำระเงินให้เป็นไปตามที่ตกลงเมื่อยืนยันการจองพื้นที่",
    preparedBy: [user?.name, user?.surname].filter(Boolean).join(" "),
  };
}
