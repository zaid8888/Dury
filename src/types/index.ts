export type ProductCategory = string;

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  options?: {id:string; size:string; color:string; available:number; price?:number; sku?:string; photo?:string}[];
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  price: number; // PKR
  originalPrice?: number;
  category: ProductCategory;
  categoryLabel: string;
  collection: string;
  images: string[];
  sizes: string[];
  colors: ProductColor[];
  fabric: string;
  craftsmanship: string;
  care: string;
  stock: number;
  badge?: 'New Arrival' | 'Bestseller' | 'Limited Edition' | 'Made to Order';
  description: string;
  featured?: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string; // unique key combining productId + size + color
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface POSCartItem {
  id: string;
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPrice: number;
}

export interface POSSaleItem {
  productId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface POSSale {
  heading?:string;footer?:string;paper?:number;
  id: string;
  receiptNumber: string;
  timestamp: string;
  cashier: string;
  customerName?: string;
  customerPhone?: string;
  items: POSSaleItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethod: 'Cash' | 'Card' | 'Raast / Bank' | 'Split' | 'Store credit';
  cashPortion?: number;
  cardPortion?: number;
  tenderedAmount?: number;
  changeAmount?: number;
  notes?: string;
}

export interface WebOrderCustomer {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  postalCode?: string;
  orderNotes?: string;
}

export interface WebOrder {
  tracking?:string;
  id: string;
  orderNumber: string;
  createdAt: string;
  customer: WebOrderCustomer;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  grandTotal: number;
  paymentMethod: 'cod' | 'bank_transfer' | 'card_demo';
  status: 'Pending Review' | 'Confirmed' | 'Processing' | 'Delivered';
}
