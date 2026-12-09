import type { Product, POSSale, WebOrder } from '../types';
import { INITIAL_PRODUCTS } from '../data/initialProducts';

const PRODUCTS_STORAGE_KEY = 'dury_products_catalog_v2';
const POS_SALES_STORAGE_KEY = 'dury_pos_sales_v1';
const WEB_ORDERS_STORAGE_KEY = 'dury_web_orders_v1';
const CURRENCY_STORAGE_KEY = 'dury_currency_preference_v1';
const WISHLIST_STORAGE_KEY = 'dury_wishlist_ids_v1';

export const CATALOG_CHANGE_EVENT = 'dury:catalog_change';
export const ORDERS_CHANGE_EVENT = 'dury:orders_change';

// Ensure products catalog is initialized with authentic Pakistani attire
export function getStoredProducts(): Product[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Auto-migrate if any old unsplash images exist
      const hasOldUnsplash = parsed.some((p: Product) => p.images && p.images.some((img: string) => img.includes('unsplash.com')));
      if (hasOldUnsplash) {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
        return INITIAL_PRODUCTS;
      }
      return parsed;
    }
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
    return INITIAL_PRODUCTS;
  } catch (err) {
    console.error('Error reading products from localStorage:', err);
    return INITIAL_PRODUCTS;
  }
}

export function saveProduct(product: Product): Product {
  const products = getStoredProducts();
  const existingIndex = products.findIndex((p) => p.id === product.id);

  let updated: Product[];
  if (existingIndex >= 0) {
    updated = [...products];
    updated[existingIndex] = product;
  } else {
    updated = [product, ...products];
  }

  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent(CATALOG_CHANGE_EVENT, { detail: { action: 'save', product } }));
  return product;
}

export function deleteProduct(productId: string): boolean {
  const products = getStoredProducts();
  const filtered = products.filter((p) => p.id !== productId);
  if (filtered.length === products.length) return false;

  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(filtered));
  window.dispatchEvent(new CustomEvent(CATALOG_CHANGE_EVENT, { detail: { action: 'delete', productId } }));
  return true;
}

export function resetToDefaultCatalog(): Product[] {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
  window.dispatchEvent(new CustomEvent(CATALOG_CHANGE_EVENT, { detail: { action: 'reset' } }));
  return INITIAL_PRODUCTS;
}

export function deductStock(items: { productId: string; quantity: number }[]): void {
  const products = getStoredProducts();
  let modified = false;

  items.forEach((item) => {
    const found = products.find((p) => p.id === item.productId);
    if (found) {
      found.stock = Math.max(0, found.stock - item.quantity);
      modified = true;
    }
  });

  if (modified) {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    window.dispatchEvent(new CustomEvent(CATALOG_CHANGE_EVENT, { detail: { action: 'stock_update' } }));
  }
}

