export const GEAR_CART_STORAGE_KEY = "trekcamp_gear_order_cart";
export const GEAR_CART_EVENT = "trekcamp:gear-cart-updated";

function sanitizeCart(raw) {
  if (!raw || typeof raw !== "object") return {};
  const clean = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!val || typeof val !== "object") continue;
    const gearId = Number(val.gearId);
    const variantId = Number(val.variantId ?? key);
    const quantity = Number(val.quantity);
    if (gearId > 0 && variantId > 0 && quantity > 0) {
      clean[String(variantId)] = { gearId, variantId, quantity };
    }
  }
  return clean;
}

export function readGearCart() {
  try {
    // Also purge any legacy cart items in localStorage missing variantId
    try {
      const legacyLocal = localStorage.getItem(GEAR_CART_STORAGE_KEY);
      if (legacyLocal) {
        const cleanedLocal = sanitizeCart(JSON.parse(legacyLocal));
        if (Object.keys(cleanedLocal).length === 0) {
          localStorage.removeItem(GEAR_CART_STORAGE_KEY);
        }
      }
    } catch {
      // ignore localStorage errors
    }

    const raw = sessionStorage.getItem(GEAR_CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const cleaned = sanitizeCart(parsed);
    if (Object.keys(cleaned).length !== Object.keys(parsed || {}).length) {
      sessionStorage.setItem(GEAR_CART_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function writeGearCart(cartMap) {
  const cleaned = sanitizeCart(cartMap);
  try {
    sessionStorage.setItem(GEAR_CART_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(GEAR_CART_EVENT));
}

export function addGearToCart(gearId, variantId, quantity = 1, maxStock = Infinity) {
  const gId = Number(gearId);
  const vId = Number(variantId);
  if (!(gId > 0 && vId > 0)) return readGearCart();

  const current = readGearCart();
  const key = String(vId);
  const prevQty = Number(current[key]?.quantity || 0);
  const nextQty = Math.min(prevQty + Math.max(1, Number(quantity || 1)), Math.max(1, Number(maxStock || 1)));
  const next = {
    ...current,
    [key]: { gearId: gId, variantId: vId, quantity: nextQty },
  };
  writeGearCart(next);
  return next;
}

export function getGearCartCount() {
  const cart = readGearCart();
  return Object.values(cart).reduce((sum, item) => sum + (Number(item?.quantity) > 0 ? Number(item.quantity) : 0), 0);
}

export function clearGearCart() {
  writeGearCart({});
}
