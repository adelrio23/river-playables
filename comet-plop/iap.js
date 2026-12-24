// ---------------------------------------------------------------------------
// Comet Plop StoreKit 2 IAP Wrapper
//  * Native iOS: calls StoreKitPlugin.swift via window.Capacitor.Plugins.StoreKit
//  * Web / Playwright QA: clean preview fallback with exact catalog & prices
// ---------------------------------------------------------------------------

export const IAP_PRODUCTS = [
  {
    id: 'com.riverdevelopment.cometplop.starter_pack',
    type: 'non_consumable',
    name: 'Starter Pack',
    badge: 'BEST VALUE',
    description: 'Remove Ads + exclusive skin + 500 coins.',
    fallbackPrice: '$2.99',
    grant: { coins: 500, adsRemoved: true, starterPack: true, skin: 'celestial' },
  },
  {
    id: 'com.riverdevelopment.cometplop.remove_ads',
    type: 'non_consumable',
    name: 'Remove Ads',
    badge: 'FOREVER',
    description: 'Permanently removes all interstitial ads.',
    fallbackPrice: '$3.99',
    grant: { adsRemoved: true },
  },
  {
    id: 'com.riverdevelopment.cometplop.coins_small',
    type: 'consumable',
    name: 'Stardust Pouch',
    badge: '',
    description: '350 Stardust Coins for boosts and revives.',
    fallbackPrice: '$0.99',
    grant: { coins: 350 },
  },
  {
    id: 'com.riverdevelopment.cometplop.coins_medium',
    type: 'consumable',
    name: 'Nebula Crate',
    badge: 'POPULAR',
    description: '1,300 Stardust Coins for boosts, skins and revives.',
    fallbackPrice: '$2.99',
    grant: { coins: 1300 },
  },
  {
    id: 'com.riverdevelopment.cometplop.coins_large',
    type: 'consumable',
    name: 'Supernova Vault',
    badge: 'VAULT',
    description: '3,800 Stardust Coins for boosts, skins and revives.',
    fallbackPrice: '$6.99',
    grant: { coins: 3800 },
  },
];

const getNativePlugin = () => {
  try {
    const c = window.Capacitor;
    if (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.StoreKit) {
      return c.Plugins.StoreKit;
    }
  } catch {}
  return null;
};

class IAPManager {
  constructor() {
    this.prices = new Map(IAP_PRODUCTS.map((p) => [p.id, p.fallbackPrice]));
    this.entitlementListeners = [];
    this.initialized = false;
  }

  onEntitlement(fn) {
    this.entitlementListeners.push(fn);
  }

  getDisplayPrice(productId) {
    return this.prices.get(productId) || '$0.99';
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    const plugin = getNativePlugin();
    if (!plugin) return;

    try {
      const ids = IAP_PRODUCTS.map((p) => p.id);
      const res = await plugin.getProducts({ productIds: ids });
      if (res && Array.isArray(res.products)) {
        for (const p of res.products) {
          if (p.id && p.displayPrice) this.prices.set(p.id, p.displayPrice);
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
    const prod = IAP_PRODUCTS.find((p) => p.id === productId);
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

    // Web / Playwright QA preview fallback
    await new Promise((r) => setTimeout(r, 180));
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
