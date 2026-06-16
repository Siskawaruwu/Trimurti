# 🚀 Panduan Deploy Trimurti ke Railway

> **Catatan:** Semua perubahan kode sudah diterapkan dan diverifikasi ✅
> Panduan ini fokus pada **langkah-langkah yang perlu Anda lakukan** untuk deploy ke Railway.

---

## Daftar Isi

1. [Arsitektur di Railway](#1-arsitektur-di-railway)
2. [Perubahan Kode (Sudah Selesai ✅)](#2-perubahan-kode-sudah-selesai-)
3. [Setup Git & Push ke GitHub](#3-setup-git--push-ke-github)
4. [Deploy ke Railway](#4-deploy-ke-railway)
5. [Konfigurasi Volume (SQLite)](#5-konfigurasi-volume-sqlite)
6. [Environment Variables](#6-environment-variables)
7. [Custom Domain](#7-custom-domain)
8. [Monitoring & Logs](#8-monitoring--logs)
9. [Troubleshooting](#9-troubleshooting)
10. [Tips & Best Practices](#10-tips--best-practices)

---

## 1. Arsitektur di Railway

```
Internet (User)
    │
    ▼ HTTPS
┌───────────────────────────────────┐
│  Railway Service                  │
│  trimurti-xxx.up.railway.app      │
│                                   │
│  ┌─────────────────────────────┐  │
│  │ Elysia Server (Bun Runtime) │  │
│  │                             │  │
│  │  /api/*  → API Routes       │  │
│  │  /*      → dist/ React SPA  │  │
│  └──────────┬──────────────────┘  │
│             │                     │
│             ▼ read/write          │
│  ┌─────────────────────────────┐  │
│  │ /data/database.sqlite       │  │
│  │ (Railway Volume - persistent)│  │
│  └─────────────────────────────┘  │
└───────────────────────────────────┘
```

**Di production**, Elysia melayani **semuanya** — baik API (`/api/*`) maupun React build (`dist/`).
Vite Dev Server **TIDAK** dijalankan. Railway menentukan port via env var `PORT`.

### Biaya Railway

| Plan | Harga | Keterangan |
|------|-------|------------|
| **Trial** | Gratis | $5 credit, 500 jam eksekusi, tanpa kartu kredit |
| **Hobby** | $5/bulan | $5 credit gratis (bisa $0 kalau pemakaian rendah) |
| **Pro** | $20/bulan | Untuk tim, fitur lebih lengkap |

> 💡 Untuk Trimurti, **Hobby plan** sudah cukup. Biaya riil biasanya **$0–$3/bulan** untuk traffic rendah.

---

## 2. Perubahan Kode (Sudah Selesai ✅)

Semua perubahan berikut **sudah diterapkan** dan **build berhasil**:

| File | Perubahan | Status |
|------|-----------|--------|
| `server/index.ts` | Serve `dist/` + dynamic `PORT` | ✅ |
| `server/db.ts` | Dynamic `DATABASE_PATH` env var | ✅ |
| `package.json` | Tambah script `"start"` | ✅ |
| `nixpacks.toml` | Config Railway → Bun runtime | ✅ (file baru) |
| `.gitignore` | Exclude `*.sqlite`, `*.db`, `*.zip` | ✅ |
| `src/pages/Dashboard.tsx` | Fix unused variable TS error | ✅ |

### Hasil Verifikasi

```
✅ bun run build      → 2617 modules, 18 detik, 0 errors
✅ bun run start      → 🦊 Server running on port 3000
✅ GET /              → 200 OK (React SPA)
✅ GET /api/customers → 200 OK (API)
```

> Anda **tidak perlu mengubah kode apapun lagi**. Lanjut ke langkah 3.

---

## 3. Setup Git & Push ke GitHub

### 3.1 Buat Repository di GitHub

1. Buka **https://github.com/new**
2. Isi:
   - **Repository name**: `trimurti`
   - **Visibility**: **Private** (karena ini aplikasi bisnis)
3. **JANGAN** centang "Add a README" atau ".gitignore" (sudah ada)
4. Klik **Create repository**

### 3.2 Push dari Komputer Anda

Buka **Terminal / PowerShell** di folder proyek:

```powershell
# Masuk ke folder proyek
cd "C:\Users\Sisca\OneDrive\Documents\TRIMURTI NEW\Trimurti"

# Inisialisasi git (kalau belum)
git init

# Tambah semua file
git add .

# Commit
git commit -m "Production-ready: siap deploy ke Railway"

# Hubungkan ke GitHub (ganti USERNAME dengan username GitHub Anda)
git remote add origin https://github.com/USERNAME/trimurti.git

# Push
git branch -M main
git push -u origin main
```

> 💡 **Tips login GitHub:**
> Jika diminta login saat push, gunakan **Personal Access Token** (bukan password biasa).
> Buat di: **GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token**
> Centang scope `repo`, lalu copy token dan paste sebagai password.

---

## 4. Deploy ke Railway

### 4.1 Login ke Railway

1. Buka **https://railway.app**
2. Klik **Login** → **Login with GitHub**
3. Authorize Railway

### 4.2 Buat Project & Deploy

```
Langkah:
  1. Klik "+ New Project"
  2. Pilih "Deploy from GitHub repo"
  3. Pilih repository "trimurti"
  4. Railway otomatis detect Bun (dari nixpacks.toml)
  5. Build & Deploy dimulai!
  6. Tunggu ± 2-3 menit
  7. ✅ Deploy selesai
```

**Yang Railway lakukan otomatis:**
- Membaca `nixpacks.toml` → gunakan **Bun**
- Jalankan `bun install`
- Jalankan `bun run build` (compile TypeScript + build React)
- Jalankan `bun run start` (server Elysia)

### 4.3 Generate URL Publik

> ⚠️ **PENTING:** Deploy pertama belum bisa diakses publik! Anda **harus generate domain** dulu.

1. Klik pada service yang baru dibuat
2. Buka tab **"Settings"**
3. Scroll ke section **"Networking"**
4. Klik **"Generate Domain"**
5. Anda mendapat URL: `https://trimurti-production-xxxx.up.railway.app`

---

## 5. Konfigurasi Volume (SQLite)

> 🚨 **INI WAJIB DILAKUKAN!**
> Tanpa Volume, database SQLite **HILANG** setiap kali Railway redeploy.
> Semua data customer, items, purchases akan **LENYAP**.

### 5.1 Tambah Volume

1. Di dashboard Railway, klik pada **service Trimurti**
2. Klik tab **"Volumes"** (atau klik **"+ New"** → **"Volume"** di canvas)
3. Isi:
   - **Name**: `trimurti-data`
   - **Mount Path**: `/data`
4. Klik **"Add"**

### 5.2 Set Environment Variable

1. Buka tab **"Variables"**
2. Klik **"+ New Variable"**
3. Isi:

```
DATABASE_PATH = /data/database.sqlite
```

### 5.3 Redeploy

Setelah menambah Volume dan variable:

1. Buka tab **"Deployments"**
2. Klik **"Redeploy"** pada deployment terakhir

```
Cara kerja Volume:

┌─ Railway Container (ephemeral — hilang tiap deploy) ─┐
│                                                       │
│  Elysia Server                                        │
│       │                                               │
│       │ DATABASE_PATH=/data/database.sqlite            │
│       ▼                                               │
│  ┌─────────────────────────────────────────────┐      │
│  │  /data Volume (persistent — data AMAN)      │      │
│  │  └── database.sqlite  ✅ survives redeploy  │      │
│  └─────────────────────────────────────────────┘      │
└───────────────────────────────────────────────────────┘
```

---

## 6. Environment Variables

### Variables yang Dibutuhkan

| Variable | Value | Cara Set |
|----------|-------|----------|
| `PORT` | *(otomatis)* | ❌ Jangan diisi — Railway set sendiri |
| `DATABASE_PATH` | `/data/database.sqlite` | ✅ Set manual di tab Variables |
| `NODE_ENV` | `production` | ⚪ Opsional |

### Cara Menambah Variable

1. Klik service → tab **"Variables"**
2. Klik **"+ New Variable"** untuk satu-satu, atau
3. Klik **"RAW Editor"** untuk paste sekaligus:

```
DATABASE_PATH=/data/database.sqlite
NODE_ENV=production
```

---

## 7. Custom Domain (Opsional)

### Railway Domain (Gratis — sudah dari langkah 4.3)

URL format: `https://trimurti-production-xxxx.up.railway.app`

### Domain Sendiri

Jika Anda punya domain (misal `trimurti.com`):

1. Di service → **Settings** → **Networking**
2. Klik **"+ Custom Domain"**
3. Masukkan: `app.trimurti.com` (atau subdomain lain)
4. Railway memberi Anda **CNAME record**
5. Masuk ke **DNS provider** Anda (GoDaddy, Namecheap, Cloudflare, dll.)
6. Tambahkan DNS record:

```
Type:   CNAME
Name:   app
Value:  <value dari Railway>
TTL:    Auto
```

7. Tunggu propagasi DNS (5–30 menit)

> ℹ️ Railway otomatis menyediakan **HTTPS/SSL gratis** untuk semua domain.

---

## 8. Monitoring & Logs

### Melihat Logs

1. Klik service → tab **"Deployments"**
2. Klik deployment aktif
3. Lihat:
   - **Build Logs** — output `bun install` dan `bun run build`
   - **Deploy Logs** — output `bun run start` (termasuk `console.log`)

### Log yang Diharapkan (Normal ✅)

```
📦 Database location: /data/database.sqlite
🦊 Server running on port 8793
```

> Port bukan 3000 — itu normal. Railway menentukan port sendiri via `PORT` env var.

### Metrics

Tab **"Metrics"** menampilkan:
- **CPU Usage**
- **Memory Usage**
- **Network Traffic**

---

## 9. Troubleshooting

### ❌ "Build failed" — TypeScript error

```
error: tsc exited with code 2
```

**Solusi**: Sudah difix ✅. Jika muncul lagi setelah edit kode baru, jalankan `bun run build` di lokal dulu dan fix semua error sebelum push.

---

### ❌ "Cannot find module 'bun:sqlite'"

**Penyebab**: Railway tidak menggunakan Bun.

**Solusi**: Pastikan `nixpacks.toml` ada di root proyek dan ikut ter-push ke GitHub.

---

### ❌ Halaman blank / 404

**Penyebab**: `dist/` tidak ada (build gagal) atau static file serving bermasalah.

**Solusi**: Cek build logs di Railway. Pastikan `bun run build` sukses.

---

### ❌ Data hilang setelah redeploy

**Penyebab**: Volume belum dikonfigurasi.

**Solusi**: Ikuti langkah 5 (Konfigurasi Volume).

---

### ❌ 502 Bad Gateway / "Application failed to respond"

**Penyebab**: Server tidak listen di port yang benar.

**Solusi**: Sudah difix ✅ — server menggunakan `process.env.PORT`. Cek deploy logs apakah ada error lain.

---

### ❌ API gagal (CORS / Network Error)

**Penyebab**: Frontend hardcode `localhost`.

**Solusi**: Sudah diverifikasi ✅ — frontend menggunakan relative path (`/api/...`). Jika masih error, pastikan tidak ada hardcoded URL di kode baru yang Anda tambahkan.

---

## 10. Tips & Best Practices

### 🔄 Auto-Deploy

Setiap `git push` ke `main`, Railway **otomatis redeploy**:

```powershell
# Workflow sehari-hari
git add .
git commit -m "Fitur baru: ..."
git push
# ⏳ Railway otomatis deploy dalam 2-3 menit
```

### 💾 Backup Database

Database di volume Railway. Cara backup:

**Opsi 1 — Via Railway Shell:**
1. Service → klik **"Connect"** (pojok kanan atas)
2. Pilih **"Shell"**
3. Jalankan:
```bash
cat /data/database.sqlite | base64
```
4. Copy output, decode di lokal

**Opsi 2 — Buat API endpoint export** (lebih praktis untuk jangka panjang)

### 🚫 Yang Harus Diingat

| ❌ Jangan | ✅ Selalu |
|-----------|----------|
| Push `*.sqlite` ke GitHub | Test `bun run build` di lokal sebelum push |
| Hardcode `localhost:3000` di frontend | Gunakan relative path `/api/...` |
| Deploy tanpa Volume | Setup Volume + `DATABASE_PATH` dulu |
| Isi variable `PORT` manual | Biarkan Railway mengisi `PORT` sendiri |

---

## 📋 Checklist Deploy (Tinggal Ikuti!)

### Persiapan Kode *(sudah selesai ✅)*

- [x] Modifikasi `server/index.ts` — serve static files + dynamic PORT
- [x] Modifikasi `server/db.ts` — dynamic DATABASE_PATH
- [x] Tambah `"start"` script di `package.json`
- [x] Buat `nixpacks.toml`
- [x] Update `.gitignore`
- [x] Frontend menggunakan relative API path
- [x] Test build lokal: `bun run build` ✅
- [x] Test server lokal: `bun run start` ✅

### Yang Perlu Anda Lakukan

- [ ] Buat repository **Private** di GitHub
- [ ] `git init` → `git add .` → `git commit` → `git push`
- [ ] Login ke https://railway.app via GitHub
- [ ] **New Project** → **Deploy from GitHub repo** → pilih `trimurti`
- [ ] Tunggu build selesai (± 2-3 menit)
- [ ] **Settings → Networking → Generate Domain**
- [ ] Buka URL → pastikan halaman muncul
- [ ] **Tambah Volume**: name `trimurti-data`, mount `/data`
- [ ] **Tambah Variable**: `DATABASE_PATH` = `/data/database.sqlite`
- [ ] **Redeploy** dari tab Deployments
- [ ] Test semua fitur di URL production
- [ ] 🎉 Selesai!
