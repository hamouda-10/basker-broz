import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { ProductItem, ProductVariant, formatEGP } from '../data/products';
import { ProductVisual } from './ProductVisual';

interface ProductQuickViewProps {
  product: ProductItem | null;
  onClose: () => void;
  onAddToCart: (product: ProductItem, variant: ProductVariant) => void;
}

export function ProductQuickView({ product, onClose, onAddToCart }: ProductQuickViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0].id);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;
  const variant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#32100a]/45 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative w-full max-w-[820px] max-h-[90vh] overflow-y-auto rounded-[26px] bg-[#fcf7f1] border border-[#32100a]/12 shadow-[0_24px_64px_rgba(50,16,10,0.2)] grid grid-cols-1 md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute top-3.5 left-3.5 z-10 w-10 h-10 rounded-full bg-[#fff6ea]/92 text-[#32100a] flex items-center justify-center hover:bg-white transition-colors cursor-pointer shadow-sm"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Image side */}
        <div className="h-full min-h-[260px]">
          <ProductVisual product={product} className="h-full aspect-auto md:aspect-[4/5]" />
        </div>

        {/* Details side */}
        <div className="p-6 md:p-8 flex flex-col">
          <div className="text-[13px] font-medium text-[#684237] mb-1">
            {product.categoryLabel} · {product.steepTime}
          </div>
          <h3 className="font-ruqaa font-bold text-[36px] leading-tight text-[#32100a]">
            {product.name}
          </h3>
          <div className="font-sans font-extrabold text-[22px] text-[#d45022] tabular-nums mt-2 mb-4">
            {formatEGP(variant.priceEGP)}
          </div>

          <p className="text-[15px] text-[#32100a]/85 leading-relaxed mb-5">
            {product.description}
          </p>

          <div className="mb-5 pb-4 border-b border-[#32100a]/10">
            <h4 className="text-[13px] font-bold text-[#32100a] mb-2">المكونات الطبيعية</h4>
            <p className="text-[14px] text-[#684237] leading-relaxed">
              {product.ingredients.join(' · ')}
            </p>
          </div>

          <div className="mb-5">
            <h4 className="text-[13px] font-bold text-[#32100a] mb-2">اختر الحجم</h4>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const active = v.id === variant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-3.5 py-2 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#32100a] text-[#fff1de]'
                        : 'bg-[#f4ebe0] text-[#32100a] hover:bg-[#e8dbcc]'
                    }`}
                  >
                    <span>{v.label}</span>
                    <span className="mr-1.5 opacity-75 tabular-nums">({formatEGP(v.priceEGP)})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[13px] text-[#684237] mb-6">
            طريقة التقديم: {product.servingNote}
          </p>

          <button
            type="button"
            onClick={() => {
              onAddToCart(product, variant);
              onClose();
            }}
            className="btn-basker-primary mt-auto w-full h-[50px] rounded-[16px] font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>أضف للسلة — {formatEGP(variant.priceEGP)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
