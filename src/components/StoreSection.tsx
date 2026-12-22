import React, { useMemo, useState } from 'react';
import { Eye, Plus, Search, X } from 'lucide-react';
import {
  CATEGORIES,
  FREE_SHIPPING_THRESHOLD,
  PRODUCTS,
  ProductCategory,
  ProductItem,
  ProductVariant,
  formatEGP,
} from '../data/products';
import { ProductVisual } from './ProductVisual';

interface StoreSectionProps {
  onAddToCart: (product: ProductItem, variant: ProductVariant) => void;
  onQuickView: (product: ProductItem) => void;
}

export function StoreSection({ onAddToCart, onQuickView }: StoreSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const p of PRODUCTS) {
      init[p.id] = p.variants[0].id;
    }
    return init;
  });

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const catOk = activeCategory === 'all' || p.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.ingredients.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, query]);

  return (
    <section id="shop" className="w-full bg-[#fcf7f1] py-20 md:py-28 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1280px] mx-auto">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#32100a]/12">
          <div>
            <p className="text-[14px] font-medium text-[#684237] mb-2">
              متجر باسكر بروز · أسعار شاملة الضريبة بالجنيه المصري
            </p>
            <h2 className="font-ruqaa font-bold text-[42px] sm:text-[52px] md:text-[60px] leading-[1.08] text-[#32100a]">
              تشكيلة المشروبات الباردة
            </h2>
          </div>

          <p className="text-[15px] text-[#684237] max-w-[360px] leading-relaxed">
            توصيل مبرد مجاني داخل القاهرة والجيزة عند الطلب بقيمة{' '}
            <span className="font-bold text-[#32100a] tabular-nums">{formatEGP(FREE_SHIPPING_THRESHOLD)}</span>{' '}
            أو أكثر.
          </p>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-7">
          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="تصنيفات المنتجات"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-4 py-2.5 rounded-xl text-[14px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#32100a] text-[#fff1de]'
                      : 'bg-[#f4ebe0] text-[#32100a]/80 hover:text-[#32100a] hover:bg-[#ebdfd0]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-[290px] shrink-0">
            <Search className="w-4 h-4 text-[#684237] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالنكهة أو المكونات..."
              aria-label="ابحث في المتجر"
              className="w-full h-[44px] pr-10 pl-9 rounded-xl bg-white border border-[#32100a]/12 text-[14px] text-[#32100a] placeholder:text-[#684237]/65 focus:border-[#32100a]/45 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#684237] hover:text-[#32100a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center bg-[#f4ebe0]/55 rounded-2xl border border-[#32100a]/8">
            <p className="font-ruqaa text-[28px] text-[#32100a] mb-2">لا توجد منتجات مطابقة</p>
            <p className="text-[15px] text-[#684237] mb-5">جرّب البحث بكلمة أخرى أو تصفح جميع التصنيفات.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategory('all');
              }}
              className="btn-basker-primary px-6 py-2.5 rounded-xl text-[14px] font-bold cursor-pointer"
            >
              عرض جميع المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {filteredProducts.map((product) => {
              const selectedVariantId = selectedVariants[product.id] || product.variants[0].id;
              const currentVariant =
                product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-white rounded-[22px] border border-[#32100a]/8 overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(50,16,10,0.08)]"
                >
                  {/* Visual */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      className="block w-full text-right cursor-pointer"
                      aria-label={`معاينة تفاصيل ${product.name}`}
                    >
                      <ProductVisual product={product} />
                    </button>
                    {product.badge && (
                      <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg bg-[#fff6ea]/92 backdrop-blur-sm text-[#32100a] text-[12px] font-bold">
                        {product.badge}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      aria-label={`تفاصيل ${product.name}`}
                      className="absolute bottom-3 left-3 h-9 px-3 rounded-xl bg-[#fff6ea]/92 backdrop-blur-sm text-[#32100a] text-[12px] font-bold inline-flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>التفاصيل</span>
                    </button>
                  </div>

                  {/* Body */}
                  <div className="flex-1 flex flex-col p-5">
                    <div className="text-[12px] font-medium text-[#684237] mb-1">
                      {product.categoryLabel} · {product.steepTime}
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="text-right cursor-pointer"
                      >
                        <h3 className="font-ruqaa font-bold text-[26px] leading-snug text-[#32100a] group-hover:text-[#d45022] transition-colors">
                          {product.name}
                        </h3>
                      </button>
                      <span className="font-sans font-extrabold text-[18px] text-[#32100a] whitespace-nowrap tabular-nums pt-1">
                        {formatEGP(currentVariant.priceEGP)}
                      </span>
                    </div>

                    <p className="text-[14px] text-[#684237] mt-1.5 mb-4 line-clamp-2 leading-relaxed">
                      {product.subtitle}
                    </p>

                    {/* Variant selector */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-auto mb-4">
                      {product.variants.map((variant) => {
                        const active = variant.id === currentVariant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) => ({ ...prev, [product.id]: variant.id }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#32100a] text-[#fff1de]'
                                : 'bg-[#f4ebe0] text-[#32100a]/80 hover:bg-[#eadecf]'
                            }`}
                          >
                            {variant.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Add to Cart Button */}
                    <button
                      type="button"
                      onClick={() => onAddToCart(product, currentVariant)}
                      className="btn-basker-primary w-full h-[46px] rounded-[14px] font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>أضف للسلة — {formatEGP(currentVariant.priceEGP)}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
