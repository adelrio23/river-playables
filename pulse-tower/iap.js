// ---------------------------------------------------------------------------
// Stack Pulse: Tower Drop — StoreKit 2 IAP Wrapper
//  * Native iOS: StoreKitPlugin.swift via window.Capacitor.Plugins.StoreKit
//  * Web / Playwright QA: preview fallback with exact catalog & USD prices
//  * All IAP descriptions strictly <= 55 characters for App Store Connect.
// ---------------------------------------------------------------------------

export const IAP_PRODUCTS = [
  {
    id: 'com.riverdevelopment.stackpulse.starter_pack',
    type: 'non_consumable',
    name: 'Pulse Starter Pack',
    badge: 'BEST VALUE',
    description: 'Remove Ads + exclusive Nebula Royale skin + 500 Coins.',
    fallbackPrice: '$2.99',
    art: 'starter',
    grant: { coins: 500, adsRemoved: true, exclusiveSkin: 'nebula', starterPack: true },
  },
  {
    id: 'com.riverdevelopment.stackpulse.remove_ads',
    type: 'non_consumable',
    name: 'Remove Ads',
    badge: 'FOREVER',
    description: 'Permanently removes all interstitial ads.',
    fallbackPrice: '$3.99',
    art: 'noads',
    grant: { adsRemoved: true },
  },
  {
    id: 'com.riverdevelopment.stackpulse.coins_small',
    type: 'consumable',
    name: 'Prism Pouch',
    badge: '',
    description: '350 Pulse Coins for power-ups, skins and revives.',
    fallbackPrice: '$0.99',
    art: 'pouch',
    grant: { coins: 350 },
  },
  {
    id: 'com.riverdevelopment.stackpulse.coins_medium',
    type: 'consumable',
    name: 'Aurora Chest',
    badge: 'POPULAR',
    description: '1,300 Pulse Coins for power-ups, skins and revives.',
    fallbackPrice: '$2.99',
    art: 'chest',
    grant: { coins: 1300 },
  },
  {
    id: 'com.riverdevelopment.stackpulse.coins_large',
    type: 'consumable',
    name: 'Nebula Vault',
    badge: 'VAULT',
    description: '3,800 Pulse Coins for power-ups, skins and revives.',
    fallbackPrice: '$6.99',
    art: 'vault',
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
      const res = await plugin.getProducts({ productIds: IAP_PRODUCTS.map((p) => p.id) });
      if (res && Array.isArray(res.products)) {
        for (const p of res.products) {
          if (p.id && p.displayPrice) this.prices.set(p.id, p.displayPrice);
        }
      }
    } catch {}

    try {
      const ent = await plugin.getEntitlements();
      if (ent && Array.isArray(ent.productIds) && ent.productIds.length) {
        this._emitEntitlements(ent.productIds);
      }
    } catch {}

    try {
      plugin.addListener('transactionUpdate', (tx) => {
        if (tx && tx.productId) this._emitEntitlements([tx.productId]);
      });
    } catch {}
  }

  _emitEntitlements(productIds) {
    for (const id of productIds) {
      const prod = IAP_PRODUCTS.find((p) => p.id === id);
      if (prod) this.entitlementListeners.forEach((fn) => fn(prod));
    }
  }

  async purchase(productId) {
    const prod = IAP_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return { status: 'error', message: 'Unknown product' };

    const plugin = getNativePlugin();
    if (!plugin) {
      return { status: 'purchased', product: prod, preview: true };
    }
    try {
      const res = await plugin.purchase({ productId });
      if (res && res.status === 'purchased') {
        return { status: 'purchased', product: prod, transactionId: res.transactionId };
      }
      return { status: res?.status || 'cancelled', product: prod };
    } catch (e) {
      return { status: 'error', message: e?.message || 'Purchase failed' };
    }
  }

  async restorePurchases(localOwnedIds = []) {
    const plugin = getNativePlugin();
    if (!plugin) {
      return { status: 'restored', productIds: [...localOwnedIds], preview: true };
    }
    try {
      const res = await plugin.restorePurchases();
      const ids = Array.isArray(res?.productIds) ? res.productIds : [];
      if (ids.length) this._emitEntitlements(ids);
      return { status: 'restored', productIds: ids };
    } catch (e) {
      return { status: 'error', message: e?.message || 'Restore failed' };
    }
  }
}

export const iap = new IAPManager();
