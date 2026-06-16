import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Item, Purchase, Customer, SupplierOrder, Supplier } from "../types";
import { formatDate } from "./format";

export const exportPdfInventory = (items: Item[]) => {
  const doc = new jsPDF();
  doc.text("Inventory Items Report", 14, 15);
  doc.setFontSize(10);
  doc.text(`Generated at: ${new Date().toLocaleString()}`, 14, 22);

  const tableData = items.map((item, index) => [
    index + 1,
    item.code,
    item.name,
    item.unit || "Pcs",
  ]);

  autoTable(doc, {
    startY: 28,
    head: [["No", "Kode Barang", "Nama Barang", "Satuan"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [27, 43, 76] },
  });

  doc.save("Inventory_Report.pdf");
};

export const exportPdfInvoice = async (
  purchase: Purchase,
  customer: Customer | undefined,
  itemsList: Item[],
  action: 'save' | 'print' = 'save'
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const primaryColor: [number, number, number] = [27, 43, 76]; // Dark Blue

  // Header Left (Logo & Company Info)
  try {
    const imgData = await fetch('/logo.png')
      .then(res => res.blob())
      .then(blob => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      }));
    doc.addImage(imgData, 'PNG', 14, 10, 35, 25); // Enlarged to match reference
  } catch (e) {
    console.error("Failed to load logo", e);
  }
  
  // Adjust text positions down slightly to make room for logo
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.text("PT TRIMURTI PERSADA ARTHA MAHESWARA", 14, 40);
  doc.setFont("helvetica", "normal");
  doc.text("Depok, Jawa Barat 16451", 14, 45);

  // Header Right (INVOICE title)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(28);
  doc.setTextColor(...primaryColor);
  doc.text("INVOICE", pageWidth - 14, 30, { align: "right" });

  // Reset text color
  doc.setTextColor(0, 0, 0);

  // Section: Kepada (Bill To)
  doc.setFillColor(...primaryColor);
  doc.rect(14, 52, 90, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("Kepada", 16, 56.5);

  doc.setTextColor(0, 0, 0);
  doc.text(customer?.name || purchase.customerId, 14, 63);
  doc.setFont("helvetica", "normal");
  if (customer?.address) {
    const splitAddress = doc.splitTextToSize(customer.address, 90);
    doc.text(splitAddress, 14, 68);
  }

  // Section: Inv No & Tanggal
  doc.setFillColor(...primaryColor);
  doc.rect(115, 52, 40, 6, "F"); // Inv No block
  doc.rect(156, 52, 40, 6, "F"); // Tanggal block
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Inv. No", 117, 56.5);
  doc.text("Tanggal", 158, 56.5);

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "normal");
  doc.text(purchase.poNumber, 117, 63);
  doc.text(formatDate(purchase.date), 158, 63);

  // Section: Cara Pembayaran
  doc.setFillColor(...primaryColor);
  doc.rect(156, 70, 40, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Cara Pembayaran", 158, 74.5);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.text(purchase.paymentMethod || "TOP 14", 158, 81);

  // Table Data Preparation
  const itemMap = new Map(itemsList.map((i) => [i.id, i]));
  
  let totalSub = 0;
  let totalDisc = 0;

  const tableData = (purchase.items || []).map((pi) => {
    const item = itemMap.get(pi.itemId);
    const subtotal = pi.quantity * pi.price;
    const discAmount = subtotal * ((pi.discount || 0) / 100);
    const amount = subtotal - discAmount;
    
    totalSub += subtotal;
    totalDisc += discAmount;

    return [
      item?.name || pi.itemId,
      pi.quantity.toString(),
      pi.price.toLocaleString("id-ID"),
      `${pi.discount || 0}%`,
      amount.toLocaleString("id-ID"),
    ];
  });

  // Pad table with empty rows to match reference style (at least 15 rows)
  const minRows = 15;
  const paddingRowsCount = Math.max(0, minRows - tableData.length);
  for (let i = 0; i < paddingRowsCount; i++) {
    tableData.push(["", "", "", "", "-"]); // Add empty rows with a dash in amount
  }

  // Draw Table
  autoTable(doc, {
    startY: 95,
    head: [["DESCRIPTION", "QTY", "UNIT PRICE (incld PPN)", "Disc", "AMOUNT"]],
    body: tableData,
    theme: "grid", // To show all borders like the reference
    headStyles: { 
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center"
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 15 },
      2: { halign: "right", cellWidth: 40 },
      3: { halign: "right", cellWidth: 20 },
      4: { halign: "right", cellWidth: 35 },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 95;
  
  // Footer - Calculations
  const calculatedTotal = totalSub - totalDisc;

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  
  // Footer Left
  doc.setFont("helvetica", "italic");
  doc.text("Thank you for your business!", 30, finalY + 5);

  // Footer Right (Jumlah, Total Disc, TOTAL)
  doc.setFont("helvetica", "normal");
  doc.text("Jumlah", 115, finalY + 5);
  doc.text("Total Disc", 115, finalY + 10);
  
  doc.text(totalSub.toLocaleString("id-ID"), pageWidth - 14, finalY + 5, { align: "right" });
  doc.text(totalDisc.toLocaleString("id-ID"), pageWidth - 14, finalY + 10, { align: "right" });

  // TOTAL Block
  doc.setFillColor(...primaryColor);
  doc.rect(115, finalY + 13, 81, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL", 117, finalY + 18.5);
  doc.text(calculatedTotal.toLocaleString("id-ID"), pageWidth - 16, finalY + 18.5, { align: "right" });

  // Bank Info (Bottom Left)
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Pembayaran ke Rekening  :", 14, finalY + 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("076 088 3883", 45, finalY + 35);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("BCA a/n : PT Trimurti Persada Artha Maheswara", 14, finalY + 42);

  if (action === 'print') {
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  } else {
    doc.save(`Invoice_${purchase.poNumber}.pdf`);
  }
};

export const exportPdfPurchaseOrder = async (
  order: SupplierOrder,
  supplier: Supplier | undefined,
  itemsList: Item[],
  action: 'save' | 'print' = 'save'
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const primaryColor: [number, number, number] = [27, 43, 76]; // Dark Blue

  // Header Left (Logo & Company Info)
  try {
    const imgData = await fetch('/logo.png')
      .then(res => res.blob())
      .then(blob => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      }));
    doc.addImage(imgData, 'PNG', 14, 10, 35, 25);
  } catch (e) {
    console.error("Failed to load logo", e);
  }
  
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.text("PT TRIMURTI PERSADA ARTHA MAHESWARA", 14, 40);
  doc.setFont("helvetica", "normal");
  doc.text("Depok, Jawa Barat 16451", 14, 45);

  // Header Right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(28);
  doc.setTextColor(...primaryColor);
  doc.text("PURCHASE ORDER", pageWidth - 14, 30, { align: "right" });

  doc.setTextColor(0, 0, 0);

  // Kepada:
  doc.setFontSize(9);
  doc.text("Kepada :", 14, 55);
  doc.setFont("helvetica", "bold");
  doc.text(supplier?.name || order.supplierId, 14, 60);
  doc.setFont("helvetica", "normal");
  if (supplier?.address) {
    const splitAddress = doc.splitTextToSize(supplier.address, 90);
    doc.text(splitAddress, 14, 65);
  }

  // Kirim Ke (Left block)
  doc.setFillColor(...primaryColor);
  doc.rect(14, 75, 90, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Kirim Ke", 16, 79.5);

  doc.setTextColor(0, 0, 0);
  doc.text("PT TRIMURTI PERSADA ARTHA MAHESWARA", 14, 86);
  doc.setFont("helvetica", "normal");
  doc.text("Jalan Kranji (Depan PT Exatama Abadi)", 14, 91);
  doc.text("Mekarsari", 14, 96);
  doc.text("Depok, Jawa Barat 16452", 14, 101);
  doc.text("Indonesia", 14, 106);

  // Detail PO (Right block)
  // Row 1 Header
  doc.setFillColor(...primaryColor);
  doc.rect(115, 75, 40, 6, "F"); // PO No
  doc.rect(156, 75, 40, 6, "F"); // Tanggal
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("PO No.", 117, 79.5);
  doc.text("Tanggal", 158, 79.5);

  // Row 1 Values
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "normal");
  doc.text(order.poNumber, 117, 86);
  doc.text(formatDate(order.date), 158, 86);

  // Row 2 Header
  doc.setFillColor(...primaryColor);
  doc.rect(115, 90, 40, 6, "F"); // ID Supplier
  doc.rect(156, 90, 40, 6, "F"); // Cara Pembayaran
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("ID Supplier", 117, 94.5);
  doc.text("Cara Pembayaran", 158, 94.5);

  // Row 2 Values
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "normal");
  doc.text(supplier?.id || "-", 117, 101);
  doc.text(order.paymentMethod || "Transfer", 158, 101);

  // Table Data
  const itemMap = new Map(itemsList.map((i) => [i.id, i]));
  
  let totalQty = 0;
  
  const tableData = (order.items || []).map((pi) => {
    const item = itemMap.get(pi.itemId);
    totalQty += pi.quantity;
    return [
      item?.name || pi.itemId,
      pi.quantity.toString(),
      pi.unit || item?.unit || "Pcs",
    ];
  });

  const minRows = 12;
  const paddingRowsCount = Math.max(0, minRows - tableData.length);
  for (let i = 0; i < paddingRowsCount; i++) {
    tableData.push(["", "", ""]);
  }

  // Draw Table
  autoTable(doc, {
    startY: 115,
    head: [["Produk", "QTY", "Satuan"]],
    body: tableData,
    theme: "grid",
    headStyles: { 
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center"
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 30 },
      2: { halign: "center", cellWidth: 30 },
    },
  });

  // Footer: Subtotal
  const finalY = (doc as any).lastAutoTable.finalY || 115;
  autoTable(doc, {
    startY: finalY,
    body: [["Subtotal", totalQty.toString(), "Pcs"]],
    theme: "grid",
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      fontStyle: "bold"
    },
    columnStyles: {
      0: { halign: "center" },
      1: { halign: "center", cellWidth: 30 },
      2: { halign: "center", cellWidth: 30 },
    },
  });

  if (action === 'print') {
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  } else {
    doc.save(`PO_${order.poNumber}.pdf`);
  }
};
