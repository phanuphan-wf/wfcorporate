import React from "react";
import { Document, Page, Text, View, StyleSheet, Font, pdf } from "@react-pdf/renderer";
import { money, quantity, reportDate, summaryFilename } from "./summaryValues";

const styles = StyleSheet.create({
  page: { fontFamily: "CollectionSarabun", fontSize: 9, paddingTop: 42, paddingBottom: 32, paddingHorizontal: 26, color: "#202020" },
  header: { position: "absolute", top: 16, left: 26, right: 26, textAlign: "center", fontWeight: "bold", fontSize: 15 },
  footer: { position: "absolute", bottom: 12, left: 26, right: 26, fontSize: 8, textAlign: "right" },
  customer: { marginBottom: 14 },
  meta: { marginBottom: 4 },
  name: { fontSize: 10, fontWeight: "bold" },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#c9c9c9", alignItems: "stretch" },
  heading: { backgroundColor: "#e5e7eb", fontWeight: "bold" },
  total: { fontWeight: "bold", backgroundColor: "#f3f4f6" },
  cell: { paddingVertical: 3, paddingHorizontal: 3, borderRightWidth: 0.5, borderColor: "#d1d5db" },
  right: { textAlign: "right" },
  center: { textAlign: "center" },
  empty: { fontSize: 9, padding: 4 },
});

const columns = [
  ["หน้า", 5, "center"], ["ประเภท", 10], ["ธนาคาร", 17],
  ["หมายเลข", 12], ["ลงวันที่", 10, "center"], ["จำนวนเงิน", 11, "right"],
  ["TAX", 10, "right"], ["ยอดรวม", 12, "right"], ["ยอดคงค้าง", 13, "right"],
];

let registeredFontBase;
export function registerSummaryFonts(base) {
  if (registeredFontBase === base) return;
  Font.register({ family: "CollectionSarabun", fonts: [
    { src: base + "Sarabun-Regular.ttf" },
    { src: base + "Sarabun-Bold.ttf", fontWeight: "bold" },
  ] });
  registeredFontBase = base;
}

// Font shaping of Thai SARA AM can otherwise omit the last glyph in react-pdf.
const safeText = value => {
  const text = String(value ?? "");
  return /[\u0E00-\u0E7F]/.test(text) ? text + "\u200b" : text;
};

function TableRow({ values, heading, total }) {
  return <View wrap={false} style={[styles.row, heading ? styles.heading : {}, total ? styles.total : {}]}>
    {columns.map(([label, width, align], i) => (
      <Text key={label} style={[styles.cell, { width: `${width}%` }, align ? styles[align] : {}]}>
        {safeText(values[i])}
      </Text>
    ))}
  </View>;
}

