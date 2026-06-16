import { Database } from "bun:sqlite";
const db = new Database("trimurti.db");
const upsertItem = db.query(`
  INSERT INTO items (id, code, name, unit, price, stock)
  VALUES ($id, $code, $name, $unit, $price, $stock)
  ON CONFLICT(id) DO UPDATE SET
    code = excluded.code,
    name = excluded.name,
    unit = excluded.unit,
    price = excluded.price,
    stock = excluded.stock
`);

upsertItem.run({
  $id: '01bc33a6-87c2-4c92-b841-08b39fde9933',
  $code: 'HT-PO-ES-1000',
  $name: 'Es Doger Powder 1 kg',
  $unit: 'Pcs',
  $price: 9999,
  $stock: 99
});
console.log(db.query("SELECT price, stock FROM items WHERE id = '01bc33a6-87c2-4c92-b841-08b39fde9933'").all());
