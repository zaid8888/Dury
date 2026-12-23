const CURRENCY_STORAGE_KEY = 'dury_currency_preference_v1';
const WISHLIST_STORAGE_KEY = 'dury_wishlist_ids_v1';

// Wishlist
export function getWishlistIds(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const ids:unknown=raw?JSON.parse(raw):[]
    return Array.isArray(ids)?ids.filter(id=>typeof id==='string'):[]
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
  try{return localStorage.getItem(CURRENCY_STORAGE_KEY)==='USD'?'USD':'PKR'}catch{return 'PKR'}
}

export function setStoredCurrency(c: CurrencyMode): void {
  try{localStorage.setItem(CURRENCY_STORAGE_KEY,c)}catch{/* Keep the selection for this visit. */}
}

const PKR_TO_USD_RATE = 0.0036; // Illustrative rate for demo conversion

export function formatPrice(amountPKR: number, currency: CurrencyMode = 'PKR'): string {
  if (currency === 'USD') {
    const usd = Math.round(amountPKR * PKR_TO_USD_RATE);
    return `$${usd.toLocaleString()}`;
  }
  return `Rs. ${amountPKR.toLocaleString()}`;
}
