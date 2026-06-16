import React, { useState, useEffect, useMemo } from "react";
import dayjs, { Dayjs } from "dayjs";
import { useLanguage } from "../contexts/LanguageContext";

import { Purchase, Customer, Item, PurchaseItem } from "../types";
import {
  getPurchases,
  savePurchase,
  deletePurchase,
  getCustomers,
  getItems,
} from "../store/localStorage";
import { v4 as uuidv4 } from "uuid";
import { formatDate } from "../utils/format";
import { useSnackbar } from "../contexts/SnackbarContext";
import { exportPdfInvoice } from "../utils/pdfExport";

// Keep MUI imports for Dialog form only
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  MenuItem,
  IconButton,
  InputAdornment,
  Autocomplete,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ConfirmDialog from "../components/ConfirmDialog";

type PurchaseFormState = {
  id?: string;
  customerId: string;
  date: Dayjs | null;
  description: string;
  poNumber: string;
  status: Purchase["status"];
  paymentMethod: string;
  items: PurchaseItem[];
  totalPrice: number;
};

const initialFormState = (): PurchaseFormState => ({
  id: undefined,
  customerId: "",
  date: dayjs(),
  description: "",
  poNumber: "",
  status: "Pending",
  paymentMethod: "TOP 14",
  items: [],
  totalPrice: 0,
});