// Repeat the customer and column headings for long payment lists while keeping
// the rows and the final subtotal together within each reasonably sized group.
export function SummaryPdfDocument({ exhibitionID, customers }) {
  return <Document title={summaryFilename(exhibitionID)}>
    <Page size="A4" orientation="landscape" style={styles.page} wrap>
      <Text fixed style={styles.header}>Exhibition Report: {exhibitionID.toUpperCase()}</Text>
      <Text fixed style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      {!customers.length && <Text>No information found.</Text>}
      {customers.map(customer => {
        const payments = customer.payments || [];
        const chunks = [];
        for (let i = 0; i < payments.length; i += 12) chunks.push(payments.slice(i, i + 12));
        if (!chunks.length) chunks.push([]);
        return chunks.map((rows, index) => (
          <View key={`${customer.id}-${index}`} style={styles.customer} wrap={false}>
            <View style={styles.meta}>
              <Text style={styles.name}>{safeText(`ลูกค้า: ${customer.name}${index ? " (ต่อ)" : ""}`)}</Text>
              {index === 0 && <>
                <Text>{safeText(`ที่อยู่: ${customer.address || "-"}`)}</Text>
                <Text>{safeText(`โทร: ${customer.tel || "-"}`)}</Text>
                <Text>{safeText(`ผู้ลงนาม: ${customer.signer || "-"}`)}</Text>
                <Text>{safeText(`ฝ่ายขาย: ${customer.sales || "-"}`)}</Text>
                <Text>{safeText(`บูธ: ${customer.booth || "-"} | จำนวนบูธ: ${quantity(customer.qty)} | ยอดขาย: ${money(customer.volume)}`)}</Text>
              </>}
            </View>
            <TableRow heading values={columns.map(([label]) => label)} />
            {!rows.length && <Text style={styles.empty}>{safeText("ไม่มีรายการรับชำระเงิน")}</Text>}
            {rows.map(payment => <TableRow key={payment.id} values={[
              payment.page || "-", payment.type || "-", payment.bank || "-", payment.reference || "-",
              reportDate(payment.date), money(payment.amount), money(payment.tax), money(payment.total), "",
            ]} />)}
            {index === chunks.length - 1 && <TableRow total values={[
              "", "", "", "", "รวม", money(customer.amount), money(customer.tax),
              money(customer.total), money(customer.balance),
            ]} />}
          </View>
        ));
      })}
    </Page>
  </Document>;
}

export async function generateSummaryPdf(exhibitionID, customers) {
  registerSummaryFonts(new URL("/fonts/", window.location.origin).href);
  return pdf(<SummaryPdfDocument exhibitionID={exhibitionID} customers={customers} />).toBlob();
}

// Open synchronously from the click to avoid the popup blocker, then render the
// PDF in memory. Only the explicit Save PDF action downloads it.
export async function openSummaryPreview(previewWindow, exhibitionID, customers) {
  const doc = previewWindow.document;
  doc.title = summaryFilename(exhibitionID);
  doc.body.textContent = "";
  doc.body.style.cssText = "margin:0;font:14px system-ui,sans-serif;background:#f3f4f6;display:flex;flex-direction:column;height:100vh";
  const toolbar = doc.createElement("div");
  toolbar.style.cssText = "display:flex;align-items:center;gap:10px;padding:12px 16px;background:white;border-bottom:1px solid #ddd";
  const title = doc.createElement("strong");
  title.textContent = `Exhibition Report: ${exhibitionID}`;
  title.style.marginRight = "auto";
  const status = doc.createElement("span");
  status.textContent = "Generating PDF…";
  status.setAttribute("role", "status");
  toolbar.append(title, status);
  doc.body.append(toolbar);

  try {
    const blob = await generateSummaryPdf(exhibitionID, customers);
    if (previewWindow.closed) return;
    const url = previewWindow.URL.createObjectURL(blob);
    const frame = doc.createElement("iframe");
    frame.title = "Summary report PDF";
    frame.style.cssText = "width:100%;flex:1;min-height:0;border:0";
    const save = doc.createElement("a");
    save.textContent = "Save PDF";
    save.href = url;
    save.download = summaryFilename(exhibitionID);
    const print = doc.createElement("button");
    print.textContent = "Print Report";
    print.disabled = true;
    const buttonStyle = "background:#b91c1c;color:white;border:0;border-radius:4px;padding:8px 12px;font:inherit;text-decoration:none;cursor:pointer";
    save.style.cssText = buttonStyle;
    print.style.cssText = buttonStyle;
    print.onclick = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        status.textContent = "Please use the PDF viewer’s print control.";
      }
    };
    frame.onload = () => { print.disabled = false; };
    frame.src = url;
    toolbar.append(save, print);
    doc.body.append(frame);
    status.textContent = "";
    previewWindow.addEventListener("pagehide", () => previewWindow.URL.revokeObjectURL(url), { once: true });
  } catch (error) {
    if (!previewWindow.closed) status.textContent = "Unable to generate PDF. Close this tab and try again.";
    throw error;
  }
}
