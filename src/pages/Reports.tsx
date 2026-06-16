import { useMemo, useState, useEffect } from "react";
import dayjs from "dayjs";
import { useLanguage } from "../contexts/LanguageContext";
import { Purchase, Customer } from "../types";
import { getPurchases, getCustomers } from "../store/localStorage";
import { formatCurrency, formatDate } from "../utils/format";

export default function Reports() {
  const { t } = useLanguage();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<string>(
    dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  );
  const [endDate, setEndDate] = useState<string>(dayjs().format("YYYY-MM-DD"));

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [purchasesData, customersData] = await Promise.all([
          getPurchases(),
          getCustomers(),
        ]);
        setPurchases(purchasesData);
        setCustomers(customersData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [customer.id, customer])),
    [customers],
  );

  const filteredData = useMemo(() => {
    const start = dayjs(startDate).startOf("day");
    const end = dayjs(endDate).endOf("day");
    return purchases
      .filter((item) => {
        const d = dayjs(item.date);
        return d.isAfter(start) || d.isSame(start)
          ? d.isBefore(end) || d.isSame(end)
          : false;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [endDate, purchases, startDate]);

  const handleDownloadPdf = async () => {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text(t("reportsAnalytics"), 14, 22);

    doc.setFontSize(11);
    const startDateStr = startDate
      ? dayjs(startDate).format("DD/MM/YYYY")
      : "Semua";
    const endDateStr = endDate ? dayjs(endDate).format("DD/MM/YYYY") : "Semua";
    doc.text(`${t("period")}: ${startDateStr} - ${endDateStr}`, 14, 30);

    const tableColumn = [
      t("date"),
      t("poNumber"),
      t("customer"),
      t("description"),
      t("status"),
      t("totalPrice"),
    ];
    const tableRows: any[] = [];

    let totalKeseluruhan = 0;

    filteredData.forEach((purchase) => {
      const cust = customerMap.get(purchase.customerId);
      const customerName = cust ? cust.name : purchase.customerId;

      const purchaseData = [
        formatDate(purchase.date),
        purchase.poNumber,
        customerName,
        purchase.description.length > 20
          ? purchase.description.substring(0, 20) + "..."
          : purchase.description,
        purchase.status,
        formatCurrency(purchase.totalPrice),
      ];

      tableRows.push(purchaseData);
      totalKeseluruhan += purchase.totalPrice;
    });

    tableRows.push([
      {
        content: t("totalRevenue"),
        colSpan: 5,
        styles: { halign: "right", fontStyle: "bold" },
      },
      {
        content: `Rp ${totalKeseluruhan.toLocaleString("id-ID")}`,
        styles: { fontStyle: "bold" },
      },
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      theme: "grid",
      headStyles: { fillColor: [25, 118, 210] },
    });

    doc.save(
      `Laporan_Pembelian_${startDateStr.replace(/\//g, "-")}_sd_${endDateStr.replace(/\//g, "-")}.pdf`,
    );
  };

  const handleExportExcel = async () => {
    const { utils, writeFile } = await import("xlsx");
    const tableData: any[] = [];
    let totalKeseluruhan = 0;

    filteredData.forEach((purchase) => {
      const cust = customerMap.get(purchase.customerId);
      const customerName = cust ? cust.name : purchase.customerId;

      tableData.push({
        [t("date")]: dayjs(purchase.date).format("DD/MM/YYYY"),
        [t("poNumber")]: purchase.poNumber,
        [t("customer")]: customerName,
        [t("description")]: purchase.description,
        [t("status")]: purchase.status,
        [t("totalPrice")]: purchase.totalPrice,
      });
      totalKeseluruhan += purchase.totalPrice;
    });

    tableData.push({
      [t("date")]: "",
      [t("poNumber")]: "",
      [t("customer")]: "",
      [t("description")]: "",
      [t("status")]: t("totalRevenue"),
      [t("totalPrice")]: totalKeseluruhan,
    });

    const ws = utils.json_to_sheet(tableData);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Laporan");

    const startDateStr = startDate
      ? dayjs(startDate).format("DD-MM-YYYY")
      : "Semua";
    const endDateStr = endDate ? dayjs(endDate).format("DD-MM-YYYY") : "Semua";
    writeFile(wb, `Laporan_Pembelian_${startDateStr}_sd_${endDateStr}.xlsx`);
  };

  const renderStatus = (status: string) => {
    if (status === "Completed" || status === "Paid") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary font-caption text-caption">
          <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
          {status}
        </span>
      );
    }
    if (status === "Pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary/10 border border-tertiary/20 text-tertiary font-caption text-caption">
          <div className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></div>
          {t("statusPending")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error/10 border border-error/20 text-error font-caption text-caption">
        <span className="material-symbols-outlined text-[12px]">close</span>
        {t("statusCancelled")}
      </span>
    );
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">{t("reportsAnalytics")}</h2>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">{t("reportsDesc")}</p>
        </div>
      </div>

      <div className="bg-surface border border-white/5 rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col relative p-6 mb-6">
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row gap-6 items-end relative z-10">
          <div className="w-full md:w-1/3">
            <label className="block font-label-md text-label-md text-on-surface-variant mb-2 uppercase tracking-wider">{t("startDate")}</label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-surface-container border border-white/10 rounded-lg px-4 py-2 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="w-full md:w-1/3">
            <label className="block font-label-md text-label-md text-on-surface-variant mb-2 uppercase tracking-wider">{t("endDate")}</label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-surface-container border border-white/10 rounded-lg px-4 py-2 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="w-full md:w-1/3 flex gap-4">
            <button 
              onClick={handleExportExcel}
              disabled={filteredData.length === 0}
              className="flex-1 bg-surface-container border border-white/10 hover:border-white/20 text-on-surface px-6 py-2.5 rounded-lg font-label-md text-label-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Excel
            </button>
            <button 
              onClick={handleDownloadPdf}
              disabled={filteredData.length === 0}
              className="flex-1 bg-primary hover:bg-primary/90 text-on-primary px-6 py-2.5 rounded-lg font-label-md text-label-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(187,199,221,0.15)]"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              PDF
            </button>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-white/5 rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col relative">
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>
        
        <div className="overflow-x-auto custom-scrollbar relative z-10">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-lowest/30 border-b border-white/5">
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Date</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider whitespace-nowrap">PO Number</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Customer</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider whitespace-nowrap text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined animate-spin text-[32px]">sync</span>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-on-surface-variant">
                    {t("noDataPeriod")}
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface-variant">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-body-md text-body-md font-medium text-on-surface">
                        {row.poNumber}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center border border-white/5">
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">person</span>
                        </div>
                        <div className="font-body-md text-body-md text-on-surface">
                          {customerMap.get(row.customerId)?.name || row.customerId}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      {renderStatus(row.status)}
                    </td>
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface text-right">
                      {formatCurrency(row.totalPrice)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