export default function Purchases() {
  const { t } = useLanguage();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [itemsList, setItemsList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);


  const [formData, setFormData] = useState<PurchaseFormState>(initialFormState);

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { showSnackbar } = useSnackbar();



  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers],
  );


  const filteredPurchases = useMemo(() => {
    return purchases.filter((p) => {
      const custName = customerMap.get(p.customerId)?.name || "";
      const qs = searchQuery.toLowerCase();
      return (
        p.poNumber.toLowerCase().includes(qs) ||
        custName.toLowerCase().includes(qs) ||
        p.status.toLowerCase().includes(qs)
      );
    });
  }, [purchases, searchQuery, customerMap]);

  const paginatedPurchases = filteredPurchases.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [purchasesData, customersData, itemsData] = await Promise.all([
        getPurchases(),
        getCustomers(),
        getItems(),
      ]);
      setPurchases(purchasesData);
      setCustomers(customersData);
      setItemsList(itemsData);
    } catch (e) {
      showSnackbar("Gagal mengambil data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);



  const handleOpen = () => {
    setFormData(initialFormState());
    setOpen(true);
  };

  const handleEdit = (purchase: Purchase) => {
    setFormData({
      id: purchase.id,
      customerId: purchase.customerId,
      date: dayjs(purchase.date),
      description: purchase.description,
      poNumber: purchase.poNumber,
      status: purchase.status,
      paymentMethod: purchase.paymentMethod || "TOP 14",
      items: purchase.items || [],
      totalPrice: purchase.totalPrice,
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.date || !formData.customerId) return;
    
    const calculatedTotal = formData.items.reduce((acc, item) => {
      return acc + (item.quantity * item.price * (1 - (item.discount || 0) / 100));
    }, 0);
    const purchaseObj: Purchase = {
      id: formData.id || `PO-${new Date().getFullYear()}-${uuidv4().substring(0, 4).toUpperCase()}`,
      customerId: formData.customerId,
      date: formData.date.toISOString(),
      description: formData.description,
      poNumber: formData.poNumber,
      status: formData.status,
      paymentMethod: formData.paymentMethod,
      items: formData.items,
      totalPrice: calculatedTotal,
    };
    try {
      await savePurchase(purchaseObj);
      await loadData();
      showSnackbar("Data Invoice berhasil disimpan!", "success");
      handleClose();
    } catch (e) {
      showSnackbar("Gagal menyimpan data invoice", "error");
    } finally {
      // setSaving false would go here
    }
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        await deletePurchase(deleteId);
        await loadData();
        showSnackbar("Data Invoice berhasil dihapus!", "success");
      } catch (e) {
        showSnackbar("Gagal menghapus invoice", "error");
      } finally {
        setDeleteId(null);
      }
    }
  };



  // Status Badge Helper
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
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error/10 border border-error/20 text-error font-caption text-caption">
        <span className="material-symbols-outlined text-[12px]">close</span>
        Cancelled
      </span>
    );
  };

  return (
    <>
      <div className="mb-6">
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-gradient mb-2">{t('invoicesMgmt')}</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">{t('invoicesDesc')}</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button 
          onClick={handleOpen}
          className="py-2.5 px-5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary/90 transition-colors shadow-[0_0_15px_rgba(187,199,221,0.15)] flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          {t('createNewInvoice')}
        </button>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="font-label-md text-label-md text-on-surface-variant">
            {t('showing')} {filteredPurchases.length} {t('of')} {purchases.length} {t('menu_invoices')}
          </div>
          <div className="relative flex-1 sm:flex-none">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
            <input 
              className="bg-surface-container border border-white/10 rounded-lg pl-10 pr-4 py-1.5 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 w-64 transition-all placeholder:text-on-surface-variant/50" 
              placeholder={t('searchInvoices')}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
        </div>
      </div>

      <div className="bg-surface border border-white/5 rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col relative">
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>

        <div className="overflow-x-auto custom-scrollbar relative z-10">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container/50 font-label-md text-label-md text-on-surface uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6 text-left w-[15%]">{t('invoiceId')}</th>
                <th className="py-4 px-6 text-left w-[15%]">{t('date')}</th>
                <th className="py-4 px-6 text-left w-[25%]">{t('customer')}</th>
                <th className="py-4 px-6 text-right w-[15%]">{t('totalAmount')}</th>
                <th className="py-4 px-6 text-center w-[15%]">{t('status')}</th>
                <th className="py-4 px-6 text-center w-[15%]">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined animate-spin text-[32px]">sync</span>
                  </td>
                </tr>
              ) : paginatedPurchases.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedPurchases.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-5">
                      <div className={`font-body-md text-body-md font-medium ${row.status === 'Cancelled' ? 'text-on-surface-variant line-through' : 'text-on-surface'}`}>
                        {row.poNumber}
                      </div>
                    </td>
                    <td className={`px-6 py-5 font-body-md text-body-md text-on-surface-variant ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                      {formatDate(row.date)}
                    </td>
                    <td className="px-6 py-5">
                      <div className={`flex items-center gap-3 ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                        <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center border border-white/5">
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">person</span>
                        </div>
                        <div>
                          <div className="font-body-md text-body-md text-on-surface">{customerMap.get(row.customerId)?.name || row.customerId}</div>
                          <div className="font-caption text-caption text-on-surface-variant mt-0.5">{customerMap.get(row.customerId)?.contact || "-"}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`px-6 py-5 font-body-md text-body-md text-on-surface text-right ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                      Rp {row.totalPrice.toLocaleString("id-ID")}
                    </td>
                    <td className="px-6 py-5 text-center">
                      {renderStatus(row.status)}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => exportPdfInvoice(row, customerMap.get(row.customerId), itemsList, 'save')} className="p-1.5 rounded hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors" title="Download PDF">
                          <span className="material-symbols-outlined text-[20px]">download</span>
                        </button>
                        <button onClick={() => exportPdfInvoice(row, customerMap.get(row.customerId), itemsList, 'print')} className="p-1.5 rounded hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors" title="Print PDF">
                          <span className="material-symbols-outlined text-[20px]">print</span>
                        </button>
                        <button onClick={() => handleEdit(row)} className="p-1.5 rounded hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors" title="Edit">
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>
                        <button onClick={() => setDeleteId(row.id)} className="p-1.5 rounded hover:bg-error/10 text-error hover:text-error transition-colors" title="Delete">
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 border-t border-white/5 bg-surface-container-lowest/30 flex justify-between items-center z-10 relative">
          <button 
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 rounded border border-white/10 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all font-label-md text-label-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <div className="flex gap-1">
            <button className="w-8 h-8 rounded flex items-center justify-center bg-white/10 text-on-surface font-label-md text-label-md">{page + 1}</button>
          </div>
          <button 
            disabled={(page + 1) * rowsPerPage >= filteredPurchases.length}
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 rounded border border-white/10 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all font-label-md text-label-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="md"
        sx={{
          "& .MuiDialog-paper": {
            backgroundColor: '#1d1f26',
            color: '#e2e2ea',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.1)'
          }
        }}
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle className="font-headline-md text-headline-md font-semibold border-b border-white/5 pb-4">
            {formData.id ? t('edit') + ' ' + t('menu_invoices') : t('createNewInvoice')}
          </DialogTitle>
          <DialogContent sx={{ mt: 3 }}>
            <Box sx={{ display: "grid", gap: 3 }}>
              {/* Form implementation as before but with customized dark mode text fields via sx */}
              <Box sx={{ display: "flex", gap: 3 }}>
                <TextField
                  select
                  label="Customer"
                  fullWidth
                  required
                  value={formData.customerId}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  sx={textFieldDarkStyles}
                >
                  {customers.map((c) => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Description"
                  fullWidth
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  sx={textFieldDarkStyles}
                />
              </Box>
              <Box sx={{ display: "flex", gap: 3 }}>
                <TextField
                  label="ID Transaksi (Auto jika kosong)"
                  fullWidth
                  value={formData.id || ""}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  sx={textFieldDarkStyles}
                />
              </Box>
              <Box sx={{ display: "flex", gap: 3 }}>
                <TextField
                  label="Invoice Number"
                  fullWidth
                  required
                  value={formData.poNumber}
                  onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                  sx={textFieldDarkStyles}
                />
                <TextField
                  select
                  label="Status"
                  fullWidth
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as Purchase["status"] })}
                  sx={textFieldDarkStyles}
                >
                  <MenuItem value="Pending">Pending</MenuItem>
                  <MenuItem value="Paid">Paid</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                </TextField>
                <TextField
                  select
                  label="Cara Pembayaran"
                  fullWidth
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  sx={textFieldDarkStyles}
                >
                  <MenuItem value="Transfer">Transfer</MenuItem>
                  <MenuItem value="Cash">Cash</MenuItem>
                  <MenuItem value="TOP 7">TOP 7</MenuItem>
                  <MenuItem value="TOP 14">TOP 14</MenuItem>
                  <MenuItem value="TOP 30">TOP 30</MenuItem>
                </TextField>
              </Box>

              <Box sx={{ p: 3, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, bgcolor: 'rgba(0,0,0,0.2)' }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Item Penjualan</Typography>
                {formData.items.map((item, index) => (
                  <Box key={index} sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
                    <Autocomplete
                      options={itemsList}
                      getOptionLabel={(option) => `${option.name} (Stok: ${option.stock || 0})`}
                      value={itemsList.find((i) => i.id === item.itemId) || null}
                      onChange={(_, newValue) => {
                        const newItems = [...formData.items];
                        newItems[index].itemId = newValue ? newValue.id : "";
                        // Optional UX improvement: Auto-fill price when product is selected
                        if (newValue) newItems[index].price = newValue.price || 0;
                        setFormData({ ...formData, items: newItems });
                      }}
                      renderInput={(params) => <TextField {...params} label="Produk" sx={textFieldDarkStyles} />}
                      sx={{ flex: "1 1 200px" }}
                    />
                    <TextField
                      label="QTY"
                      type="number"
                      value={item.quantity}
                      onChange={(e) => {
                        const newItems = [...formData.items];
                        newItems[index].quantity = Number(e.target.value);
                        setFormData({ ...formData, items: newItems });
                      }}
                      sx={{ ...textFieldDarkStyles, width: 80 }}
                    />
                    <TextField
                      label="Unit price (PPN)"
                      type="number"
                      value={item.price}
                      onChange={(e) => {
                        const newItems = [...formData.items];
                        newItems[index].price = Number(e.target.value);
                        setFormData({ ...formData, items: newItems });
                      }}
                      sx={{ ...textFieldDarkStyles, width: 150 }}
                    />
                    <TextField
                      label="Disc%"
                      type="number"
                      value={item.discount || ""}
                      onChange={(e) => {
                        const newItems = [...formData.items];
                        newItems[index].discount = Number(e.target.value);
                        setFormData({ ...formData, items: newItems });
                      }}
                      sx={{ ...textFieldDarkStyles, width: 80 }}
                    />
                    <TextField
                      label="Amount"
                      disabled
                      value={(item.quantity * item.price * (1 - (item.discount || 0) / 100)).toLocaleString("id-ID")}
                      sx={{ ...textFieldDarkStyles, width: 150 }}
                    />
                    <IconButton
                      color="error"
                      onClick={() => {
                        const newItems = formData.items.filter((_, i) => i !== index);
                        setFormData({ ...formData, items: newItems });
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                ))}
                <Button
                  variant="outlined"
                  onClick={() => setFormData({ ...formData, items: [...formData.items, { itemId: "", quantity: 1, price: 0, discount: 0 }] })}
                  sx={{ color: '#bbc7dd', borderColor: '#bbc7dd' }}
                >
                  + Tambah Produk
                </Button>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
                <Typography sx={{ fontWeight: 600 }}>Total Keseluruhan:</Typography>
                <TextField
                  type="text"
                  disabled
                  value={formData.items.reduce((acc, item) => acc + (item.quantity * item.price * (1 - (item.discount || 0) / 100)), 0).toLocaleString("id-ID")}
                  sx={{ ...textFieldDarkStyles, width: 200 }}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start" sx={{ color: '#8f9097' }}>Rp</InputAdornment>
                    }
                  }}
                />
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 4, pb: 3, borderTop: '1px solid rgba(255,255,255,0.05)', pt: 2 }}>
            <Button onClick={handleClose} sx={{ color: '#8f9097', textTransform: 'none', fontWeight: 600 }}>{t('cancel')}</Button>
            <Button onClick={handleSubmit} variant="contained" sx={{ backgroundColor: '#bbc7dd', color: '#101c2c', textTransform: 'none', fontWeight: 600, '&:hover': { backgroundColor: '#a8c7fa' } }}>
              {t('save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title={t('delete')}
        content={t('confirmDelete')}
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />


    </>
  );
}

const textFieldDarkStyles = {
  "& .MuiInputLabel-root": { color: "#8f9097" },
  "& .MuiOutlinedInput-root": {
    color: "#e2e2ea",
    "& fieldset": { borderColor: "rgba(255,255,255,0.2)" },
    "&:hover fieldset": { borderColor: "rgba(255,255,255,0.4)" },
    "&.Mui-focused fieldset": { borderColor: "#bbc7dd" },
  },
  "& .MuiSelect-icon": { color: "#8f9097" }
};
