(function (global) {
  'use strict';

  const FREE_LIMITS = {
    maxMedia: 1,
    maxUserPresets: 2,
  };

  const PRO_LIMITS = {
    maxMedia: Infinity,
    maxUserPresets: 48,
  };

  const PLANS = {
    monthly: {
      id: 'monthly',
      skuId: 'atelier_studio_pro_monthly',
      name: 'Monthly',
      price: '$2.99',
      period: '/ mo',
      billingNote: 'Cancel anytime',
      badge: null,
    },
    annual: {
      id: 'annual',
      skuId: 'atelier_studio_pro_yearly',
      name: 'Annual',
      price: '$19.99',
      period: '/ yr',
      billingNote: '$1.67 / mo billed annually',
      badge: 'Save 44%',
    },
    lifetime: {
      id: 'lifetime',
      skuId: 'atelier_studio_pro_lifetime',
      name: 'Lifetime',
      price: '$29.99',
      period: 'one-time',
      billingNote: 'Pay once, own forever',
      badge: 'Best Value',
    },
    trial: {
      id: 'trial',
      skuId: 'atelier_studio_pro_yearly',
      name: '7-Day Free Trial',
      price: '$0',
      period: '7 days',
      billingNote: 'Then $19.99/yr or cancel anytime',
      badge: 'Try Free',
    },
  };

  const STORE_PLATFORMS = new Set([
    'tizen',
    'webos',
    'roku',
    'fire-tv',
    'android-tv',
    'tvos',
  ]);

  function detectPlatform() {
    const win = typeof window !== 'undefined' ? window : null;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    const ua = (nav && nav.userAgent ? nav.userAgent : '').toLowerCase();
    const hasNativeBridge = Boolean(
      win && win.AtelierNativeBilling && typeof win.AtelierNativeBilling.purchase === 'function'
    );

    if (win && win.tizen) {
      return { platform: 'tizen', billingChannel: 'samsung-checkout', hasNativeBridge };
    }
    if (win && win.webOS) {
      return { platform: 'webos', billingChannel: 'lg-content-store', hasNativeBridge };
    }
    if (ua.includes('roku')) {
      return { platform: 'roku', billingChannel: 'roku-pay', hasNativeBridge };
    }
    if (ua.includes('aft') || ua.includes('amazon') || ua.includes('firetv')) {
      return { platform: 'fire-tv', billingChannel: 'amazon-iap', hasNativeBridge };
    }
    if (ua.includes('android') || ua.includes('googletv') || ua.includes('bravia') || ua.includes('shield')) {
      return { platform: 'android-tv', billingChannel: 'google-play-billing', hasNativeBridge };
    }
    if (ua.includes('appletv') || ua.includes('tvos')) {
      return { platform: 'tvos', billingChannel: 'apple-storekit', hasNativeBridge };
    }
    return { platform: 'web', billingChannel: 'web-qr', hasNativeBridge };
  }

  function isStoreChannel() {
    const info = detectPlatform();
    return Boolean(info.hasNativeBridge || STORE_PLATFORMS.has(info.platform));
  }

  async function fetchSubscription() {
    if (typeof fetch !== 'function') {
      throw new Error('fetch is not available in this environment');
    }
    const res = await fetch('/api/subscription', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch subscription: ${res.status}`);
    }
    return res.json();
  }

  async function activatePlan(planType, licenseCode) {
    const win = typeof window !== 'undefined' ? window : null;
    if (
      !licenseCode &&
      win &&
      win.AtelierNativeBilling &&
      typeof win.AtelierNativeBilling.purchase === 'function'
    ) {
      return win.AtelierNativeBilling.purchase(planType);
    }

    if (typeof fetch !== 'function') {
      throw new Error('fetch is not available in this environment');
    }

    const action = planType === 'trial'
      ? 'start_trial'
      : licenseCode
        ? 'redeem'
        : 'purchase';

    const payload = { action, planType };
    if (licenseCode) payload.code = licenseCode;

    const res = await fetch('/api/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Failed to activate plan: ${res.status}`);
    }
    return res.json();
  }

  async function redeemCode(code) {
    if (typeof fetch !== 'function') {
      throw new Error('fetch is not available in this environment');
    }
    const res = await fetch('/api/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action: 'redeem', code }),
    });
    if (!res.ok) {
      throw new Error(`Failed to redeem code: ${res.status}`);
    }
    return res.json();
  }

  async function restorePurchases() {
    const win = typeof window !== 'undefined' ? window : null;
    if (
      win &&
      win.AtelierNativeBilling &&
      typeof win.AtelierNativeBilling.restore === 'function'
    ) {
      return win.AtelierNativeBilling.restore();
    }

    if (typeof fetch !== 'function') {
      throw new Error('fetch is not available in this environment');
    }

    const res = await fetch('/api/subscription/restore', {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Failed to restore purchases: ${res.status}`);
    }
    return res.json();
  }

  async function resetToFree() {
    if (typeof window !== 'undefined') {
      const loc = window.location || {};
      const host = String(loc.hostname || '').toLowerCase();
      const search = String(loc.search || '');
      const isLocal = host === 'localhost' || host === '127.0.0.1';
      const hasQaFlag = /(?:^|[?&])qa=1(?:&|$)/.test(search);
      if (!isLocal && !hasQaFlag) {
        throw new Error('resetToFree is only allowed on localhost or with ?qa=1');
      }
    }
    if (typeof fetch !== 'function') {
      throw new Error('fetch is not available in this environment');
    }
    const res = await fetch('/api/subscription/reset', {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Failed to reset subscription: ${res.status}`);
    }
    return res.json();
  }

  const api = {
    FREE_LIMITS,
    PRO_LIMITS,
    PLANS,
    detectPlatform,
    isStoreChannel,
    fetchSubscription,
    activatePlan,
    redeemCode,
    restorePurchases,
    resetToFree,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.AtelierBilling = api;
})(typeof window !== 'undefined' ? window : globalThis);
