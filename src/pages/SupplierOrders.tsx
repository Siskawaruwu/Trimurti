import React, { useState, useEffect, useMemo } from "react";
import dayjs, { Dayjs } from "dayjs";

import { useLanguage } from "../contexts/LanguageContext";
import { SupplierOrder, Supplier, Item, SupplierOrderItem } from "../types";
import {
  getSupplierOrders,
  saveSupplierOrder,
  deleteSupplierOrder,
  getSuppliers,
  getItems,
} from "../store/localStorage";
import { v4 as uuidv4 } from "uuid";
import { formatDate } from "../utils/format";
import { useSnackbar } from "../contexts/SnackbarContext";
import { exportPdfPurchaseOrder } from "../utils/pdfExport";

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
  Autocomplete,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ConfirmDialog from "../components/ConfirmDialog";

type SupplierOrderFormState = {
  id?: string;
  supplierId: string;
  date: Dayjs | null;
  poNumber: string;
  status: SupplierOrder["status"];
  paymentMethod: string;
  items: SupplierOrderItem[];
};

const initialFormState = (): SupplierOrderFormState => ({
  id: undefined,
  supplierId: "",
  date: dayjs(),
  poNumber: "",
  status: "Pending",
  paymentMethod: "Transfer",
  items: [],
});

