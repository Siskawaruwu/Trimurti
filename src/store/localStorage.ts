const STORAGE_KEYS = { auth: "auth" } as const;
const API_BASE = "/api";

export const isAuthenticated = () =>
  localStorage.getItem(STORAGE_KEYS.auth) === "true";

export const setAuthenticated = (value: boolean) => {
  if (value) {
    localStorage.setItem(STORAGE_KEYS.auth, "true");
  } else {
    localStorage.removeItem(STORAGE_KEYS.auth);
  }
};

const postJSON = async (url: string, data: unknown) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Request failed");
  return res.json();
};

const deleteJSON = async (url: string) => {
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) throw new Error("Request failed");
  return res.json();
};

export const getCustomers = async () => {
  const res = await fetch(`${API_BASE}/customers`);
  if (!res.ok) throw new Error("Failed to fetch customers");
  return res.json();
};

export const saveCustomer = (customer: object) =>
  postJSON(`${API_BASE}/customers/save`, customer);

export const deleteCustomer = (id: string) => deleteJSON(`${API_BASE}/customers/${id}`);

export const getItems = async () => {
  const res = await fetch(`${API_BASE}/items`);
  if (!res.ok) throw new Error("Failed to fetch items");
  return res.json();
};

export const saveItem = (item: object) =>
  postJSON(`${API_BASE}/items/save`, item);

export const saveItemsBulk = (items: object[]) =>
  postJSON(`${API_BASE}/items/bulk`, items);

export const deleteItem = (id: string) => deleteJSON(`${API_BASE}/items/${id}`);

export const getPurchases = async () => {
  const res = await fetch(`${API_BASE}/purchases`);
  if (!res.ok) throw new Error("Failed to fetch purchases");
  return res.json();
};

export const savePurchase = (purchase: object) =>
  postJSON(`${API_BASE}/purchases/save`, purchase);

export const deletePurchase = (id: string) => deleteJSON(`${API_BASE}/purchases/${id}`);

export const getSuppliers = async () => {
  const res = await fetch(`${API_BASE}/suppliers`);
  if (!res.ok) throw new Error("Failed to fetch suppliers");
  return res.json();
};

export const saveSupplier = (supplier: object) =>
  postJSON(`${API_BASE}/suppliers/save`, supplier);

export const deleteSupplier = (id: string) => deleteJSON(`${API_BASE}/suppliers/${id}`);

export const getSupplierOrders = async () => {
  const res = await fetch(`${API_BASE}/supplier-orders`);
  if (!res.ok) throw new Error("Failed to fetch supplier orders");
  return res.json();
};

export const saveSupplierOrder = (order: object) =>
  postJSON(`${API_BASE}/supplier-orders/save`, order);

export const deleteSupplierOrder = (id: string) => deleteJSON(`${API_BASE}/supplier-orders/${id}`);
