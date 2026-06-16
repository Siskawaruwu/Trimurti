type Translations = {
  [key: string]: {
    en: string;
    id: string;
  };
};

export const translations: Translations = {
  // App Name
  appName: { en: "Trimurti", id: "Trimurti" },
  appSubtitle: { en: "Enterprise Tier", id: "Tingkat Enterprise" },

  // Menu Items
  menu_dashboard: { en: "Dashboard", id: "Dasbor" },
  menu_customers: { en: "Customers", id: "Pelanggan" },
  menu_suppliers: { en: "Suppliers", id: "Pemasok" },
  menu_inventory: { en: "Inventory", id: "Stok Barang" },
  menu_invoices: { en: "Invoices", id: "Faktur" },
  menu_purchases: { en: "Purchases", id: "Pembelian PO" },
  menu_reports: { en: "Reports", id: "Laporan" },

  // Layout & Topbar
  newShipment: { en: "New Shipment", id: "Kiriman Baru" },
  support: { en: "Support", id: "Bantuan" },
  logout: { en: "Log Out", id: "Keluar" },
  searchOrders: { en: "Search orders...", id: "Cari pesanan..." },

  // Login
  welcomeBack: { en: "Welcome Back", id: "Selamat Datang" },
  loginToContinue: { en: "Log in to access your logistics dashboard", id: "Masuk untuk mengakses dasbor Trimurti" },
  emailLabel: { en: "Email", id: "Email" },
  passwordLabel: { en: "Password", id: "Kata Sandi" },
  rememberMe: { en: "Remember me", id: "Ingat saya" },
  forgotPassword: { en: "Forgot password?", id: "Lupa kata sandi?" },
  signInButton: { en: "Sign In", id: "Masuk" },

  // Common actions
  add: { en: "Add", id: "Tambah" },
  edit: { en: "Edit", id: "Edit" },
  delete: { en: "Delete", id: "Hapus" },
  save: { en: "Save", id: "Simpan" },
  cancel: { en: "Cancel", id: "Batal" },
  print: { en: "Print", id: "Cetak" },
  download: { en: "Download", id: "Unduh" },
  close: { en: "Close", id: "Tutup" },
  actions: { en: "Actions", id: "Aksi" },
  showing: { en: "Showing", id: "Menampilkan" },
  of: { en: "of", id: "dari" },
  noData: { en: "No data found.", id: "Tidak ada data ditemukan." },
  previous: { en: "Previous", id: "Sebelumnya" },
  next: { en: "Next", id: "Selanjutnya" },
  errorFetch: { en: "Failed to fetch data", id: "Gagal mengambil data" },
  successSave: { en: "Data saved successfully!", id: "Data berhasil disimpan!" },
  errorSave: { en: "Failed to save data", id: "Gagal menyimpan data" },
  successDelete: { en: "Data deleted successfully!", id: "Data berhasil dihapus!" },
  errorDelete: { en: "Failed to delete data", id: "Gagal menghapus data" },
  confirmDelete: { en: "Are you sure you want to delete this item?", id: "Apakah Anda yakin ingin menghapus data ini?" },

  // Dashboard
  overview: { en: "Overview", id: "Ringkasan" },
  overviewDesc: { en: "Real-time logistics performance and metrics.", id: "Performa logistik dan metrik secara real-time." },
  lastUpdated: { en: "Last updated: Just now", id: "Terakhir diperbarui: Baru saja" },
  totalRevenue: { en: "Total Revenue", id: "Total Pendapatan" },
  activeShipments: { en: "Active Shipments", id: "Pengiriman Aktif" },
  totalCustomers: { en: "Total Customers", id: "Total Pelanggan" },
  exceptionRate: { en: "Exception Rate", id: "Tingkat Pengecualian" },
  vsLastMonth: { en: "vs last month", id: "vs bulan lalu" },
  volumeTrends: { en: "Volume Trends", id: "Tren Volume" },
  topRoutes: { en: "Top Routes", id: "Rute Teratas" },
  viewAllRoutes: { en: "View All Routes", id: "Lihat Semua Rute" },
  recentExceptions: { en: "Recent Exceptions", id: "Pengecualian Terbaru" },
  seeAll: { en: "See All", id: "Lihat Semua" },

  // Customers Page
  customersDir: { en: "Customers Directory", id: "Direktori Pelanggan" },
  customersDesc: { en: "Manage your client details and contact information.", id: "Kelola detail klien dan informasi kontak." },
  addNewCustomer: { en: "Add New Customer", id: "Tambah Pelanggan Baru" },
  searchCustomers: { en: "Search customers...", id: "Cari pelanggan..." },
  name: { en: "Name", id: "Nama" },
  contact: { en: "Contact", id: "Kontak" },
  address: { en: "Address", id: "Alamat" },
  
  // Suppliers Page
  suppliersDir: { en: "Suppliers Directory", id: "Direktori Pemasok" },
  suppliersDesc: { en: "Manage your supplier network and contact details.", id: "Kelola jaringan pemasok dan detail kontak." },
  addNewSupplier: { en: "Add New Supplier", id: "Tambah Pemasok Baru" },
  searchSuppliers: { en: "Search suppliers...", id: "Cari pemasok..." },

  // Items Page
  inventoryMgmt: { en: "Inventory Management", id: "Manajemen Stok Barang" },
  inventoryDesc: { en: "Track and manage your products and stock levels.", id: "Lacak dan kelola produk dan tingkat stok Anda." },
  addNewItem: { en: "Add New Item", id: "Tambah Barang Baru" },
  searchItems: { en: "Search items...", id: "Cari barang..." },
  sku: { en: "SKU", id: "SKU" },
  category: { en: "Category", id: "Kategori" },
  price: { en: "Price", id: "Harga" },
  stock: { en: "Stock", id: "Stok" },

  // Purchases (Invoices)
  invoicesMgmt: { en: "Invoices", id: "Faktur" },
  invoicesDesc: { en: "Create and manage customer invoices.", id: "Buat dan kelola faktur pelanggan." },
  createNewInvoice: { en: "Create New Invoice", id: "Buat Faktur Baru" },
  searchInvoices: { en: "Search invoices...", id: "Cari faktur..." },
  invoiceId: { en: "Invoice ID", id: "ID Faktur" },
  date: { en: "Date", id: "Tanggal" },
  customer: { en: "Customer", id: "Pelanggan" },
  totalAmount: { en: "Total Amount", id: "Total Jumlah" },
  status: { en: "Status", id: "Status" },

  // SupplierOrders (Purchases PO)
  purchaseOrders: { en: "Purchase Orders", id: "Pesanan Pembelian (PO)" },
  purchaseOrdersDesc: { en: "Create and manage supplier purchase orders.", id: "Buat dan kelola pesanan pembelian (PO) ke pemasok." },
  createPO: { en: "Create New PO", id: "Buat PO Baru" },
  searchPO: { en: "Search orders...", id: "Cari pesanan..." },
  orderId: { en: "Order ID", id: "ID Pesanan" },
  supplier: { en: "Supplier", id: "Pemasok" },

  // Forms / Dialogs common
  description: { en: "Description", id: "Deskripsi" },
  quantity: { en: "Qty", id: "Qty" },
  unitPrice: { en: "Unit Price", id: "Harga Satuan" },
  discount: { en: "Disc %", id: "Diskon %" },
  amount: { en: "Amount", id: "Jumlah" },
  addItem: { en: "Add Item", id: "Tambah Barang" },
  
  // Reports
  reportsAnalytics: { en: "Reports & Analytics", id: "Laporan & Analitik" },
  reportsDesc: { en: "Comprehensive logistics performance insights.", id: "Wawasan performa bisnis yang komprehensif." },
  generateReport: { en: "Generate Report", id: "Buat Laporan" },
  timeRange: { en: "Time Range", id: "Rentang Waktu" },
  reportType: { en: "Report Type", id: "Jenis Laporan" },
  thisMonth: { en: "This Month", id: "Bulan Ini" },
  lastMonth: { en: "Last Month", id: "Bulan Lalu" },
  thisYear: { en: "This Year", id: "Tahun Ini" },
  salesReport: { en: "Sales Report", id: "Laporan Penjualan" },
  purchasingReport: { en: "Purchasing Report", id: "Laporan Pembelian" },
  totalOrders: { en: "Total Orders", id: "Total Pesanan" },
  generate: { en: "Generate", id: "Buat" },
  poNumber: { en: "PO Number", id: "No PO" },
  totalPrice: { en: "Total Price", id: "Total Harga" },
  statusPending: { en: "Pending", id: "Tertunda" },
  statusCancelled: { en: "Cancelled", id: "Dibatalkan" },
  period: { en: "Period", id: "Periode" },
  startDate: { en: "Start Date", id: "Tanggal Mulai" },
  endDate: { en: "End Date", id: "Tanggal Akhir" },
  noDataPeriod: { en: "No data in this period.", id: "Tidak ada data pada periode ini." },
};
