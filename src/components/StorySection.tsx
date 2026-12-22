import React from 'react';
import { CUSTOMER_VOICES } from '../data/products';

const METRICS = [
  { value: '١٦ ساعة', label: 'نقع بارد بطيء بدون حرارة' },
  { value: '١٠٠٪', label: 'بتلات وأوراق طبيعية بدون ألوان' },
  { value: '٢٤ ساعة', label: 'توصيل مبرد داخل القاهرة والجيزة' },
  { value: '٥ طرق', label: 'دفع محلي مرن بالجنيه المصري' },
];

export function StorySection() {
  return (
    <>
      {/* Craftsmanship Story */}
      <section id="story" className="w-full bg-[#f4ebe0] py-20 md:py-28 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1280px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            {/* Editorial Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-[14px] font-medium text-[#684237] mb-3">
                قصتنا وجودة التحضير
              </p>
              <h2 className="font-ruqaa font-bold text-[42px] sm:text-[54px] leading-[1.12] text-[#32100a] mb-6">
                صُنع بصبر من بتلات مصرية طبيعية
              </h2>
              <p className="text-[16px] text-[#32100a]/85 leading-[1.85] mb-5 max-w-[540px]">
                في باسكر بروز، لا نغلي الشاي ولا نضيف نكهات صناعية. ننتقي بتلات الكركديه الأسواني وأوراق النعناع البلدي وزهور البازلاء الزرقاء وجذور الزنجبيل الطازجة، ثم ننقعها في مياه نقية باردة لمدة تصل إلى ١٦ ساعة متواصلة.
              </p>
              <p className="text-[16px] text-[#684237] leading-[1.85] max-w-[540px]">
                هذه الطريقة البطيئة تحفظ اللون الزاهي والرائحة العطرية الطبيعية وتزيل المرارة تماماً، ليصلك كل كوب متوازناً ومنعشاً ومبرداً حتى باب منزلك.
              </p>

              <div className="mt-8 pt-6 border-t border-[#32100a]/12 flex flex-wrap gap-x-8 gap-y-3 text-[14px] font-medium text-[#32100a]">
                <span>بدون مواد حافظة</span>
                <span aria-hidden="true">·</span>
                <span>زجاج قابل لإعادة التدوير</span>
                <span aria-hidden="true">·</span>
                <span>تحضير يومي طازج</span>
              </div>
            </div>

            {/* Studio Photo Pair */}
            <div className="lg:col-span-6 grid grid-cols-2 gap-4 items-stretch">
              <div className="rounded-[22px] overflow-hidden bg-[#f7bd92] min-h-[260px]">
                <img
                  src="/src/assets/images/product_tasting_box_1797963042110.jpg"
                  alt="صندوق التذوق الرباعي من باسكر بروز"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-[22px] overflow-hidden bg-[#f7dc92] min-h-[260px] mt-8">
                <img
                  src="/src/assets/images/product_concentrate_bottle_1797963044567.jpg"
                  alt="مركز الكركديه الطبيعي من باسكر بروز"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Clean Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-16 pt-12 border-t border-[#32100a]/12">
            {METRICS.map((item) => (
              <div key={item.value}>
                <div className="font-ruqaa font-bold text-[36px] sm:text-[42px] text-[#32100a] leading-none mb-2">
                  {item.value}
                </div>
                <p className="text-[14px] text-[#684237] leading-snug">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Voices */}
      <section id="voices" className="w-full bg-[#fcf7f1] py-20 md:py-24 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1280px] mx-auto">
          <div className="mb-12">
            <p className="text-[14px] font-medium text-[#684237] mb-2">آراء عملائنا في مصر</p>
            <h2 className="font-ruqaa font-bold text-[40px] sm:text-[50px] leading-[1.1] text-[#32100a]">
              حكايات مع كل رشفة
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {CUSTOMER_VOICES.map((voice) => (
              <figure
                key={voice.id}
                className="flex flex-col justify-between p-7 rounded-[22px] bg-white border border-[#32100a]/8"
              >
                <blockquote className="text-[16px] text-[#32100a] leading-[1.8] mb-6">
                  "{voice.quote}"
                </blockquote>
                <figcaption className="pt-4 border-t border-[#32100a]/8">
                  <div className="font-bold text-[15px] text-[#32100a]">{voice.name}</div>
                  <div className="text-[13px] text-[#684237] mt-0.5">
                    {voice.location} · {voice.flavor}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
