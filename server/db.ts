import { Database } from "bun:sqlite";

// Di Railway: gunakan volume path via env var agar data persistent
// Di lokal: fallback ke file lokal
const DB_PATH = process.env.DATABASE_PATH || "database.sqlite";
export const db = new Database(DB_PATH, { create: true });

console.log(`📦 Database location: ${DB_PATH}`);

export const initDB = () => {
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      contact TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      unit TEXT DEFAULT 'Pcs',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY,
      customerId TEXT NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      poNumber TEXT UNIQUE NOT NULL,
      status TEXT CHECK(status IN ('Pending', 'Paid', 'Cancelled')) NOT NULL,
      totalPrice REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customerId) REFERENCES customers(id) ON DELETE RESTRICT
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchaseId TEXT NOT NULL,
      itemId TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      discount REAL DEFAULT 0,
      FOREIGN KEY (purchaseId) REFERENCES purchases(id) ON DELETE CASCADE,
      FOREIGN KEY (itemId) REFERENCES items(id) ON DELETE RESTRICT
    );
  `);

  try {
    db.exec("ALTER TABLE purchase_items ADD COLUMN discount REAL DEFAULT 0;");
  } catch (e) {
    // Column might already exist
  }

  try {
    db.exec("ALTER TABLE items ADD COLUMN unit TEXT DEFAULT 'Pcs';");
  } catch (e) {
    // Column might already exist
  }

  try {
    db.exec("ALTER TABLE items ADD COLUMN price REAL DEFAULT 0;");
  } catch (e) {}

  try {
    db.exec("ALTER TABLE items ADD COLUMN stock REAL DEFAULT 0;");
  } catch (e) {}

  try {
    db.exec("ALTER TABLE purchases ADD COLUMN paymentMethod TEXT DEFAULT 'Transfer';");
  } catch (e) {
    // Column might already exist
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      contact TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS supplier_orders (
      id TEXT PRIMARY KEY,
      supplierId TEXT NOT NULL,
      date TEXT NOT NULL,
      poNumber TEXT UNIQUE NOT NULL,
      status TEXT CHECK(status IN ('Pending', 'Completed', 'Cancelled')) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplierId) REFERENCES suppliers(id) ON DELETE RESTRICT
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS supplier_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplierOrderId TEXT NOT NULL,
      itemId TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (supplierOrderId) REFERENCES supplier_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (itemId) REFERENCES items(id) ON DELETE RESTRICT
    );
  `);

  try {
    db.exec("ALTER TABLE supplier_orders ADD COLUMN paymentMethod TEXT DEFAULT 'Transfer';");
  } catch (e) {
    // Column might already exist
  }
};
