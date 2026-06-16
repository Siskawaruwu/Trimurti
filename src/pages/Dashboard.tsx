import { useEffect, useState } from "react";
import { Purchase, Customer, Item, SupplierOrder } from "../types";
import { getPurchases, getCustomers, getItems, getSupplierOrders } from "../store/localStorage";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import dayjs from "dayjs";

export default function Dashboard() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [supplierOrders, setSupplierOrders] = useState<SupplierOrder[]>([]);

  useEffect(() => {
    const load = async () => {
      const [purchasesData, customersData, itemsData, ordersData] = await Promise.all([
        getPurchases(),
        getCustomers(),
        getItems(),
        getSupplierOrders(),
      ]);
      setPurchases(purchasesData);
      setCustomers(customersData);
      setItems(itemsData);
      setSupplierOrders(ordersData);
    };
    load();
  }, []);

  // Filter out cancelled purchases for most metrics
  const activePurchases = purchases.filter(p => p.status !== "Cancelled");

  // Penjualan Widget
  const totalSales = activePurchases.reduce((acc, p) => acc + p.totalPrice, 0);
  const totalOutstanding = activePurchases.filter(p => p.status === "Pending").reduce((acc, p) => acc + p.totalPrice, 0);
  const paidInvoices = activePurchases.filter(p => p.status === "Paid").reduce((acc, p) => acc + p.totalPrice, 0);
  const unpaidInvoices = totalOutstanding; 
  // Simulate not overdue vs overdue from unpaid based on date (older than 7 days is overdue)
  const overdueThreshold = dayjs().subtract(7, 'day');
  const overdueInvoices = activePurchases.filter(p => p.status === "Pending" && dayjs(p.date).isBefore(overdueThreshold)).reduce((acc, p) => acc + p.totalPrice, 0);
  const notOverdueInvoices = unpaidInvoices - overdueInvoices;

  const paidPct = totalSales ? (paidInvoices / totalSales) * 100 : 0;
  const unpaidPct = totalSales ? (unpaidInvoices / totalSales) * 100 : 0;
  const notOverduePct = totalSales ? (notOverdueInvoices / totalSales) * 100 : 0;
  const overduePct = totalSales ? (overdueInvoices / totalSales) * 100 : 0;

  // Top Items
  const itemSales = new Map<string, number>();
  activePurchases.forEach(p => {
    p.items?.forEach(i => {
      const current = itemSales.get(i.itemId) || 0;
      itemSales.set(i.itemId, current + (i.price * i.quantity));
    });
  });
  const topItems = Array.from(itemSales.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([itemId, total]) => {
      const item = items.find(i => i.id === itemId);
      return { name: item?.name || itemId, total };
    });

  // Top Customers
  const customerSales = new Map<string, number>();
  activePurchases.forEach(p => {
    const current = customerSales.get(p.customerId) || 0;
    customerSales.set(p.customerId, current + p.totalPrice);
  });
  const topCustomers = Array.from(customerSales.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([customerId, total]) => {
      const customer = customers.find(c => c.id === customerId);
      return { name: customer?.name || customerId, total };
    });

  // Pesanan Penjualan
  const waitingOnProcess = activePurchases.filter(p => p.status === "Pending").length;
  const today = dayjs().startOf('day');
  let hariIniCount = 0;
  let pastDueCount = 0;
  activePurchases.filter(p => p.status === "Pending").forEach(p => {
    const d = dayjs(p.date).startOf('day');
    if (d.isSame(today)) {
      hariIniCount++;
    } else if (d.isBefore(today)) {
      pastDueCount++;
    }
  });
  const totalPendingCount = hariIniCount + pastDueCount || 1; // avoid divide by 0
  const hariIniPct = (hariIniCount / totalPendingCount) * 100;
  const pastDuePct = (pastDueCount / totalPendingCount) * 100;

  // Trend Penjualan (last 7 days)
  const last7Days = Array.from({length: 7}, (_, i) => dayjs().subtract(6 - i, 'day'));
  const chartData = last7Days.map(d => {
    const dayStart = d.startOf('day');
    const dayEnd = d.endOf('day');
    const vol = activePurchases.filter(p => {
      const pd = dayjs(p.date);
      return pd.isAfter(dayStart) && pd.isBefore(dayEnd);
    }).reduce((acc, p) => acc + p.totalPrice, 0);
    
    let label = d.format('ddd');
    if (d.isSame(today)) label = 'Today';
    if (d.isSame(today.subtract(1, 'day'))) label = 'Yesterday';
    return { name: label, volume: vol };
  });

  // Recent Activities
  const recentActivities = [...purchases].sort((a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf()).slice(0, 2);

  // Formatting helpers
  const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;
  
  // Custom colors for bars
  const colors = ["#00e5ff", "#ffca28", "#29b6f6"];
  const medalColors = ["#ffb300", "#9e9e9e", "#8d6e63"];

  return (
    <div className="flex flex-col gap-6">
      {/* Topbar */}
      <div className="flex justify-between items-center">
        <button className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 px-4 py-2 rounded-lg flex items-center gap-2 font-label-md transition-colors">
          <span className="material-symbols-outlined text-[18px]">add</span> Widget
        </button>
        <div className="flex items-center gap-2">
          <select className="bg-surface-container-highest border border-white/10 text-on-surface rounded-lg px-4 py-2.5 font-body-md focus:outline-none focus:border-primary/50 transition-colors appearance-none pr-10 relative">
            <option>Dashboard Utama</option>
          </select>
          <span className="material-symbols-outlined absolute right-[68px] text-on-surface-variant pointer-events-none">expand_more</span>
          <button className="w-10 h-10 flex items-center justify-center bg-surface-container-highest border border-white/10 rounded-lg text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined">more_vert</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ROW 1 */}
        {/* Widget 1: Aktifitas Terakhir */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-[300px]">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Aktifitas Terakhir Anda</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="p-4 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-4">
            <div className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="font-caption text-caption text-on-surface-variant mb-1">Latest</div>
              </div>
              <div className="w-px bg-white/10 relative mt-2">
                <div className="absolute top-0 -left-[4px] w-[9px] h-[9px] rounded-full border-2 border-primary bg-surface-container-highest"></div>
                {recentActivities.length > 1 && <div className="absolute top-10 -left-[4px] w-[9px] h-[9px] rounded-full border-2 border-primary bg-surface-container-highest"></div>}
              </div>
              <div className="flex flex-col gap-5 pt-1">
                {recentActivities.length > 0 ? recentActivities.map((act, i) => (
                  <div key={i}>
                    <div className="font-label-md text-label-md text-on-surface font-medium flex items-center gap-2">
                      {dayjs(act.date).format("HH:mm")}
                    </div>
                    <div className="font-body-md text-body-md text-on-surface-variant mt-1">
                      {act.status === 'Paid' ? 'Payment received' : 'Invoice created'} {act.poNumber || 'INV-XXX'}
                    </div>
                  </div>
                )) : (
                  <div className="text-on-surface-variant text-sm mt-1">No recent activity</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Widget 2: Kegiatan Mendatang */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-[300px]">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Kegiatan Mendatang</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="p-4 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-4">
            <div className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="font-caption text-caption text-on-surface-variant mb-1">Upcoming</div>
              </div>
              <div className="w-px bg-white/10 relative mt-2">
                <div className="absolute top-0 -left-[4px] w-[9px] h-[9px] rounded-full border-2 border-tertiary bg-tertiary"></div>
                <div className="absolute top-12 -left-[4px] w-[9px] h-[9px] rounded-full border-2 border-tertiary bg-tertiary"></div>
              </div>
              <div className="flex flex-col gap-4 pt-0">
                {supplierOrders.filter(so => so.status === "Pending").slice(0, 3).map((so, i) => (
                  <div key={i}>
                    <div className="font-label-md text-label-md text-on-surface font-medium">{so.poNumber || `PO-${so.id.slice(-4)}`}</div>
                    <div className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Jadwal Pengiriman Barang</div>
                  </div>
                ))}
                {supplierOrders.filter(so => so.status === "Pending").length === 0 && (
                   <div className="text-on-surface-variant text-sm mt-1">No upcoming events</div>
                )}
              </div>
            </div>
          </div>
          <div className="p-2 border-t border-white/5 flex justify-end font-caption text-caption text-on-surface-variant bg-white/[0.01]">
            <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">schedule</span> Updated at {dayjs().format('HH:mm')}</span>
          </div>
        </div>

        {/* Widget 3: Tren Penjualan */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-[300px]">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Tren Penjualan</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="flex justify-end px-4 pt-2 font-caption text-caption text-on-surface-variant">
            (last 7 days)
          </div>
          <div className="flex-1 w-full pb-4 pr-4 -ml-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tick={{ fill: '#8f9097', fontSize: 10 }} tickMargin={10} angle={-30} textAnchor="end" />
                <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fill: '#8f9097', fontSize: 10 }} tickFormatter={(val) => val === 0 ? '0' : val >= 1000000 ? `${(val/1000000).toFixed(0)}m` : val} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111319', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#bbc7dd' }}
                  formatter={(value: number) => formatRp(value)}
                />
                <Line type="monotone" dataKey="volume" stroke="#72b8ff" strokeWidth={2} dot={{ fill: '#111319', stroke: '#72b8ff', strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ROW 2 */}
        {/* Widget 4: Penjualan */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden lg:col-span-2 p-5 gap-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Penjualan</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          
          <div className="flex justify-between items-center text-primary font-caption text-caption uppercase font-medium">
            <div className="flex items-center gap-1 cursor-pointer hover:text-primary-fixed">
              <span className="material-symbols-outlined text-[14px]">chevron_left</span>
              All Time
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            </div>
            <span className="text-on-surface-variant normal-case">Today</span>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mt-2">
            <div className="flex-1">
              <div className="font-label-md text-label-md text-on-surface-variant uppercase mb-1">Sales</div>
              <div className="font-headline-lg text-headline-lg text-on-surface flex items-baseline gap-1">
                {formatRp(totalSales)}
              </div>
            </div>
            <div className="flex-1">
              <div className="font-label-md text-label-md text-on-surface-variant uppercase mb-1">Outstanding</div>
              <div className="font-headline-lg text-headline-lg text-on-surface flex items-baseline gap-1">
                {formatRp(totalOutstanding)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="flex flex-col gap-1">
              <div className="font-caption text-caption text-on-surface-variant">Paid Invoices</div>
              <div className="font-label-md text-label-md text-[#78d380]">{formatRp(paidInvoices)}</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="font-caption text-caption text-on-surface-variant">Unpaid Invoices</div>
              <div className="font-label-md text-label-md text-[#ffca28]">{formatRp(unpaidInvoices)}</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="font-caption text-caption text-on-surface-variant">Not overdue yet</div>
              <div className="font-label-md text-label-md text-[#ff9800]">{formatRp(notOverdueInvoices)}</div>
            </div>
            <div className="flex flex-col gap-1 md:items-end">
              <div className="font-caption text-caption text-on-surface-variant">Overdue</div>
              <div className="font-label-md text-label-md text-[#f44336]">{formatRp(overdueInvoices)}</div>
            </div>
          </div>

          <div className="w-full h-8 rounded overflow-hidden flex mt-2 bg-surface-container-highest">
            <div className="bg-[#78d380]" style={{ width: `${paidPct}%` }}></div>
            <div className="bg-[#ffca28]" style={{ width: `${unpaidPct * 0.4}%` }}></div>
            <div className="bg-[#ff9800]" style={{ width: `${notOverduePct * 0.6}%` }}></div>
            <div className="bg-[#f44336]" style={{ width: `${overduePct}%` }}></div>
          </div>
        </div>

        {/* Widget 5: Penjualan Barang */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Penjualan Barang</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="p-4 flex-1 flex flex-col gap-4">
            <div className="flex justify-end items-center text-primary font-caption text-caption uppercase font-medium">
              <div className="flex items-center gap-1 cursor-pointer hover:text-primary-fixed">
                <span className="material-symbols-outlined text-[14px]">chevron_left</span>
                All Time
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 mt-2">
              {topItems.length > 0 ? topItems.map((item, index) => {
                const pct = totalSales ? (item.total / totalSales) * 100 : 0;
                return (
                  <div key={index} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-[#111319] font-bold text-[10px]" style={{backgroundColor: medalColors[index] || '#9e9e9e'}}>
                          {index + 1}
                        </div>
                        <span className="font-body-sm text-body-sm text-on-surface truncate max-w-[140px]" title={item.name}>{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-caption text-caption text-on-surface-variant">
                        {formatRp(item.total)}
                        <span className="bg-[#4dd0e1]/20 text-[#4dd0e1] px-1.5 py-0.5 rounded text-[10px]">{pct.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-surface-container-highest rounded-full h-2 overflow-hidden border border-white/5 ml-7" style={{ width: 'calc(100% - 28px)' }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: colors[index] || '#00e5ff' }}></div>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-on-surface-variant text-sm text-center py-4">No item sales data</div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 3 */}
        {/* Widget 6: Penjualan Pelanggan */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Penjualan Pelanggan</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="p-4 flex-1 flex flex-col gap-4">
            <div className="flex justify-end items-center text-primary font-caption text-caption uppercase font-medium">
              <div className="flex items-center gap-1 cursor-pointer hover:text-primary-fixed">
                <span className="material-symbols-outlined text-[14px]">chevron_left</span>
                All Time
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 mt-2">
               {topCustomers.length > 0 ? topCustomers.map((cust, index) => {
                const pct = totalSales ? (cust.total / totalSales) * 100 : 0;
                return (
                  <div key={index} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-[#111319] font-bold text-[10px]" style={{backgroundColor: medalColors[index] || '#9e9e9e'}}>
                          {index + 1}
                        </div>
                        <span className="font-body-sm text-body-sm text-on-surface truncate max-w-[140px]" title={cust.name}>{cust.name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-caption text-caption text-on-surface-variant">
                        {formatRp(cust.total)}
                        <span className="bg-[#4dd0e1]/20 text-[#4dd0e1] px-1.5 py-0.5 rounded text-[10px]">{pct.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-surface-container-highest rounded-full h-2 overflow-hidden border border-white/5 ml-7" style={{ width: 'calc(100% - 28px)' }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: colors[index] || '#00e5ff' }}></div>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-on-surface-variant text-sm text-center py-4">No customer sales data</div>
              )}
            </div>
          </div>
        </div>

        {/* Widget 7: Pesanan Penjualan */}
        <div className="glass-card glow-overlay rounded-xl flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Pesanan Penjualan</h3>
            <div className="flex gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-primary">refresh</span>
              <span className="material-symbols-outlined text-[18px] cursor-pointer hover:text-on-surface">more_vert</span>
            </div>
          </div>
          <div className="p-5 flex flex-col gap-5">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <div className="font-label-md text-label-md text-on-surface font-medium">Waiting on Process</div>
              <div className="font-headline-lg text-headline-lg text-on-surface leading-none">{waitingOnProcess}</div>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1 font-label-md text-label-md text-[#ff5252]">
                Todays and Missed Delivery
                <span className="material-symbols-outlined text-[14px]">info</span>
              </div>
              
              <div className="w-full h-8 flex rounded overflow-hidden mt-1 bg-surface-container-highest">
                {hariIniCount > 0 && <div className="bg-[#ffca28] flex items-center justify-center font-caption text-caption text-[#111319] font-medium" style={{ width: `${hariIniPct}%` }}>
                  {hariIniCount} Orders
                </div>}
                {pastDueCount > 0 && <div className="bg-[#ff5252] flex items-center justify-center font-caption text-caption text-white font-medium" style={{ width: `${pastDuePct}%` }}>
                  {pastDueCount} Orders
                </div>}
                {hariIniCount === 0 && pastDueCount === 0 && (
                   <div className="w-full flex items-center justify-center font-caption text-caption text-on-surface-variant font-medium">0 Orders</div>
                )}
              </div>

              <div className="flex justify-center gap-6 mt-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-3 bg-[#ffca28] rounded-sm"></div>
                  <span className="font-caption text-caption text-on-surface-variant">Hari ini</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-3 bg-[#ff5252] rounded-sm"></div>
                  <span className="font-caption text-caption text-on-surface-variant">Past Due</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