export default function SupplierOrders() {
  const { t } = useLanguage();
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [itemsList, setItemsList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);


  const [formData, setFormData] = useState<SupplierOrderFormState>(initialFormState);

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { showSnackbar } = useSnackbar();



  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers],
  );
  const itemMap = useMemo(
    () => new Map(itemsList.map((item) => [item.id, item])),
    [itemsList],
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const suppName = supplierMap.get(o.supplierId)?.name || "";
      const qs = searchQuery.toLowerCase();
      return (
        o.poNumber.toLowerCase().includes(qs) ||
        suppName.toLowerCase().includes(qs) ||
        o.status.toLowerCase().includes(qs)
      );
    });
  }, [orders, searchQuery, supplierMap]);

  const paginatedOrders = filteredOrders.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersData, suppliersData, itemsData] = await Promise.all([
        getSupplierOrders(),
        getSuppliers(),
        getItems(),
      ]);
      setOrders(ordersData);
      setSuppliers(suppliersData);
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

  const handleEdit = (order: SupplierOrder) => {
    setFormData({
      id: order.id,
      supplierId: order.supplierId,
      date: dayjs(order.date),
      poNumber: order.poNumber,
      status: order.status,
      paymentMethod: order.paymentMethod || "Transfer",
      items: order.items || [],
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.date || !formData.supplierId) return;
    const orderObj: SupplierOrder = {
      id: formData.id || `SPO-${new Date().getFullYear()}-${uuidv4().substring(0, 4).toUpperCase()}`,
      supplierId: formData.supplierId,
      date: formData.date.toISOString(),
      poNumber: formData.poNumber,
      status: formData.status,
      paymentMethod: formData.paymentMethod,
      items: formData.items,
    };
    try {
      await saveSupplierOrder(orderObj);
      await loadData();
      showSnackbar("Data Purchasing PO berhasil disimpan!", "success");
      handleClose();
    } catch (e) {
      showSnackbar("Gagal menyimpan data purchasing", "error");
    }
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        await deleteSupplierOrder(deleteId);
        await loadData();
        showSnackbar("Data Purchasing PO berhasil dihapus!", "success");
      } catch (e) {
        showSnackbar("Gagal menghapus purchasing", "error");
      } finally {
        setDeleteId(null);
      }
    }
  };



  const renderStatus = (status: string) => {
    if (status === "Completed") {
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
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-gradient mb-2">{t('purchaseOrders')}</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">{t('purchaseOrdersDesc')}</p>
      </div>

      <div className="bg-surface border border-white/5 rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col relative">
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>
        
        <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-surface-container-lowest/50 relative z-10">
          <div className="flex gap-4 items-center">
            <button 
              onClick={() => handleOpen()}
              className="py-2.5 px-5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary/90 transition-colors shadow-[0_0_15px_rgba(187,199,221,0.15)] flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              {t('createPO')}
            </button>
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="font-label-md text-label-md text-on-surface-variant">
              {t('showing')} {filteredOrders.length} {t('of')} {orders.length} {t('menu_purchases')}
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input 
                className="bg-surface-container border border-white/10 rounded-lg pl-10 pr-4 py-1.5 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 w-64 transition-all placeholder:text-on-surface-variant/50" 
                placeholder={t('searchPO')}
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

        <div className="overflow-x-auto custom-scrollbar relative z-10">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container/50 font-label-md text-label-md text-on-surface uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6 text-left w-[15%]">{t('orderId')}</th>
                <th className="py-4 px-6 text-left w-[25%]">{t('supplier')}</th>
                <th className="py-4 px-6 text-left w-[15%]">{t('date')}</th>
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
              ) : paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((row) => {
                  const qty = row.items?.reduce((acc, it) => acc + it.quantity, 0) || 0;
                  return (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-5">
                      <div className={`font-body-md text-body-md font-medium ${row.status === 'Cancelled' ? 'text-on-surface-variant line-through' : 'text-on-surface'}`}>
                        {row.poNumber}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className={`flex items-center gap-3 ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                        <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center border border-white/5">
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">factory</span>
                        </div>
                        <div>
                          <div className="font-body-md text-body-md text-on-surface">{supplierMap.get(row.supplierId)?.name || row.supplierId}</div>
                          <div className="font-caption text-caption text-on-surface-variant mt-0.5">{supplierMap.get(row.supplierId)?.address || "-"}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`px-6 py-5 font-body-md text-body-md text-on-surface-variant ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                      {formatDate(row.date)}
                    </td>
                    <td className={`px-6 py-5 font-body-md text-body-md text-on-surface text-right ${row.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                      {qty}
                    </td>
                    <td className="px-6 py-5">
                      {renderStatus(row.status)}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => exportPdfPurchaseOrder(row, supplierMap.get(row.supplierId), itemsList, 'save')} className="p-1.5 rounded hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors" title="Download PDF">
                          <span className="material-symbols-outlined text-[20px]">download</span>
                        </button>
                        <button onClick={() => exportPdfPurchaseOrder(row, supplierMap.get(row.supplierId), itemsList, 'print')} className="p-1.5 rounded hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors" title="Print PDF">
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
                )})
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
            disabled={(page + 1) * rowsPerPage >= filteredOrders.length}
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
        <DialogTitle className="font-headline-md text-headline-md font-semibold border-b border-white/5 pb-4">
          {formData.id ? t('edit') + ' ' + t('menu_purchases') : t('createPO')}
        </DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: "grid", gap: 3 }}>
            <Box sx={{ display: "flex", gap: 3 }}>
              <TextField
                label="ID Pembelian (Auto jika kosong)"
                fullWidth
                value={formData.id || ""}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                sx={textFieldDarkStyles}
              />
            </Box>
            <Box sx={{ display: "flex", gap: 3 }}>
              <TextField
                select
                label="Supplier"
                fullWidth
                required
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                sx={textFieldDarkStyles}
              >
                {suppliers.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="ID Supplier"
                fullWidth
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                sx={textFieldDarkStyles}
              />
            </Box>
            <Box sx={{ display: "flex", gap: 3 }}>
              <TextField
                label="PO Number"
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
                onChange={(e) => setFormData({ ...formData, status: e.target.value as SupplierOrder["status"] })}
                sx={textFieldDarkStyles}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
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
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Produk / Item</Typography>
              {formData.items.map((item, index) => (
                <Box key={index} sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
                  <Autocomplete
                    options={itemsList}
                    getOptionLabel={(option) => option.name}
                    value={itemsList.find((i) => i.id === item.itemId) || null}
                    onChange={(_, newValue) => {
                      const newItems = [...formData.items];
                      newItems[index].itemId = newValue ? newValue.id : "";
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
                    sx={{ ...textFieldDarkStyles, width: 100 }}
                  />
                  <TextField
                    select
                    label="Satuan"
                    value={item.unit || itemMap.get(item.itemId)?.unit || "Pcs"}
                    onChange={(e) => {
                      const newItems = [...formData.items];
                      newItems[index].unit = e.target.value;
                      setFormData({ ...formData, items: newItems });
                    }}
                    sx={{ ...textFieldDarkStyles, width: 100 }}
                  >
                    <MenuItem value="Pcs">Pcs</MenuItem>
                    <MenuItem value="Kg">Kg</MenuItem>
                  </TextField>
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
                onClick={() => setFormData({ ...formData, items: [...formData.items, { itemId: "", quantity: 1 }] })}
                sx={{ color: '#bbc7dd', borderColor: '#bbc7dd' }}
              >
                + Tambah Produk
              </Button>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2, mt: 3 }}>
                <Typography sx={{ fontWeight: 600 }}>Total QTY (Subtotal):</Typography>
                <TextField
                  type="text"
                  disabled
                  value={formData.items.reduce((acc, item) => acc + (item.quantity || 0), 0)}
                  sx={{ ...textFieldDarkStyles, width: 100 }}
                />
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 4, pb: 3, borderTop: '1px solid rgba(255,255,255,0.05)', pt: 2 }}>
          <Button onClick={handleClose} sx={{ color: '#8f9097', textTransform: 'none', fontWeight: 600 }}>{t('cancel')}</Button>
          <Button onClick={handleSubmit} variant="contained" sx={{ backgroundColor: '#bbc7dd', color: '#101c2c', textTransform: 'none', fontWeight: 600, '&:hover': { backgroundColor: '#a8c7fa' } }}>
            {t('save')}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title={t('delete')}
        content={t('confirmDelete')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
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
  "& .MuiSelect-icon": { color: "#8f9097" },
  "& .Mui-disabled": { WebkitTextFillColor: "#8f9097" }
};
