export interface Customer {
  id: string;
  name: string;
  address: string;
  contact: string;
  created_at?: string;
}

export interface Item {
  id: string;
  code: string;
  name: string;
  unit?: string;
  price?: number;
  stock?: number;
}

export interface Supplier {
  id: string;
  name: string;
  address: string;
  contact: string;
}

export interface SupplierOrderItem {
  itemId: string;
  quantity: number;
  unit?: string;
}

export interface SupplierOrder {
  id: string;
  supplierId: string;
  date: string; // ISO string
  poNumber: string;
  status: 'Pending' | 'Completed' | 'Cancelled';
  paymentMethod?: string;
  items?: SupplierOrderItem[];
}

export interface PurchaseItem {
  itemId: string;
  quantity: number;
  price: number;
  discount?: number;
}

export interface Purchase {
  id: string;
  customerId: string;
  date: string; // ISO string
  description: string;
  poNumber: string;
  status: 'Pending' | 'Paid' | 'Cancelled';
  totalPrice: number;
  paymentMethod?: string;
  items?: PurchaseItem[];
}
