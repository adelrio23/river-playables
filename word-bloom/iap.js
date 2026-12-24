// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Native Swift StoreKit 2 IAP Manager
//  * Product IDs namespaced under com.riverdevelopment.wordbloom
//  * Supports getProducts, purchase, restorePurchases, and getEntitlements
// ---------------------------------------------------------------------------

export const BUNDLE_ID = 'com.riverdevelopment.wordbloom';

export const IAP_PRODUCTS = [
  {
    id: `${BUNDLE_ID}.starter_pack`,
    title: 'Garden Starter Pack',
    subtitle: 'Remove Ads + Moonlit Wisteria + 500 Dewdrops',
    badge: 'BEST VALUE',
    price: '$2.99',
    type: 'non-consumable',
  },
  {
    id: `${BUNDLE_ID}.remove_ads`,
    title: 'Remove Ads',
    subtitle: 'No interstitial ads forever (opt-in rewards stay)',
    badge: 'PEACEFUL',
    price: '$3.99',
    type: 'non-consumable',
  },
  {
    id: `${BUNDLE_ID}.coins_small`,
    title: 'Dewdrop Pouch',
    subtitle: '350 Golden Dewdrops',
    badge: '',
    price: '$0.99',
    type: 'consumable',
  },
  {
    id: `${BUNDLE_ID}.coins_medium`,
    title: 'Garden Basket',
    subtitle: '1,300 Golden Dewdrops',
    badge: 'POPULAR',
    price: '$2.99',
    type: 'consumable',
  },
  {
    id: `${BUNDLE_ID}.coins_large`,
    title: 'Solstice Vault',
    subtitle: '3,800 Golden Dewdrops',
    badge: 'MAX BONUS',
    price: '$6.99',
    type: 'consumable',
  },
];

function getNativePlugin() {
  try {
    const c = typeof window !== 'undefined' ? window.Capacitor : null;
    if (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.StoreKit) {
      return c.Plugins.StoreKit;
    }
  } catch {}
  return null;
}

class IAPManager {
  constructor() {
    this.products = IAP_PRODUCTS.map((p) => ({ ...p }));
    this.entitlementListeners = [];
  }

  onEntitlements(fn) {
    this.entitlementListeners.push(fn);
  }

  getCatalog() {
    return this.products;
  }

  async init() {
    const plugin = getNativePlugin();
    if (!plugin) return;

    try {
      const res = await plugin.getProducts({ productIds: IAP_PRODUCTS.map((p) => p.id) });
      if (res && Array.isArray(res.products)) {
        for (const np of res.products) {
          const local = this.products.find((p) => p.id === np.id);
          if (local && np.displayPrice) local.price = np.displayPrice;
        }
      }
    } catch {}

    try {
      const ent = await plugin.getEntitlements();
      if (ent && Array.isArray(ent.productIds) && ent.productIds.length > 0) {
        this.entitlementListeners.forEach((fn) => fn(ent.productIds));
      }
    } catch {}

    try {
      if (plugin.addListener) {
        plugin.addListener('transactionUpdate', (data) => {
          if (data && data.productId) {
            this.entitlementListeners.forEach((fn) => fn([data.productId]));
          }
        });
      }
    } catch {}
  }

  async purchase(productId) {
    const prod = this.products.find((p) => p.id === productId);
    if (!prod) return { status: 'error', message: 'Unknown product' };

    const plugin = getNativePlugin();
    if (plugin) {
      try {
        const res = await plugin.purchase({ productId });
        if (res && res.status === 'purchased') {
          return { status: 'purchased', product: prod };
        }
        return { status: (res && res.status) || 'cancelled' };
      } catch (e) {
        return { status: 'error', message: e && e.message ? e.message : 'Purchase failed' };
      }
    }

    // Web / Playwright preview fallback
    await new Promise((r) => setTimeout(r, 150));
    return { status: 'purchased', product: prod, preview: true };
  }

  async restorePurchases() {
    const plugin = getNativePlugin();
    if (plugin) {
      try {
        const res = await plugin.restorePurchases();
        const ids = (res && Array.isArray(res.productIds)) ? res.productIds : [];
        if (ids.length > 0) {
          this.entitlementListeners.forEach((fn) => fn(ids));
        }
        return { status: 'restored', productIds: ids };
      } catch (e) {
        return { status: 'error', message: e && e.message ? e.message : 'Restore failed' };
      }
    }
    return { status: 'restored', productIds: [], preview: true };
  }
}

export const iap = new IAPManager();