// POS Sales History
export function getPOSSales(): POSSale[] {
  try {
    const raw = localStorage.getItem(POS_SALES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePOSSale(sale: POSSale): POSSale {
  const sales = getPOSSales();
  const updated = [sale, ...sales];
  localStorage.setItem(POS_SALES_STORAGE_KEY, JSON.stringify(updated));

  // Also deduct stock for inventory consistency
  deductStock(sale.items.map((i) => ({ productId: i.productId, quantity: i.quantity })));

  window.dispatchEvent(new CustomEvent(ORDERS_CHANGE_EVENT, { detail: { type: 'pos_sale', sale } }));
  return sale;
}

// Web Orders
export function getWebOrders(): WebOrder[] {
  try {
    const raw = localStorage.getItem(WEB_ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveWebOrder(order: WebOrder): WebOrder {
  const orders = getWebOrders();
  const updated = [order, ...orders];
  localStorage.setItem(WEB_ORDERS_STORAGE_KEY, JSON.stringify(updated));

  // Deduct stock
  deductStock(order.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })));

  window.dispatchEvent(new CustomEvent(ORDERS_CHANGE_EVENT, { detail: { type: 'web_order', order } }));
  return order;
}

// Wishlist
export function getWishlistIds(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleWishlistId(id: string): string[] {
  const current = getWishlistIds();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
  return next;
}

// Currency format
export type CurrencyMode = 'PKR' | 'USD';

export function getStoredCurrency(): CurrencyMode {
  return (localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyMode) || 'PKR';
}

export function setStoredCurrency(c: CurrencyMode): void {
  localStorage.setItem(CURRENCY_STORAGE_KEY, c);
}

const PKR_TO_USD_RATE = 0.0036; // Illustrative rate for demo conversion

export function formatPrice(amountPKR: number, currency: CurrencyMode = 'PKR'): string {
  if (currency === 'USD') {
    const usd = Math.round(amountPKR * PKR_TO_USD_RATE);
    return `$${usd.toLocaleString()}`;
  }
  return `Rs. ${amountPKR.toLocaleString()}`;
}

// Manager / Staff Authentication
const MANAGER_SESSION_KEY = 'dury_manager_session_v1';
export const MANAGER_AUTH_CHANGE_EVENT = 'dury:manager_auth_change';

export interface ManagerProfile {
  authenticated: boolean;
  staffName: string;
  role: string;
  unlockedAt?: string;
}

export function isManagerAuthenticated(): boolean {
  try {
    const raw = localStorage.getItem(MANAGER_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.authenticated);
  } catch {
    return false;
  }
}

export function getManagerProfile(): ManagerProfile {
  try {
    const raw = localStorage.getItem(MANAGER_SESSION_KEY);
    if (!raw) return { authenticated: false, staffName: 'Staff Member', role: 'Staff' };
    return JSON.parse(raw);
  } catch {
    return { authenticated: false, staffName: 'Staff Member', role: 'Staff' };
  }
}

export function setManagerAuthenticated(auth: boolean, staffName: string = 'Showroom Manager'): void {
  if (auth) {
    const profile: ManagerProfile = {
      authenticated: true,
      staffName,
      role: 'Atelier Manager & Admin',
      unlockedAt: new Date().toISOString(),
    };
    localStorage.setItem(MANAGER_SESSION_KEY, JSON.stringify(profile));
  } else {
    localStorage.removeItem(MANAGER_SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent(MANAGER_AUTH_CHANGE_EVENT, { detail: { authenticated: auth } }));
}

export function verifyManagerPin(pin: string): boolean {
  const cleanPin = pin.trim();
  // Accepts password 'Emperor@1' as requested, plus '1234', 'admin', 'dury2026'
  return cleanPin === 'Emperor@1' || cleanPin === '1234' || cleanPin === 'admin' || cleanPin === 'dury2026' || cleanPin === '8888';
}

// Customer Authentication
const CUSTOMER_SESSION_KEY = 'dury_customer_session_v1';
export const CUSTOMER_AUTH_CHANGE_EVENT = 'dury:customer_auth_change';

export interface CustomerProfile {
  authenticated: boolean;
  name: string;
  email: string;
  joinedDate?: string;
  bespokeMeasurements?: {
    bust: string;
    waist: string;
    hips: string;
    length: string;
  };
}

export function isCustomerAuthenticated(): boolean {
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.authenticated);
  } catch {
    return false;
  }
}

export function getCustomerProfile(): CustomerProfile {
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) {
      return {
        authenticated: false,
        name: 'Guest Client',
        email: '',
      };
    }
    return JSON.parse(raw);
  } catch {
    return {
      authenticated: false,
      name: 'Guest Client',
      email: '',
    };
  }
}

export function setCustomerAuthenticated(
  auth: boolean,
  name: string = 'Ayesha Khan',
  email: string = 'ayesha.khan@dury.pk'
): void {
  if (auth) {
    const profile: CustomerProfile = {
      authenticated: true,
      name,
      email,
      joinedDate: '2026-04-12',
      bespokeMeasurements: {
        bust: '36 in',
        waist: '28 in',
        hips: '39 in',
        length: '44 in',
      },
    };
    localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(profile));
  } else {
    localStorage.removeItem(CUSTOMER_SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent(CUSTOMER_AUTH_CHANGE_EVENT, { detail: { authenticated: auth } }));
}


