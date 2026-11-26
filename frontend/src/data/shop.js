// Dokan er niyom (nam, GST, low stock, expiry din). Bodlate chaile ekhane value bodlao.

export const DEFAULT_RULES = {
  pharmacyName: "Smart Pharmacy",
  tagline: "Inventory & Expiry Alert System",
  gstRate: 18, // %
  lowStockLimit: 20, // quantity eta theke kom hole "Low Stock"
  expiryDays: 30, // eto diner moddhe expire hole "Expiring Soon"
  footer1: "Thank You! Visit Again.",
  footer2: "Smart Pharmacy — Your Health, Our Priority",
};

export const PAGES = ["Dashboard", "Inventory", "Billing", "Reports", "Settings"];

export const loadRules = () => DEFAULT_RULES;