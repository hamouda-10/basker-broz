import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChameleonHero } from './components/ChameleonHero';
import { CartDrawer, CartEntry, OrderRecord } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { BasketIcon } from './components/Icons';
import { Navbar } from './components/Navbar';
import { ProductQuickView } from './components/ProductQuickView';
import { StoreSection } from './components/StoreSection';
import { StorySection } from './components/StorySection';
import { GOVERNORATES, PRODUCTS, ProductItem, ProductVariant, formatEGP } from './data/products';

const CART_STORAGE_KEY = 'basker_brews_cart_v1';
const ORDERS_STORAGE_KEY = 'basker_brews_orders_v1';

function smoothstep01(p: number): number {
  const t = Math.max(0, Math.min(1, p));
  return t * t * (3 - 2 * t);
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

export default function App() {
  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const saved: { productId: string; variantId: string; qty: number }[] = JSON.parse(raw);
      return saved
        .map((s) => {
          const product = PRODUCTS.find((p) => p.id === s.productId);
          if (!product) return null;
          const variant = product.variants.find((v) => v.id === s.variantId) || product.variants[0];
          return { key: `${product.id}__${variant.id}`, product, variant, qty: Math.max(1, s.qty) };
        })
        .filter((x): x is CartEntry => x !== null);
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [selectedGovId, setSelectedGovId] = useState<string>(GOVERNORATES[0].id);
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartTab, setCartTab] = useState<'cart' | 'orders'>('cart');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [squashKey, setSquashKey] = useState(0);
  const [badgeKey, setBadgeKey] = useState(0);
  const [badgeIsNew, setBadgeIsNew] = useState(false);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  const basketTargetRef = useRef<HTMLDivElement>(null);
  const flyLayerRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Persist cart
  useEffect(() => {
    try {
      const compact = cart.map((c) => ({ productId: c.product.id, variantId: c.variant.id, qty: c.qty }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  // Persist orders
  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  // Navbar backdrop transition on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const cartCount = cart.reduce((sum, entry) => sum + entry.qty, 0);

  const incrementCartState = useCallback(
    (product: ProductItem, variant: ProductVariant, silent = false) => {
      setCart((prev) => {
        const hadItems = prev.length > 0;
        const key = `${product.id}__${variant.id}`;
        const existing = prev.find((e) => e.key === key);
        const next = existing
          ? prev.map((e) => (e.key === key ? { ...e, qty: e.qty + 1 } : e))
          : [...prev, { key, product, variant, qty: 1 }];
        setBadgeIsNew(!hadItems);
        setBadgeKey((k) => k + 1);
        setSquashKey((k) => k + 1);
        return next;
      });
      if (!silent) {
        showToast(`تمت إضافة ${product.name} (${variant.label}) — ${formatEGP(variant.priceEGP)}`);
      }
    },
    [showToast]
  );

  // Flying glass arc animation per Section 8 spec
  const handleAddHeroTea = useCallback(
    (productId: string, sourceEl: HTMLElement | null, glassCanvas: HTMLCanvasElement | null) => {
      const product = PRODUCTS.find((p) => p.id === productId);
      if (!product) return;
      const variant = product.variants[0];

      if (reducedMotion || !sourceEl || !basketTargetRef.current || !flyLayerRef.current || !glassCanvas) {
        incrementCartState(product, variant);
        return;
      }

      const startRect = sourceEl.getBoundingClientRect();
      const targetRect = basketTargetRef.current.getBoundingClientRect();
      const layer = flyLayerRef.current;

      const ax = startRect.left + startRect.width / 2;
      const ay = startRect.top + startRect.height / 2;
      const bx = targetRect.left + targetRect.width / 2;
      const by = targetRect.top + targetRect.height * 0.7;

      const dx = bx - ax;
      const iconH = Math.max(18, targetRect.height);
      const cp1x = ax + 0.1 * dx;
      const cp1y = ay + 0.8 * (by - ay);
      const cp2x = bx + 0.04 * dx;
      const cp2y = by - 4.2 * iconH;

      // Clone glass canvas for flight
      const flyCanvas = document.createElement('canvas');
      flyCanvas.width = glassCanvas.width;
      flyCanvas.height = glassCanvas.height;
      const fctx = flyCanvas.getContext('2d');
      fctx?.drawImage(glassCanvas, 0, 0);

      const glassW = startRect.width;
      const glassH = startRect.height;
      const endScale = (0.75 * iconH) / Math.max(1, glassH);

      flyCanvas.style.position = 'fixed';
      flyCanvas.style.left = '0px';
      flyCanvas.style.top = '0px';
      flyCanvas.style.width = `${glassW}px`;
      flyCanvas.style.height = `${glassH}px`;
      flyCanvas.style.pointerEvents = 'none';
      flyCanvas.style.zIndex = '60';
      flyCanvas.style.transformOrigin = 'center center';
      flyCanvas.style.willChange = 'transform, opacity';

      // Build 48 precomputed keyframe steps
      const steps = 48;
      const keyframes: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const t = 0.55 * smoothstep01(p) + 0.45 * p;
        const x = cubicBezier(ax, cp1x, cp2x, bx, t);
        const y = cubicBezier(ay, cp1y, cp2y, by, t);

        const shrinkP = smoothstep01((t - 0.42) / (1 - 0.42));
        const baseScale = 1 + (endScale - 1) * shrinkP;
        const arcPop = 1 + 0.3 * Math.sin(Math.PI * Math.min(1, t / 0.8));
        const scale = baseScale * arcPop;
        const tiltDeg = -14 * Math.sin(Math.PI * Math.min(1, t / 0.95));
        const opacity = p > 0.96 ? (1 - p) / 0.04 : 1;

        keyframes.push({
          transform: `translate3d(${x - glassW / 2}px, ${y - glassH / 2}px, 0) scale(${scale}) rotate(${tiltDeg}deg)`,
          opacity,
        });
      }

      layer.appendChild(flyCanvas);

      // Copy basket icon above the flying glass so it drops behind its rim
      const overlayBasket = document.createElement('div');
      overlayBasket.style.position = 'fixed';
      overlayBasket.style.left = `${targetRect.left}px`;
      overlayBasket.style.top = `${targetRect.top}px`;
      overlayBasket.style.width = `${targetRect.width}px`;
      overlayBasket.style.height = `${targetRect.height}px`;
      overlayBasket.style.pointerEvents = 'none';
      overlayBasket.style.zIndex = '61';
      overlayBasket.style.display = 'flex';
      overlayBasket.style.alignItems = 'center';
      overlayBasket.style.justifyContent = 'center';
      overlayBasket.innerHTML = basketTargetRef.current.innerHTML;
      overlayBasket.style.color = '#fff1de';
      layer.appendChild(overlayBasket);

      const anim = flyCanvas.animate(keyframes, {
        duration: 1150,
        easing: 'linear',
        fill: 'forwards',
      });

      anim.onfinish = () => {
        flyCanvas.remove();
        overlayBasket.remove();
        incrementCartState(product, variant);
      };
    },
    [incrementCartState, reducedMotion]
  );

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, qty: e.qty + delta } : e))
        .filter((e) => e.qty > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((e) => e.key !== key));
  };

  const handleOrderComplete = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode(null);
  };

  return (
    <div className="min-h-screen bg-[#fcf7f1] text-[#32100a]">
      {/* Fixed/Floating Navbar */}
      <Navbar
        cartCount={cartCount}
        ordersCount={orders.length}
        scrolled={scrolled}
        onOpenCart={() => {
          setCartTab('cart');
          setCartOpen(true);
        }}
        onOpenOrders={() => {
          setCartTab('orders');
          setCartOpen(true);
        }}
        basketTargetRef={basketTargetRef}
        squashKey={squashKey}
        badgeKey={badgeKey}
        badgeIsNew={badgeIsNew}
      />

      {/* Main Content */}
      <main>
        <ChameleonHero onAddHeroTea={handleAddHeroTea} reducedMotion={reducedMotion} />
        <StoreSection
          onAddToCart={(product, variant) => incrementCartState(product, variant)}
          onQuickView={(product) => setQuickViewProduct(product)}
        />
        <StorySection />
      </main>

      <Footer />

      {/* Flying Glass Layer */}
      <div ref={flyLayerRef} aria-hidden="true" className="fixed inset-0 pointer-events-none z-[60]" />

      {/* Quick View Modal */}
      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(product, variant) => incrementCartState(product, variant)}
      />

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        initialTab={cartTab}
        onClose={() => setCartOpen(false)}
        items={cart}
        orders={orders}
        selectedGovId={selectedGovId}
        onChangeGov={setSelectedGovId}
        promoCode={promoCode}
        onApplyPromo={setPromoCode}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onStartCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* Multi-step Egyptian Checkout Modal */}
      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        selectedGovId={selectedGovId}
        onChangeGov={setSelectedGovId}
        promoCode={promoCode}
        onOrderComplete={handleOrderComplete}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[80] px-5 py-3 rounded-2xl bg-[#32100a] text-[#fff1de] text-[14px] font-bold shadow-[0_12px_30px_rgba(50,16,10,0.22)] animate-modal-in flex items-center gap-3 max-w-[90vw]"
        >
          <BasketIcon className="w-4 h-auto text-[#fff1de] shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
