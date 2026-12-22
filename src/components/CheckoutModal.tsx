import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Printer,
  Smartphone,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  GOVERNORATES,
  PROMO_CODES,
  formatEGP,
} from '../data/products';
import { CartEntry, OrderRecord } from './CartDrawer';

type PaymentMethodId = 'instapay' | 'wallet' | 'fawry' | 'card' | 'cod';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartEntry[];
  selectedGovId: string;
  onChangeGov: (govId: string) => void;
  promoCode: string | null;
  onOrderComplete: (order: OrderRecord) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'instapay',
    title: 'إنستا باي (InstaPay)',
    subtitle: 'تحويل فوري بالجنيه المصري بدون رسوم',
    icon: Smartphone,
  },
  {
    id: 'wallet',
    title: 'المحافظ الإلكترونية',
    subtitle: 'فودافون كاش · أورنج · اتصالات · وي باي',
    icon: Wallet,
  },
  {
    id: 'fawry',
    title: 'فوري باي (Fawry Pay)',
    subtitle: 'ادفع بكود مرجعي في أقرب منفذ فوري',
    icon: Store,
  },
  {
    id: 'card',
    title: 'بطاقة بنكية أو ميزة',
    subtitle: 'Meeza · Visa · Mastercard',
    icon: CreditCard,
  },
  {
    id: 'cod',
    title: 'الدفع عند الاستلام',
    subtitle: 'نقداً أو بماكينة الدفع مع المندوب',
    icon: Banknote,
  },
];

