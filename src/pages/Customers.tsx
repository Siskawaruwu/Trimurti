import React, { useState, useEffect } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { Customer } from "../types";
import { getCustomers, saveCustomer, deleteCustomer } from "../store/localStorage";
import { v4 as uuidv4 } from "uuid";
import { useSnackbar } from "../contexts/SnackbarContext";
import dayjs from "dayjs";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
} from "@mui/material";
import ConfirmDialog from "../components/ConfirmDialog";

export default function Customers() {
  const { t } = useLanguage();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Customer>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;

  const { showSnackbar } = useSnackbar();

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getCustomers();
      setCustomers(data);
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
    setFormData({ name: "", contact: "", address: "" });
    setOpen(true);
  };

  const handleEdit = (customer: Customer) => {
    setFormData(customer);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    setSaving(true);
    const customerObj: Customer = {
      id: formData.id || uuidv4(),
      name: formData.name,
      contact: formData.contact || "",
      address: formData.address || "",
    };
    try {
      await saveCustomer(customerObj);
      await loadData();
      showSnackbar("Data Customer berhasil disimpan!", "success");
      handleClose();
    } catch (e) {
      showSnackbar("Gagal menyimpan data customer", "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        await deleteCustomer(deleteId);
        await loadData();
        showSnackbar("Data Customer berhasil dihapus!", "success");
      } catch (e) {
        showSnackbar("Gagal menghapus customer", "error");
      } finally {
        setDeleteId(null);
      }
    }
  };

  const filteredCustomers = customers.filter((c) => {
    const qs = searchQuery.toLowerCase();
    const matchSearch = c.name.toLowerCase().includes(qs) ||
      (c.contact && c.contact.toLowerCase().includes(qs));
      
    let matchDate = true;
    if (c.created_at) {
      const dateObj = dayjs(c.created_at);
      if (filterMonth && (dateObj.month() + 1).toString() !== filterMonth) matchDate = false;
      if (filterYear && dateObj.year().toString() !== filterYear) matchDate = false;
    } else if (filterMonth || filterYear) {
      matchDate = false;
    }
    
    return matchSearch && matchDate;
  });

  const paginatedCustomers = filteredCustomers.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <>
      <div className="mb-6">
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-gradient mb-2">{t('customersDir')}</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">{t('customersDesc')}</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button 
          onClick={handleOpen}
          className="py-2.5 px-5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary/90 transition-colors shadow-[0_0_15px_rgba(187,199,221,0.15)] flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          {t('addNewCustomer')}
        </button>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="font-label-md text-label-md text-on-surface-variant">
            Showing {filteredCustomers.length} of {customers.length} {t('menu_customers')}
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={filterMonth}
              onChange={(e) => { setFilterMonth(e.target.value); setPage(0); }}
              className="bg-surface-container border border-white/10 rounded-lg px-3 py-2 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
            >
              <option value="">Semua Bulan</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{dayjs().month(m - 1).format('MMMM')}</option>
              ))}
            </select>
            <select
              value={filterYear}
              onChange={(e) => { setFilterYear(e.target.value); setPage(0); }}
              className="bg-surface-container border border-white/10 rounded-lg px-3 py-2 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
            >
              <option value="">Semua Tahun</option>
              {Array.from({ length: 10 }, (_, i) => dayjs().year() - i).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 sm:flex-none">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
            <input 
              type="text"
              placeholder={t('searchCustomers')}
              className="bg-surface-container border border-white/10 rounded-lg pl-10 pr-4 py-2 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 w-full sm:w-64 transition-all" 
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
        <div className="overflow-x-auto custom-scrollbar relative z-10">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container/50 font-label-md text-label-md text-on-surface uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6 text-left w-[20%]">{t('name')}</th>
                <th className="py-4 px-6 text-left w-[20%]">{t('contact')}</th>
                <th className="py-4 px-6 text-left w-[30%]">{t('address')}</th>
                <th className="py-4 px-6 text-left w-[15%]">Tanggal Input</th>
                <th className="py-4 px-6 text-center w-[15%]">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined animate-spin text-[32px]">sync</span>
                  </td>
                </tr>
              ) : paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center border border-white/5">
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">person</span>
                        </div>
                        <div className="font-body-md text-body-md font-medium text-on-surface">{row.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface-variant">
                      {row.contact || "-"}
                    </td>
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface-variant">
                      {row.address || "-"}
                    </td>
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface-variant">
                      {row.created_at ? dayjs(row.created_at).format('DD MMM YYYY') : "-"}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
            disabled={(page + 1) * rowsPerPage >= filteredCustomers.length}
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
        maxWidth="sm"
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
            {formData.id ? t('edit') + ' ' + t('menu_customers') : t('addNewCustomer')}
          </DialogTitle>
          <DialogContent sx={{ mt: 3 }}>
            <Box sx={{ display: "grid", gap: 3 }}>
              <TextField
                label="Nama Customer"
                fullWidth
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                sx={textFieldDarkStyles}
              />
              <TextField
                label="Kontak"
                fullWidth
                value={formData.contact || ""}
                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                sx={textFieldDarkStyles}
              />
              <TextField
                label="Alamat"
                fullWidth
                multiline
                rows={3}
                value={formData.address || ""}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                sx={textFieldDarkStyles}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 4, pb: 3, borderTop: '1px solid rgba(255,255,255,0.05)', pt: 2 }}>
            <Button onClick={handleClose} sx={{ color: '#8f9097', textTransform: 'none', fontWeight: 600 }}>{t('cancel')}</Button>
            <Button type="submit" variant="contained" disabled={saving} sx={{ backgroundColor: '#bbc7dd', color: '#101c2c', textTransform: 'none', fontWeight: 600, '&:hover': { backgroundColor: '#a8c7fa' } }}>
              {t('save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title={t('delete')}
        content="Are you sure you want to delete this customer?"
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
  "& .MuiSelect-icon": { color: "#8f9097" }
};
