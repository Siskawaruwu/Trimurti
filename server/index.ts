import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { db, initDB } from "./db";
import { join } from "path";
import { existsSync, statSync } from "fs";

initDB();

const stmts = {
  getAllCustomers: db.query(`SELECT * FROM customers ORDER BY created_at DESC`),
  upsertCustomer: db.query(`
    INSERT INTO customers (id, name, address, contact)
    VALUES ($id, $name, $address, $contact)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      address = excluded.address,
      contact = excluded.contact
  `),
  deleteCustomerPurchasesItems: db.query(`DELETE FROM purchase_items WHERE purchaseId IN (SELECT id FROM purchases WHERE customerId = $id)`),
  deleteCustomerPurchases: db.query(`DELETE FROM purchases WHERE customerId = $id`),
  deleteCustomer: db.query(`DELETE FROM customers WHERE id = $id`),

  getAllItems: db.query(`SELECT * FROM items ORDER BY created_at DESC`),
  upsertItem: db.query(`
    INSERT INTO items (id, code, name, unit, price, stock)
    VALUES ($id, $code, $name, $unit, $price, $stock)
    ON CONFLICT(id) DO UPDATE SET
      code = excluded.code,
      name = excluded.name,
      unit = excluded.unit,
      price = excluded.price,
      stock = excluded.stock
  `),
  updateItemStock: db.query(`UPDATE items SET stock = stock + $amount WHERE id = $id`),
  deleteItemPurchaseItems: db.query(`DELETE FROM purchase_items WHERE itemId = $id`),
  deleteItemSupplierOrderItems: db.query(`DELETE FROM supplier_order_items WHERE itemId = $id`),
  deleteItem: db.query(`DELETE FROM items WHERE id = $id`),

  getAllPurchases: db.query(`SELECT * FROM purchases ORDER BY created_at DESC`),
  getPurchaseItems: db.query(
    `SELECT itemId, quantity, price, discount FROM purchase_items WHERE purchaseId = ?`,
  ),
  upsertPurchase: db.query(`
    INSERT INTO purchases (id, customerId, date, description, poNumber, status, totalPrice, paymentMethod)
    VALUES ($id, $customerId, $date, $description, $poNumber, $status, $totalPrice, $paymentMethod)
    ON CONFLICT(id) DO UPDATE SET
      customerId = excluded.customerId,
      date = excluded.date,
      description = excluded.description,
      poNumber = excluded.poNumber,
      status = excluded.status,
      totalPrice = excluded.totalPrice,
      paymentMethod = excluded.paymentMethod
  `),
  deletePurchaseItems: db.query(
    `DELETE FROM purchase_items WHERE purchaseId = ?`,
  ),
  insertPurchaseItem: db.query(
    `INSERT INTO purchase_items (purchaseId, itemId, quantity, price, discount) VALUES ($purchaseId, $itemId, $quantity, $price, $discount)`,
  ),
  deletePurchase: db.query(`DELETE FROM purchases WHERE id = $id`),

  getAllSuppliers: db.query(`SELECT * FROM suppliers ORDER BY created_at DESC`),
  upsertSupplier: db.query(`
    INSERT INTO suppliers (id, name, address, contact)
    VALUES ($id, $name, $address, $contact)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      address = excluded.address,
      contact = excluded.contact
  `),
  deleteSupplierOrdersItems: db.query(`DELETE FROM supplier_order_items WHERE supplierOrderId IN (SELECT id FROM supplier_orders WHERE supplierId = $id)`),
  deleteSupplierOrders: db.query(`DELETE FROM supplier_orders WHERE supplierId = $id`),
  deleteSupplier: db.query(`DELETE FROM suppliers WHERE id = $id`),

  getAllSupplierOrders: db.query(`SELECT * FROM supplier_orders ORDER BY created_at DESC`),
  getSupplierOrderItems: db.query(
    `SELECT itemId, quantity FROM supplier_order_items WHERE supplierOrderId = ?`,
  ),
  upsertSupplierOrder: db.query(`
    INSERT INTO supplier_orders (id, supplierId, date, poNumber, status, paymentMethod)
    VALUES ($id, $supplierId, $date, $poNumber, $status, $paymentMethod)
    ON CONFLICT(id) DO UPDATE SET
      supplierId = excluded.supplierId,
      date = excluded.date,
      poNumber = excluded.poNumber,
      status = excluded.status,
      paymentMethod = excluded.paymentMethod
  `),
  deleteSupplierOrderItems: db.query(
    `DELETE FROM supplier_order_items WHERE supplierOrderId = ?`,
  ),
  insertSupplierOrderItem: db.query(
    `INSERT INTO supplier_order_items (supplierOrderId, itemId, quantity) VALUES ($supplierOrderId, $itemId, $quantity)`,
  ),
  deleteSupplierOrder: db.query(`DELETE FROM supplier_orders WHERE id = $id`),
};