export function CheckoutModal({
  open,
  onClose,
  items,
  selectedGovId,
  onChangeGov,
  promoCode,
  onOrderComplete,
}: CheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Delivery info
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Step 2: Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [walletProvider, setWalletProvider] = useState('فودافون كاش');
  const [walletSender, setWalletSender] = useState('');
  const [instaRef, setInstaRef] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 3: Confirmation
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const fawryRefCode = useMemo(() => {
    const a = Math.floor(1000 + Math.random() * 9000);
    const b = Math.floor(1000 + Math.random() * 9000);
    return `928-${a}-${b}`;
  }, [open]);

  if (!open) return null;

  const subtotal = items.reduce((s, e) => s + e.variant.priceEGP * e.qty, 0);
  const promoInfo = promoCode ? PROMO_CODES[promoCode] : null;
  const discount =
    promoInfo && promoInfo.type === 'percent' ? Math.round((subtotal * promoInfo.value) / 100) : 0;
  const gov = GOVERNORATES.find((g) => g.id === selectedGovId) || GOVERNORATES[0];
  const freeShipping = subtotal - discount >= FREE_SHIPPING_THRESHOLD;
  const shippingFee =
    items.length === 0 || freeShipping || (promoInfo && promoInfo.type === 'shipping') ? 0 : gov.feeEGP;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = phone.replace(/\s+/g, '');
    if (name.trim().length < 3) {
      setFormError('يرجى إدخال الاسم بالكامل.');
      return;
    }
    if (!/^01[0125][0-9]{8}$/.test(cleanedPhone)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01).');
      return;
    }
    if (!area.trim() || !address.trim()) {
      setFormError('يرجى إدخال المنطقة والعنوان التفصيلي للتوصيل.');
      return;
    }
    setFormError('');
    setStep(2);
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (paymentMethod === 'wallet' && !/^01[0125][0-9]{8}$/.test(walletSender.replace(/\s+/g, ''))) {
      setFormError('يرجى إدخال رقم المحفظة المصرية المحوَّل منها (11 رقم).');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 14 || cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        setFormError('يرجى استكمال بيانات البطاقة البنكية أو بطاقة ميزة بشكل صحيح.');
        return;
      }
    }

    setSubmitting(true);
    setTimeout(() => {
      const methodObj = PAYMENT_OPTIONS.find((p) => p.id === paymentMethod)!;
      let detail = '';
      let statusLabel = 'تم تأكيد الطلب';

      if (paymentMethod === 'instapay') {
        detail = instaRef ? `مرجع إنستا باي: ${instaRef}` : 'بانتظار التحويل إلى baskerbrews@instapay';
        statusLabel = 'بانتظار تأكيد التحويل';
      } else if (paymentMethod === 'wallet') {
        detail = `${walletProvider} — من رقم ${walletSender}`;
        statusLabel = 'بانتظار تأكيد التحويل';
      } else if (paymentMethod === 'fawry') {
        detail = `كود فوري: ${fawryRefCode}`;
        statusLabel = 'بانتظار السداد عبر فوري';
      } else if (paymentMethod === 'card') {
        const last4 = cardNumber.replace(/\D/g, '').slice(-4);
        detail = `بطاقة تنتهي بـ ${last4}`;
        statusLabel = 'طلب مؤكد — تجهيز مبرد';
      } else {
        detail = 'نقداً أو بماكينة الدفع عند الاستلام';
        statusLabel = 'طلب مؤكد — الدفع عند الاستلام';
      }

      const orderId = `BB-${Math.floor(100000 + Math.random() * 900000)}`;
      const record: OrderRecord = {
        id: orderId,
        createdAt: new Date().toLocaleDateString('ar-EG', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        customerName: name.trim(),
        phone: phone.trim(),
        governorate: gov.name,
        area: area.trim(),
        address: address.trim(),
        paymentMethodLabel: methodObj.title,
        paymentDetail: detail,
        statusLabel,
        items: items.map((it) => ({
          name: it.product.name,
          variantLabel: it.variant.label,
          qty: it.qty,
          priceEGP: it.variant.priceEGP,
        })),
        subtotal,
        discount,
        shippingFee,
        total,
      };

      setConfirmedOrder(record);
      onOrderComplete(record);
      setSubmitting(false);
      setStep(3);
    }, 550);
  };

  const resetAndClose = () => {
    setStep(1);
    setFormError('');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 bg-[#32100a]/50 backdrop-blur-sm animate-fade-in"
      onClick={resetAndClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="إتمام الطلب والدفع"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-[780px] max-h-[92vh] overflow-y-auto rounded-[26px] bg-[#fcf7f1] border border-[#32100a]/12 shadow-[0_24px_70px_rgba(50,16,10,0.25)]"
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#fcf7f1]/95 backdrop-blur-sm border-b border-[#32100a]/10">
          <div>
            <h3 className="font-ruqaa font-bold text-[28px] leading-tight text-[#32100a]">
              {step === 1 && 'بيانات التوصيل'}
              {step === 2 && 'اختيار طريقة الدفع'}
              {step === 3 && 'تم تسجيل طلبك بنجاح'}
            </h3>
            <p className="text-[12.5px] text-[#684237]">
              خطوة {step} من ٣ · العملة المحلية: الجنيه المصري (ج.م)
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="إغلاق نافذة الدفع"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#32100a] hover:bg-[#32100a]/8 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Step 1: Shipping details */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-4">
                <div>
                  <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                    الاسم بالكامل
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أحمد محمود السيد"
                    className="w-full h-[44px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                    رقم الموبايل المصري
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full h-[44px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a] text-right tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                      المحافظة
                    </label>
                    <select
                      value={selectedGovId}
                      onChange={(e) => onChangeGov(e.target.value)}
                      className="w-full h-[44px] px-3 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a]"
                    >
                      {GOVERNORATES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                      المنطقة / الحي
                    </label>
                    <input
                      type="text"
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="مثال: الزمالك / المعادي"
                      className="w-full h-[44px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                    العنوان التفصيلي
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="اسم الشارع، رقم العمارة، الدور، الشقة"
                    className="w-full h-[44px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#32100a] mb-1.5">
                    ملاحظات للمندوب (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: التوصيل بعد الساعة ٥ مساءً"
                    className="w-full p-3 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-[#32100a] resize-none"
                  />
                </div>

                {formError && (
                  <p className="text-[13px] font-medium text-[#b42318]">{formError}</p>
                )}

                <button
                  type="submit"
                  className="btn-basker-primary w-full h-[48px] rounded-[14px] font-bold text-[15px] cursor-pointer"
                >
                  المتابعة لاختيار طريقة الدفع
                </button>
              </div>

              {/* Order summary sidebar */}
              <div className="md:col-span-5 bg-[#f4ebe0]/75 rounded-2xl p-5 flex flex-col gap-3 h-fit">
                <h4 className="font-ruqaa font-bold text-[22px] text-[#32100a]">ملخص الطلب</h4>
                <ul className="space-y-2.5 text-[13.5px] max-h-[210px] overflow-y-auto">
                  {items.map((it) => (
                    <li key={it.key} className="flex justify-between gap-2 text-[#32100a]/85">
                      <span>
                        {it.qty}× {it.product.name} ({it.variant.label})
                      </span>
                      <span className="tabular-nums font-bold shrink-0">
                        {formatEGP(it.variant.priceEGP * it.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-[#32100a]/12 space-y-1.5 text-[13.5px]">
                  <div className="flex justify-between text-[#684237]">
                    <span>المجموع الفرعي</span>
                    <span className="tabular-nums">{formatEGP(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#1f6a3f]">
                      <span>الخصم</span>
                      <span className="tabular-nums">-{formatEGP(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#684237]">
                    <span>التوصيل ({gov.name})</span>
                    <span className="tabular-nums">{shippingFee === 0 ? 'مجاني' : formatEGP(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-[17px] text-[#32100a] pt-2 border-t border-[#32100a]/12">
                    <span>الإجمالي</span>
                    <span className="tabular-nums">{formatEGP(total)}</span>
                  </div>
                </div>
                <p className="text-[12px] text-[#684237] leading-relaxed">
                  وقت التوصيل المتوقع: {gov.eta}.
                </p>
              </div>
            </form>
          )}

          {/* Step 2: Local Egyptian Payment Methods */}
          {step === 2 && (
            <form onSubmit={handleConfirmOrder} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.id);
                        setFormError('');
                      }}
                      className={`text-right p-4 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                        active
                          ? 'bg-white border-[#32100a] shadow-[0_6px_20px_rgba(50,16,10,0.08)]'
                          : 'bg-white/60 border-[#32100a]/12 hover:bg-white'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#d45022] text-[#fff1de]' : 'bg-[#f4ebe0] text-[#32100a]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[14.5px] text-[#32100a]">{opt.title}</div>
                        <div className="text-[12px] text-[#684237] mt-0.5">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Payment method dynamic instructions */}
              <div className="p-5 rounded-2xl bg-[#f4ebe0]/80 border border-[#32100a]/10 space-y-3.5">
                {paymentMethod === 'instapay' && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-bold text-[#32100a]">
                          عنوان الدفع عبر إنستا باي (IPA)
                        </p>
                        <p className="font-extrabold text-[17px] text-[#d45022] mt-0.5" dir="ltr">
                          baskerbrews@instapay
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('insta', 'baskerbrews@instapay')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#32100a]/12 text-[13px] font-bold text-[#32100a] cursor-pointer"
                      >
                        {copiedKey === 'insta' ? <Check className="w-4 h-4 text-[#1f6a3f]" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedKey === 'insta' ? 'تم النسخ' : 'نسخ العنوان'}</span>
                      </button>
                    </div>
                    <p className="text-[13px] text-[#684237] leading-relaxed">
                      حوّل مبلغ <strong className="text-[#32100a] tabular-nums">{formatEGP(total)}</strong> عبر تطبيق InstaPay ثم أدخل رقم العملية لتأكيد فوري.
                    </p>
                    <input
                      type="text"
                      value={instaRef}
                      onChange={(e) => setInstaRef(e.target.value)}
                      placeholder="رقم مرجع التحويل (اختياري الآن)"
                      className="w-full h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px]"
                    />
                  </>
                )}

                {paymentMethod === 'wallet' && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {['فودافون كاش', 'أورنج كاش', 'اتصالات كاش', 'وي باي'].map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => setWalletProvider(prov)}
                          className={`px-3 py-1.5 rounded-lg text-[13px] font-bold cursor-pointer ${
                            walletProvider === prov
                              ? 'bg-[#32100a] text-[#fff1de]'
                              : 'bg-white text-[#32100a]'
                          }`}
                        >
                          {prov}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div>
                        <p className="text-[13px] font-bold text-[#32100a]">رقم المحفظة للتحويل ({walletProvider})</p>
                        <p className="font-extrabold text-[18px] text-[#d45022] tabular-nums mt-0.5" dir="ltr">
                          010 5550 0142
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('wallet', '01055500142')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#32100a]/12 text-[13px] font-bold text-[#32100a] cursor-pointer"
                      >
                        {copiedKey === 'wallet' ? <Check className="w-4 h-4 text-[#1f6a3f]" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedKey === 'wallet' ? 'تم النسخ' : 'نسخ الرقم'}</span>
                      </button>
                    </div>
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={walletSender}
                      onChange={(e) => setWalletSender(e.target.value)}
                      placeholder="رقم المحفظة التي سيتم التحويل منها (مثال: 010xxxxxxxx)"
                      className="w-full h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-right tabular-nums"
                    />
                  </>
                )}

                {paymentMethod === 'fawry' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-bold text-[#32100a]">كود الدفع عبر فوري باي</p>
                        <p className="font-extrabold text-[22px] text-[#32100a] tabular-nums tracking-wider mt-0.5" dir="ltr">
                          {fawryRefCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('fawry', fawryRefCode)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#32100a]/12 text-[13px] font-bold text-[#32100a] cursor-pointer"
                      >
                        {copiedKey === 'fawry' ? <Check className="w-4 h-4 text-[#1f6a3f]" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedKey === 'fawry' ? 'تم النسخ' : 'نسخ الكود'}</span>
                      </button>
                    </div>
                    <p className="text-[13px] text-[#684237] leading-relaxed">
                      استخدم هذا الكود لسداد مبلغ <strong className="text-[#32100a] tabular-nums">{formatEGP(total)}</strong> في أي منفذ فوري أو عبر تطبيق myFawry خلال ٤٨ ساعة.
                    </p>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="space-y-3">
                    <p className="text-[12.5px] text-[#684237]">
                      نقبل بطاقات ميزة الوطنية وفيزا وماستركارد بالجنيه المصري. (نموذج دفع تجريبي آمن — لا يتم خصم أموال حقيقية)
                    </p>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="الاسم كما هو مدون على البطاقة"
                      className="w-full h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px]"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                        setCardNumber(raw.replace(/(.{4})/g, '$1 ').trim());
                      }}
                      placeholder="0000 0000 0000 0000"
                      className="w-full h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-right tabular-nums"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-right tabular-nums"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="CVV"
                        className="h-[42px] px-3.5 rounded-xl bg-white border border-[#32100a]/14 text-[14px] text-right tabular-nums"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <p className="text-[14px] text-[#32100a] leading-relaxed">
                    ادفع مبلغ <strong className="tabular-nums">{formatEGP(total)}</strong> مباشرةً لمندوب التوصيل المبرد عند استلام طلبك نقداً أو عبر ماكينة البطاقات (POS).
                  </p>
                )}
              </div>

              {formError && <p className="text-[13px] font-medium text-[#b42318]">{formError}</p>}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 h-[48px] rounded-[14px] border border-[#32100a]/25 text-[#32100a] font-bold text-[14px] cursor-pointer hover:bg-[#f4ebe0]"
                >
                  تعديل العنوان
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-basker-primary flex-1 h-[48px] rounded-[14px] font-bold text-[15px] cursor-pointer disabled:opacity-65"
                >
                  {submitting ? 'جارٍ تسجيل الطلب...' : `تأكيد الطلب — ${formatEGP(total)}`}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Confirmation Receipt */}
          {step === 3 && confirmedOrder && (
            <div className="text-center space-y-5 py-2">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#1f6a3f]/12 text-[#1f6a3f] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-ruqaa font-bold text-[34px] text-[#32100a]">
                  شكراً لك، {confirmedOrder.customerName}
                </h4>
                <p className="text-[15px] text-[#684237] mt-1">
                  رقم الطلب:{' '}
                  <strong className="text-[#32100a] tabular-nums" dir="ltr">
                    #{confirmedOrder.id}
                  </strong>{' '}
                  · {confirmedOrder.statusLabel}
                </p>
              </div>

              <div className="text-right p-5 rounded-2xl bg-white border border-[#32100a]/10 space-y-3 text-[14px]">
                <div className="flex justify-between gap-2 pb-2 border-b border-[#32100a]/8">
                  <span className="text-[#684237]">طريقة الدفع</span>
                  <span className="font-bold text-[#32100a]">
                    {confirmedOrder.paymentMethodLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-[#32100a]/8">
                  <span className="text-[#684237]">تفاصيل السداد</span>
                  <span className="font-medium text-[#32100a]">{confirmedOrder.paymentDetail}</span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-[#32100a]/8">
                  <span className="text-[#684237]">التوصيل إلى</span>
                  <span className="font-medium text-[#32100a]">
                    {confirmedOrder.governorate} — {confirmedOrder.area}
                  </span>
                </div>
                <ul className="space-y-1.5 py-1">
                  {confirmedOrder.items.map((it, i) => (
                    <li key={i} className="flex justify-between text-[#32100a]/85">
                      <span>
                        {it.qty}× {it.name} ({it.variantLabel})
                      </span>
                      <span className="tabular-nums font-bold">{formatEGP(it.priceEGP * it.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between font-extrabold text-[17px] text-[#32100a] pt-2 border-t border-[#32100a]/10">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{formatEGP(confirmedOrder.total)}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 px-5 h-[46px] rounded-[14px] border border-[#32100a]/25 text-[#32100a] font-bold text-[14px] cursor-pointer hover:bg-[#f4ebe0]"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الإيصال</span>
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="btn-basker-primary px-8 h-[46px] rounded-[14px] font-bold text-[15px] cursor-pointer"
                >
                  العودة إلى المتجر
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
