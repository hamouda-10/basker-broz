import React, { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  GOVERNORATES,
  PROMO_CODES,
  ProductItem,
  ProductVariant,
  formatEGP,
} from '../data/products';

export interface CartEntry {
  key: string;
  product: ProductItem;
  variant: ProductVariant;
  qty: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorate: string;
  area: string;
  address: string;
  paymentMethodLabel: string;
  paymentDetail: string;
  statusLabel: string;
  items: { name: string; variantLabel: string; qty: number; priceEGP: number }[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
}

interface CartDrawerProps {
  open: boolean;
  initialTab?: 'cart' | 'orders';
  onClose: () => void;
  items: CartEntry[];
  orders: OrderRecord[];
  selectedGovId: string;
  onChangeGov: (govId: string) => void;
  promoCode: string | null;
  onApplyPromo: (code: string | null) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onStartCheckout: () => void;
}

export function CartDrawer({
  open,
  initialTab = 'cart',
  onClose,
  items,
  orders,
  selectedGovId,
  onChangeGov,
  promoCode,
  onApplyPromo,
  onUpdateQty,
  onRemoveItem,
  onStartCheckout,
}: CartDrawerProps) {
  const [tab, setTab] = useState<'cart' | 'orders'>(initialTab);
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, entry) => sum + entry.variant.priceEGP * entry.qty, 0);
  const promoInfo = promoCode ? PROMO_CODES[promoCode] : null;
  const discount =
    promoInfo && promoInfo.type === 'percent' ? Math.round((subtotal * promoInfo.value) / 100) : 0;

  const gov = GOVERNORATES.find((g) => g.id === selectedGovId) || GOVERNORATES[0];
  const freeShippingReached = subtotal - discount >= FREE_SHIPPING_THRESHOLD;
  const shippingFee =
    items.length === 0 || freeShippingReached || (promoInfo && promoInfo.type === 'shipping')
      ? 0
      : gov.feeEGP;
  const total = Math.max(0, subtotal - discount + shippingFee);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - (subtotal - discount));
  const progressPct = Math.min(100, ((subtotal - discount) / FREE_SHIPPING_THRESHOLD) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    const arabicMatch = promoInput.trim();
    const matchKey = PROMO_CODES[cleaned] ? cleaned : PROMO_CODES[arabicMatch] ? arabicMatch : null;
    if (!matchKey) {
      setPromoError('كود الخصم غير صحيح. جرّب: BASKER10 أو FREE');
      return;
    }
    setPromoError('');
    onApplyPromo(matchKey);
    setPromoInput('');
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex justify-end bg-[#32100a]/40 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="سلة التسوق"
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-rtl w-full max-w-[440px] h-full bg-[#fcf7f1] shadow-[16px_0_48px_rgba(50,16,10,0.18)] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#32100a]/10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTab('cart')}
              className={`font-ruqaa font-bold text-[26px] leading-none cursor-pointer transition-colors ${
                tab === 'cart' ? 'text-[#32100a]' : 'text-[#32100a]/40 hover:text-[#32100a]/70'
              }`}
            >
              سلتي
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`font-ruqaa font-bold text-[24px] leading-none cursor-pointer transition-colors ${
                tab === 'orders' ? 'text-[#32100a]' : 'text-[#32100a]/40 hover:text-[#32100a]/70'
              }`}
            >
              طلباتي ({orders.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق السلة"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#32100a] hover:bg-[#32100a]/8 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'cart' ? (
          <>
            {/* Free shipping indicator */}
            {items.length > 0 && (
              <div className="px-6 py-3.5 bg-[#f4ebe0]/75 border-b border-[#32100a]/8">
                <div className="flex items-center justify-between text-[13px] font-medium text-[#32100a] mb-2">
                  {freeShippingReached ? (
                    <span>حصلت على توصيل مبرد مجاني داخل مصر</span>
                  ) : (
                    <span>
                      أضف <strong className="tabular-nums">{formatEGP(remainingForFree)}</strong> للحصول على توصيل مجاني
                    </span>
                  )}
                  <span className="tabular-nums text-[#684237]">{Math.round(progressPct)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#32100a]/12 overflow-hidden">
                  <div
                    className="h-full bg-[#d45022] rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-12 h-12 text-[#32100a]/25 mb-4" />
                  <p className="font-ruqaa text-[28px] text-[#32100a] mb-1">السلة فارغة حالياً</p>
                  <p className="text-[14px] text-[#684237] max-w-[240px] mb-6 leading-relaxed">
                    اختر نكهتك المفضلة من الشاي المثلج المنقوع على البارد لتبدأ طلبك.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-basker-primary px-6 py-2.5 rounded-xl font-bold text-[14px] cursor-pointer"
                  >
                    تصفح المنتجات
                  </button>
                </div>
              ) : (
                items.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex gap-3.5 pb-4 border-b border-[#32100a]/8 last:border-b-0"
                  >
                    <div
                      className="w-[78px] h-[78px] rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: entry.product.backdrop }}
                    >
                      {entry.product.image ? (
                        <img
                          src={entry.product.image}
                          alt={entry.product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-ruqaa font-bold text-[15px] text-center px-1" style={{ color: entry.product.labelColor }}>
                          {entry.product.glassLine1}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-ruqaa font-bold text-[20px] leading-tight text-[#32100a]">
                            {entry.product.name}
                          </h4>
                          <p className="text-[12.5px] text-[#684237] mt-0.5">
                            {entry.variant.label} · {formatEGP(entry.variant.priceEGP)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.key)}
                          aria-label={`حذف ${entry.product.name}`}
                          className="text-[#684237] hover:text-[#d45022] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center gap-2 bg-[#f4ebe0] rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, -1)}
                            aria-label="تقليل الكمية"
                            className="w-7 h-7 rounded-md bg-white/80 hover:bg-white flex items-center justify-center text-[#32100a] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[22px] text-center font-bold text-[14px] tabular-nums">
                            {entry.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, 1)}
                            aria-label="زيادة الكمية"
                            className="w-7 h-7 rounded-md bg-white/80 hover:bg-white flex items-center justify-center text-[#32100a] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-extrabold text-[15px] text-[#32100a] tabular-nums">
                          {formatEGP(entry.variant.priceEGP * entry.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {items.length > 0 && (
              <div className="px-6 py-5 bg-white border-t border-[#32100a]/10 space-y-4">
                {/* Governorate */}
                <div>
                  <label htmlFor="cart-gov" className="block text-[12px] font-bold text-[#684237] mb-1.5">
                    محافظة التوصيل
                  </label>
                  <select
                    id="cart-gov"
                    value={selectedGovId}
                    onChange={(e) => onChangeGov(e.target.value)}
                    className="w-full h-[40px] px-3 rounded-xl bg-[#fcf7f1] border border-[#32100a]/12 text-[14px] text-[#32100a] font-medium"
                  >
                    {GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({freeShippingReached ? 'مجاني' : formatEGP(g.feeEGP)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Promo code */}
                {promoCode ? (
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#f4ebe0] text-[13px] font-bold text-[#32100a]">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#d45022]" />
                      كود {promoCode}: {PROMO_CODES[promoCode]?.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPromo(null)}
                      className="text-[#684237] hover:text-[#32100a] text-[12px] cursor-pointer"
                    >
                      إزالة
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromoSubmit} className="space-y-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="كود الخصم (مثال: BASKER10)"
                        className="flex-1 h-[38px] px-3 rounded-xl bg-[#fcf7f1] border border-[#32100a]/12 text-[13px] text-[#32100a]"
                      />
                      <button
                        type="submit"
                        className="px-4 h-[38px] rounded-xl bg-[#32100a] text-[#fff1de] text-[13px] font-bold cursor-pointer hover:bg-[#491b12] transition-colors"
                      >
                        تطبيق
                      </button>
                    </div>
                    {promoError && <p className="text-[12px] text-[#b42318]">{promoError}</p>}
                  </form>
                )}

                {/* Breakdown */}
                <div className="space-y-1.5 text-[14px] pt-1">
                  <div className="flex justify-between text-[#684237]">
                    <span>المجموع الفرعي</span>
                    <span className="tabular-nums">{formatEGP(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#1f6a3f] font-medium">
                      <span>الخصم</span>
                      <span className="tabular-nums">-{formatEGP(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#684237]">
                    <span>التوصيل المبرد</span>
                    <span className="tabular-nums">{shippingFee === 0 ? 'مجاني' : formatEGP(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-[18px] font-extrabold text-[#32100a] pt-2 border-t border-[#32100a]/10">
                    <span>الإجمالي</span>
                    <span className="tabular-nums">{formatEGP(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onStartCheckout}
                  className="btn-basker-primary w-full h-[50px] rounded-[16px] font-bold text-[16px] cursor-pointer"
                >
                  إتمام الطلب والدفع ({formatEGP(total)})
                </button>
              </div>
            )}
          </>
        ) : (
          /* Past Orders Tab */
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {orders.length === 0 ? (
              <div className="py-20 text-center">
                <p className="font-ruqaa text-[26px] text-[#32100a] mb-2">لا توجد طلبات سابقة</p>
                <p className="text-[14px] text-[#684237]">
                  ستظهر جميع طلباتك المؤكدة وإيصالات الدفع هنا لمتابعتها بسهولة.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-2xl bg-white border border-[#32100a]/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[14px] text-[#32100a] tabular-nums" dir="ltr">
                      #{order.id}
                    </span>
                    <span className="text-[12px] font-bold text-[#1f6a3f]">{order.statusLabel}</span>
                  </div>
                  <div className="text-[12.5px] text-[#684237]">
                    {order.createdAt} · {order.paymentMethodLabel}
                  </div>
                  <ul className="text-[13px] text-[#32100a]/85 space-y-1 pt-2 border-t border-[#32100a]/8">
                    {order.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          {it.qty}× {it.name} ({it.variantLabel})
                        </span>
                        <span className="tabular-nums shrink-0">{formatEGP(it.priceEGP * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-between font-extrabold text-[14px] text-[#32100a] pt-2 border-t border-[#32100a]/8">
                    <span>الإجمالي المدفوع</span>
                    <span className="tabular-nums">{formatEGP(order.total)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
