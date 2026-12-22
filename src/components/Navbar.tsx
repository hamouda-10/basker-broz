import React, { useEffect, useRef, useState } from 'react';
import { BasketIcon, HalfSunLogo, MenuBarsIcon } from './Icons';

interface NavbarProps {
  cartCount: number;
  ordersCount: number;
  scrolled: boolean;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  basketTargetRef: React.RefObject<HTMLDivElement | null>;
  squashKey: number;
  badgeKey: number;
  badgeIsNew: boolean;
}

const NAV_LINKS = [
  { href: '#shop', label: 'المتجر' },
  { href: '#hero', label: 'النكهات' },
  { href: '#story', label: 'قصتنا' },
  { href: '#voices', label: 'الآراء' },
  { href: '#contacts', label: 'التواصل' },
];

export function Navbar({
  cartCount,
  ordersCount,
  scrolled,
  onOpenCart,
  onOpenOrders,
  basketTargetRef,
  squashKey,
  badgeKey,
  badgeIsNew,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClick);
    };
  }, []);

  const cartAriaLabel =
    cartCount === 0
      ? 'سلتي، السلة فارغة'
      : cartCount === 1
      ? 'سلتي، منتج واحد'
      : cartCount === 2
      ? 'سلتي، منتجان'
      : `سلتي، ${cartCount} منتجات`;

  return (
    <div ref={menuRef} className="fixed top-0 inset-x-0 z-50 px-3 pt-3 md:px-7 md:pt-5 pointer-events-none">
      <header
        className={`intro-nav pointer-events-auto mx-auto flex items-center justify-between gap-4 md:gap-8 h-[56px] md:h-[70px] rounded-[28px] md:rounded-[36px] px-4 md:px-8 border transition-colors duration-300 ${
          scrolled
            ? 'bg-[#fff6ea]/92 backdrop-blur-md border-[#32100a]/12 shadow-[0_8px_30px_rgba(50,16,10,0.08)]'
            : 'bg-white/15 backdrop-blur-sm border-white/25'
        }`}
      >
        {/* Zone 1: Brand mark */}
        <a
          href="#hero"
          className="flex items-center gap-2.5 text-[#32100a] whitespace-nowrap shrink-0"
          aria-label="باسكر بروز — الصفحة الرئيسية"
        >
          <HalfSunLogo className="w-[46px] md:w-[64px] h-auto shrink-0" />
          <span className="font-ruqaa text-[21px] md:text-[26px] leading-none font-bold tracking-tight whitespace-nowrap shrink-0">
            باسكر بروز
          </span>
        </a>

        {/* Zone 2: Navigation links (desktop) */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-7 text-[17px] font-medium text-[#32100a]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link-underline whitespace-nowrap shrink-0 py-1"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Phone + Cart + Menu */}
        <div className="flex items-center gap-3 md:gap-5 shrink-0">
          <a
            href="tel:+20227350142"
            dir="ltr"
            className="hidden xl:inline-block text-[15px] font-semibold text-[#32100a]/85 hover:text-[#32100a] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            +20 2 2735 0142
          </a>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={cartAriaLabel}
            className="btn-basker-primary relative flex items-center gap-2 md:gap-3 h-[38px] md:h-[48px] px-3.5 md:px-6 rounded-[14px] md:rounded-[17px] font-bold text-[14px] md:text-[16px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <div
              ref={basketTargetRef}
              key={squashKey}
              className={`relative flex items-center justify-center ${squashKey > 0 ? 'animate-basket-squash' : ''}`}
            >
              <BasketIcon className="w-[20px] md:w-[26px] h-auto text-[#fff1de]" />
            </div>
            <span>سلتي</span>

            {cartCount > 0 && (
              <span
                key={badgeKey}
                aria-hidden="true"
                className={`absolute -top-2 -left-2 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#32100a] text-[#fff1de] text-[12px] font-bold flex items-center justify-center tabular-nums shadow-sm ${
                  badgeIsNew ? 'animate-badge-new' : 'animate-badge-update'
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="basker-menu-panel"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className="flex items-center justify-center w-[42px] h-[42px] rounded-xl text-[#32100a] hover:bg-[#32100a]/8 transition-colors cursor-pointer shrink-0"
          >
            <MenuBarsIcon open={menuOpen} className="w-[26px] md:w-[30px] h-auto" />
          </button>
        </div>
      </header>

      {/* Dropdown Menu Panel */}
      {menuOpen && (
        <div
          id="basker-menu-panel"
          className="pointer-events-auto animate-menu-open mt-2.5 mr-auto ml-0 w-[230px] rounded-[20px] bg-[#fff6ea]/95 backdrop-blur-md border border-[#32100a]/12 shadow-[0_14px_36px_rgba(50,16,10,0.12)] py-3 px-5"
        >
          <div className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-[17px] font-medium text-[#32100a] hover:text-[#d45022] border-b border-[#32100a]/8 last:border-b-0 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenOrders();
              }}
              className="text-right py-2.5 text-[16px] font-medium text-[#32100a] hover:text-[#d45022] border-t border-[#32100a]/10 mt-1 transition-colors cursor-pointer"
            >
              طلباتي السابقة {ordersCount > 0 ? `(${ordersCount})` : ''}
            </button>
            <a
              href="tel:+20227350142"
              dir="ltr"
              className="pt-2.5 mt-1 text-right text-[14px] font-semibold text-[#684237] hover:text-[#32100a] tabular-nums"
            >
              +20 2 2735 0142
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
