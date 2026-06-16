import React, { useState, useEffect } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { Item } from "../types";
import { getItems, saveItem, deleteItem, saveItemsBulk } from "../store/localStorage";
import * as XLSX from "xlsx";
import { v4 as uuidv4 } from "uuid";
import { useSnackbar } from "../contexts/SnackbarContext";
import { exportPdfInventory } from "../utils/pdfExport";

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

export default function Items() {
  const { t } = useLanguage();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Item>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;

  const { showSnackbar } = useSnackbar();

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getItems();
      setItems(data);
    } catch (e) {
      showSnackbar("Gagal mengambil data", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const dataBuffer = evt.target?.result as ArrayBuffer;
        const wb = XLSX.read(new Uint8Array(dataBuffer), { type: "array" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { defval: "" });
        
        const importedItems: Item[] = data.map((row: any) => {
          const normalizedRow: any = {};
          for (const key in row) {
            normalizedRow[key.trim().toLowerCase()] = row[key];
          }
          return {
            id: uuidv4(),
            code: String(normalizedRow['kode barang'] || normalizedRow['kode'] || normalizedRow['code'] || "").trim(),
            name: String(normalizedRow['nama barang'] || normalizedRow['nama'] || normalizedRow['name'] || "").trim(),
            unit: String(normalizedRow['satuan'] || normalizedRow['unit'] || "Pcs").trim() || "Pcs",
            price: Number(normalizedRow['harga'] || normalizedRow['price']) || 0,
            stock: Number(normalizedRow['stok'] || normalizedRow['stock'] || normalizedRow['qty']) || 0,
          };
        }).filter(item => item.code !== "" && item.name !== "");

        if (importedItems.length === 0) {
           showSnackbar("Tidak ada data valid yang bisa diimport. Pastikan format kolom sesuai: Kode Barang, Nama Barang, Satuan.", "error");
           setLoading(false);
           return;
        }

        await saveItemsBulk(importedItems);
        await loadData();
        showSnackbar(`${importedItems.length} barang berhasil diimport!`, "success");
      } catch (err) {
        showSnackbar("Gagal membaca file Excel", "error");
        setLoading(false);
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpen = () => {
    setFormData({ code: "", name: "", unit: "Pcs", price: 0, stock: 0 });
    setOpen(true);
  };

  const handleEdit = (item: Item) => {
    setFormData(item);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) return;

    const itemObj: Item = {
      id: formData.id || uuidv4(),
      code: formData.code,
      name: formData.name,
      unit: formData.unit || "Pcs",
      price: Number(formData.price) || 0,
      stock: Number(formData.stock) || 0,
    };
    try {
      await saveItem(itemObj);
      await loadData();
      showSnackbar("Data Barang berhasil disimpan!", "success");
      handleClose();
    } catch (e) {
      showSnackbar("Gagal menyimpan data barang", "error");
    }
  };

  const handleDelete = async () => {
    if (deleteId) {
      try {
        await deleteItem(deleteId);
        await loadData();
        showSnackbar("Data Barang berhasil dihapus!", "success");
      } catch (e) {
        showSnackbar("Gagal menghapus barang", "error");
      } finally {
        setDeleteId(null);
      }
    }
  };

  const filteredItems = items.filter((item) => {
    const qs = searchQuery.toLowerCase();
    return (
      item.code.toLowerCase().includes(qs) ||
      item.name.toLowerCase().includes(qs)
    );
  });

  const paginatedItems = filteredItems.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <>
      <div className="mb-6">
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-gradient mb-2">{t('inventoryMgmt')}</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">{t('inventoryDesc')}</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex gap-2">
          <input 
            type="file" 
            accept=".xlsx, .xls" 
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleImportExcel}
          />
          <button 
            onClick={() => handleOpen()}
            className="py-2.5 px-5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary/90 transition-colors shadow-[0_0_15px_rgba(187,199,221,0.15)] flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            {t('addNewItem')}
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-5 bg-surface-container border border-white/10 text-on-surface rounded-lg font-label-md text-label-md hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">upload</span>
            Import Excel
          </button>
          <button 
            onClick={() => exportPdfInventory(items)}
            className="py-2.5 px-5 bg-surface-container border border-white/10 text-on-surface rounded-lg font-label-md text-label-md hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
            Download PDF
          </button>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="font-label-md text-label-md text-on-surface-variant">
            {t('showing')} {filteredItems.length} {t('of')} {items.length} {t('menu_inventory')}
          </div>
          <div className="relative flex-1 sm:flex-none">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
            <input 
              type="text"
              className="bg-surface-container border border-white/10 rounded-lg pl-10 pr-4 py-1.5 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 w-full sm:w-64 transition-all placeholder:text-on-surface-variant/50" 
              placeholder={t('searchItems')}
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
                <th className="py-4 px-6 text-left w-[15%]">{t('sku')}</th>
                <th className="py-4 px-6 text-left w-[25%]">{t('name')}</th>
                <th className="py-4 px-6 text-left w-[20%]">{t('category')}</th>
                <th className="py-4 px-6 text-right w-[15%]">{t('price')}</th>
                <th className="py-4 px-6 text-right w-[10%]">{t('stock')}</th>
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
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface">
                      {row.code}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center border border-white/5">
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">inventory_2</span>
                        </div>
                        <div className="font-body-md text-body-md text-on-surface">{row.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-body-md text-body-md text-on-surface-variant">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-container border border-white/10 text-on-surface-variant font-caption text-caption">
                        {row.unit || "Pcs"}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-body-md text-body-md text-on-surface font-medium text-right">
                        {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(row.price || 0)}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className={`inline-flex items-center justify-center min-w-[3rem] px-2.5 py-1 rounded-md font-body-md text-body-md font-medium ${(row.stock || 0) <= 5 ? "bg-error/10 text-error border border-error/20" : "bg-primary/10 text-primary border border-primary/20"}`}>
                        {row.stock || 0}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-center gap-2">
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
            disabled={(page + 1) * rowsPerPage >= filteredItems.length}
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
        <DialogTitle className="font-headline-md text-headline-md font-semibold border-b border-white/5 pb-4">
          {formData.id ? t('edit') + ' ' + t('menu_inventory') : t('addNewItem')}
        </DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: "grid", gap: 3 }}>
            <TextField
              label="Kode Barang"
              fullWidth
              required
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              sx={textFieldDarkStyles}
            />
            <TextField
              label="Nama Barang"
              fullWidth
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              sx={textFieldDarkStyles}
            />
            <TextField
              label="Satuan (Unit)"
              fullWidth
              value={formData.unit || ""}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="Contoh: Pcs, Kg, Ltr"
              sx={textFieldDarkStyles}
            />
            <TextField
              label="Harga (Rp)"
              fullWidth
              type="number"
              value={formData.price || ""}
              onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
              sx={textFieldDarkStyles}
            />
            <TextField
              label="Stok"
              fullWidth
              type="number"
              value={formData.stock !== undefined ? formData.stock : ""}
              onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
              sx={textFieldDarkStyles}
            />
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
        onConfirm={handleDelete}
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