const app = new Elysia()
  .use(cors())
  .group("/api", (app) =>
    app
      .get("/customers", () => stmts.getAllCustomers.all())
      .post(
        "/customers/save",
        ({ body }) => {
          stmts.upsertCustomer.run({
            $id: body.id,
            $name: body.name,
            $address: body.address,
            $contact: body.contact,
          });
          return { success: true };
        },
        {
          body: t.Object({
            id: t.String(),
            name: t.String(),
            address: t.String(),
            contact: t.String(),
          }),
        },
      )
      .delete("/customers/:id", ({ params: { id } }) => {
        db.transaction(() => {
          stmts.deleteCustomerPurchasesItems.run({ $id: id });
          stmts.deleteCustomerPurchases.run({ $id: id });
          stmts.deleteCustomer.run({ $id: id });
        })();
        return { success: true };
      })

      .get("/items", () => stmts.getAllItems.all())
      .post(
        "/items/save",
        ({ body }) => {
          console.log("Saving item:", body);
          stmts.upsertItem.run({
            $id: body.id,
            $code: body.code,
            $name: body.name,
            $unit: body.unit || "Pcs",
            $price: body.price || 0,
            $stock: body.stock || 0,
          });
          return { success: true };
        },
        {
          body: t.Object({
            id: t.String(),
            code: t.String(),
            name: t.String(),
            unit: t.Optional(t.String()),
            price: t.Optional(t.Number()),
            stock: t.Optional(t.Number()),
          }),
        },
      )
      .post(
        "/items/bulk",
        ({ body }) => {
          return db.transaction(() => {
            for (const item of body) {
              stmts.upsertItem.run({
                $id: item.id,
                $code: item.code,
                $name: item.name,
                $unit: item.unit || "Pcs",
                $price: item.price || 0,
                $stock: item.stock || 0,
              });
            }
            return { success: true };
          })();
        },
        {
          body: t.Array(
            t.Object({
              id: t.String(),
              code: t.String(),
              name: t.String(),
              unit: t.Optional(t.String()),
              price: t.Optional(t.Number()),
              stock: t.Optional(t.Number()),
            })
          ),
        }
      )
      .delete("/items/:id", ({ params: { id } }) => {
        db.transaction(() => {
          stmts.deleteItemPurchaseItems.run({ $id: id });
          stmts.deleteItemSupplierOrderItems.run({ $id: id });
          stmts.deleteItem.run({ $id: id });
        })();
        return { success: true };
      })

      .get("/purchases", () => {
        const purchases = stmts.getAllPurchases.all() as any[];
        for (const p of purchases) {
          p.items = stmts.getPurchaseItems.all(p.id);
        }
        return purchases;
      })
      .post(
        "/purchases/save",
        ({ body }) => {
          return db.transaction(() => {
            stmts.upsertPurchase.run({
              $id: body.id,
              $customerId: body.customerId,
              $date: body.date,
              $description: body.description,
              $poNumber: body.poNumber,
              $status: body.status,
              $totalPrice: body.totalPrice,
              $paymentMethod: body.paymentMethod || 'TOP 14',
            });
            // Revert old stock if any
            const oldItems = stmts.getPurchaseItems.all(body.id) as any[];
            for (const oItem of oldItems) {
              stmts.updateItemStock.run({ $amount: oItem.quantity, $id: oItem.itemId });
            }
            
            stmts.deletePurchaseItems.run(body.id);
            if (body.items?.length) {
              for (const item of body.items) {
                stmts.insertPurchaseItem.run({
                  $purchaseId: body.id,
                  $itemId: item.itemId,
                  $quantity: item.quantity,
                  $price: item.price,
                  $discount: item.discount || 0,
                });
                // Deduct new stock
                stmts.updateItemStock.run({ $amount: -item.quantity, $id: item.itemId });
              }
            }
            return { success: true };
          })();
        },
        {
          body: t.Object({
            id: t.String(),
            customerId: t.String(),
            date: t.String(),
            description: t.String(),
            poNumber: t.String(),
            status: t.String(),
            totalPrice: t.Number(),
            paymentMethod: t.Optional(t.String()),
            items: t.Optional(
              t.Array(
                t.Object({
                  itemId: t.String(),
                  quantity: t.Number(),
                  price: t.Number(),
                  discount: t.Optional(t.Number()),
                }),
              ),
            ),
          }),
        },
      )
      .delete("/purchases/:id", ({ params: { id } }) => {
        db.transaction(() => {
          const oldItems = stmts.getPurchaseItems.all(id) as any[];
          for (const oItem of oldItems) {
            stmts.updateItemStock.run({ $amount: oItem.quantity, $id: oItem.itemId });
          }
          stmts.deletePurchaseItems.run(id);
          stmts.deletePurchase.run({ $id: id });
        })();
        return { success: true };
      })

      .get("/suppliers", () => stmts.getAllSuppliers.all())
      .post(
        "/suppliers/save",
        ({ body }) => {
          stmts.upsertSupplier.run({
            $id: body.id,
            $name: body.name,
            $address: body.address,
            $contact: body.contact,
          });
          return { success: true };
        },
        {
          body: t.Object({
            id: t.String(),
            name: t.String(),
            address: t.String(),
            contact: t.String(),
          }),
        },
      )
      .delete("/suppliers/:id", ({ params: { id } }) => {
        db.transaction(() => {
          stmts.deleteSupplierOrdersItems.run({ $id: id });
          stmts.deleteSupplierOrders.run({ $id: id });
          stmts.deleteSupplier.run({ $id: id });
        })();
        return { success: true };
      })

      .get("/supplier-orders", () => {
        const orders = stmts.getAllSupplierOrders.all() as any[];
        for (const o of orders) {
          o.items = stmts.getSupplierOrderItems.all(o.id);
        }
        return orders;
      })
      .post(
        "/supplier-orders/save",
        ({ body }) => {
          return db.transaction(() => {
            stmts.upsertSupplierOrder.run({
              $id: body.id,
              $supplierId: body.supplierId,
              $date: body.date,
              $poNumber: body.poNumber,
              $status: body.status,
              $paymentMethod: body.paymentMethod || 'Transfer',
            });
            
            // Revert old stock if any
            const oldItems = stmts.getSupplierOrderItems.all(body.id) as any[];
            for (const oItem of oldItems) {
              stmts.updateItemStock.run({ $amount: -oItem.quantity, $id: oItem.itemId });
            }

            stmts.deleteSupplierOrderItems.run(body.id);
            if (body.items?.length) {
              for (const item of body.items) {
                stmts.insertSupplierOrderItem.run({
                  $supplierOrderId: body.id,
                  $itemId: item.itemId,
                  $quantity: item.quantity,
                });
                // Add new stock
                stmts.updateItemStock.run({ $amount: item.quantity, $id: item.itemId });
              }
            }
            return { success: true };
          })();
        },
        {
          body: t.Object({
            id: t.String(),
            supplierId: t.String(),
            date: t.String(),
            poNumber: t.String(),
            status: t.String(),
            paymentMethod: t.Optional(t.String()),
            items: t.Optional(
              t.Array(
                t.Object({
                  itemId: t.String(),
                  quantity: t.Number(),
                }),
              ),
            ),
          }),
        },
      )
      .delete("/supplier-orders/:id", ({ params: { id } }) => {
        db.transaction(() => {
          const oldItems = stmts.getSupplierOrderItems.all(id) as any[];
          for (const oItem of oldItems) {
            stmts.updateItemStock.run({ $amount: -oItem.quantity, $id: oItem.itemId });
          }
          stmts.deleteSupplierOrderItems.run(id);
          stmts.deleteSupplierOrder.run({ $id: id });
        })();
        return { success: true };
      }),
  )
  // === SERVE STATIC FILES (React Build) — production only ===
  .get("/*", ({ params }) => {
    const distDir = join(import.meta.dir, "..", "dist");
    const requestedPath = params["*"] || "index.html";
    const filePath = join(distDir, requestedPath);

    // Serve the actual file if it exists and is a file (not directory)
    if (existsSync(filePath)) {
      try {
        const stat = statSync(filePath);
        if (stat.isFile()) {
          return Bun.file(filePath);
        }
      } catch {}
    }

    // Fallback to index.html for SPA client-side routing
    return Bun.file(join(distDir, "index.html"));
  })
  .listen(parseInt(process.env.PORT || "3000"));

console.log(`🦊 Server running on port ${app.server?.port}`);
