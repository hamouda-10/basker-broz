import React from 'react';
import { HalfSunLogo } from './Icons';

export function Footer() {
  return (
    <footer id="contacts" className="w-full bg-[#32100a] text-[#fff1de] pt-16 pb-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#fff1de]/14">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <HalfSunLogo className="w-[54px] h-auto text-[#fff1de]" />
              <span className="font-ruqaa font-bold text-[30px] leading-none">باسكر بروز</span>
            </div>
            <p className="text-[14px] text-[#fff1de]/75 leading-relaxed max-w-[260px]">
              شاي مثلج محضّر يومياً بالنقع البارد من بتلات وأوراق طبيعية، يصلك مبرداً داخل مصر.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-bold text-[15px] mb-4 text-[#fff1de]">روابط سريعة</h3>
            <ul className="space-y-2.5 text-[14px] text-[#fff1de]/75">
              <li><a href="#hero" className="hover:text-[#fff1de] transition-colors">الرئيسية والنكهات</a></li>
              <li><a href="#shop" className="hover:text-[#fff1de] transition-colors">المتجر الكامل</a></li>
              <li><a href="#story" className="hover:text-[#fff1de] transition-colors">قصتنا وجودتنا</a></li>
              <li><a href="#voices" className="hover:text-[#fff1de] transition-colors">آراء العملاء</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-[15px] mb-4 text-[#fff1de]">التواصل والموقع</h3>
            <ul className="space-y-2.5 text-[14px] text-[#fff1de]/75">
              <li>الزمالك، شارع ٢٦ يوليو، القاهرة</li>
              <li>يومياً من ١٠ صباحاً حتى ١١ مساءً</li>
              <li>
                <a href="tel:+20227350142" dir="ltr" className="hover:text-[#fff1de] transition-colors tabular-nums">
                  +20 2 2735 0142
                </a>
              </li>
              <li>hello@baskerbrews.eg</li>
            </ul>
          </div>

          {/* Payments */}
          <div>
            <h3 className="font-bold text-[15px] mb-4 text-[#fff1de]">خيارات الدفع المحلية</h3>
            <p className="text-[14px] text-[#fff1de]/75 leading-relaxed mb-3">
              ندعم الدفع الآمن بالجنيه المصري (ج.م) عبر الوسائل التالية:
            </p>
            <div className="text-[13px] font-medium text-[#fff1de]/90 leading-loose">
              إنستا باي · فودافون كاش · فوري باي · ميزة وفيزا وماستركارد · الدفع عند الاستلام
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#fff1de]/60">
          <p>© ٢٠٢٦ باسكر بروز. جميع الحقوق محفوظة.</p>
          <p>توصيل مبرد · أسعار بالجنيه المصري</p>
        </div>
      </div>
    </footer>
  );
}
