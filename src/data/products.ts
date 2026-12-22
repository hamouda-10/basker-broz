export type ProductCategory = 'all' | 'iced-tea' | 'botanical' | 'multipack' | 'concentrate';

export interface ProductVariant {
  id: string;
  label: string;
  volume: string;
  priceEGP: number;
}

export interface ProductItem {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  description: string;
  ingredients: string[];
  steepTime: string;
  servingNote: string;
  badge?: string;
  image?: string;
  tint: [number, number, number];
  backdrop: string;
  labelColor: string;
  glassLine1: string;
  glassLine2: string;
  variants: ProductVariant[];
}

export const CATEGORIES: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'iced-tea', label: 'شاي مثلج' },
  { id: 'botanical', label: 'إكسير عشبي' },
  { id: 'multipack', label: 'عبوات التوفير' },
  { id: 'concentrate', label: 'المركزات' },
];

export const PRODUCTS: ProductItem[] = [
  {
    id: 'hibiscus-lime',
    name: 'كركديه أسواني باللايم',
    subtitle: 'منعش · حمضي خفيف · بدون سكر مضاف',
    category: 'iced-tea',
    categoryLabel: 'شاي مثلج',
    description:
      'بتلات كركديه أسواني مختارة تُنقع على البارد لمدة ١٦ ساعة لاستخلاص اللون الياقوتي والنكهة العميقة دون مرارة، مع لمسة لايم طبيعية تنعش حرارة الصيف.',
    ingredients: ['بتلات كركديه أسواني', 'عصير لايم طازج', 'مياه مفلترة نقية', 'لمسة عسل زهور خفيفة'],
    steepTime: '١٦ ساعة نقع بارد',
    servingNote: 'يُقدم مبرداً فوق مكعبات الثلج مع شريحة لايم.',
    badge: 'الأكثر طلباً',
    image: '/src/assets/images/product_hibiscus_tea_1797963042665.jpg',
    tint: [355, 1.0, 1.02],
    backdrop: 'rgb(247, 189, 146)',
    labelColor: '#f8e2c8',
    glassLine1: 'كركديه',
    glassLine2: 'مثلج',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 95 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 130 },
      { id: 'pack6', label: 'عبوة ٦ زجاجات', volume: '٣٣٠ مل × ٦', priceEGP: 510 },
    ],
  },
  {
    id: 'blue-pea',
    name: 'شاي الفراشة الزرقاء',
    subtitle: 'أزهار طبيعية · مضاد للأكسدة · هادئ',
    category: 'iced-tea',
    categoryLabel: 'شاي مثلج',
    description:
      'مستخلص زهرة البازلاء الزرقاء النادرة بلونه النيلي الخلاب الذي يتحول للبنفسجي عند إضافة قطرة ليمون. مذاق عشبي ناعم ومنعش في أي وقت.',
    ingredients: ['أزهار البازلاء الزرقاء المجففة', 'ليمون عشبي', 'مياه مفلترة نقية'],
    steepTime: '١٤ ساعة نقع بارد',
    servingNote: 'أضف شريحة ليمون لترى تغيّر اللون الطبيعي أمامك.',
    badge: 'لون طبيعي يتغير',
    image: '/src/assets/images/product_blue_pea_tea_1797963042233.jpg',
    tint: [240, 0.74, 0.9],
    backdrop: 'rgb(247, 220, 146)',
    labelColor: '#f8e2c8',
    glassLine1: 'الفراشة',
    glassLine2: 'الزرقاء',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 115 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 155 },
      { id: 'pack6', label: 'عبوة ٦ زجاجات', volume: '٣٣٠ مل × ٦', priceEGP: 620 },
    ],
  },
  {
    id: 'ginger-lime',
    name: 'زنجبيل طازج ولايم',
    subtitle: 'نكهة حيوية · ذهبي دافئ · منشط طبيعي',
    category: 'iced-tea',
    categoryLabel: 'شاي مثلج',
    description:
      'مزيج متوازن بين لسعة الزنجبيل الطازج وعصارة اللايم المنعشة، منقوع ببطء للحصول على شراب كهرماني صافٍ يعيد الحيوية بدون كافيين.',
    ingredients: ['جذور زنجبيل طازج', 'قشر وعصير لايم', 'شاي أبيض خفيف', 'مياه نقية'],
    steepTime: '١٥ ساعة نقع بارد',
    servingNote: 'مثالي بعد الوجبات أو في منتصف يوم عمل طويل.',
    image: '/src/assets/images/product_ginger_lime_tea_1797963042853.jpg',
    tint: [40, 0.97, 1.22],
    backdrop: 'rgb(169, 211, 238)',
    labelColor: '#5a2a08',
    glassLine1: 'زنجبيل',
    glassLine2: 'وليمون',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 90 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 125 },
      { id: 'pack6', label: 'عبوة ٦ زجاجات', volume: '٣٣٠ مل × ٦', priceEGP: 485 },
    ],
  },
  {
    id: 'green-mint',
    name: 'شاي أخضر بالنعناع',
    subtitle: 'أوراق طازجة · خفيف · انتعاش فوري',
    category: 'iced-tea',
    categoryLabel: 'شاي مثلج',
    description:
      'أوراق شاي أخضر كاملة منقوعة على البارد مع أعواد النعناع البلدي المصري، لتحصل على صفاء نقي وخاتمة باردة مثالية.',
    ingredients: ['أوراق شاي أخضر كاملة', 'نعناع بلدي طازج', 'مياه مفلترة نقية'],
    steepTime: '١٢ ساعة نقع بارد',
    servingNote: 'يُحفظ مبرداً ويُرجّ بلطف قبل الصب.',
    image: '/src/assets/images/product_green_mint_tea_1797963042927.jpg',
    tint: [98, 0.76, 0.78],
    backdrop: 'rgb(246, 198, 207)',
    labelColor: '#f8e2c8',
    glassLine1: 'شاي أخضر',
    glassLine2: 'بالنعناع',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 85 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 120 },
      { id: 'pack6', label: 'عبوة ٦ زجاجات', volume: '٣٣٠ مل × ٦', priceEGP: 460 },
    ],
  },
  {
    id: 'tasting-box',
    name: 'صندوق التذوق الرباعي',
    subtitle: 'الأربع نكهات الأساسية · هدية فاخرة',
    category: 'multipack',
    categoryLabel: 'عبوات التوفير',
    description:
      'علبة كتان أنيقة تضم زجاجة من كل خلطة رئيسية: كركديه أسواني، الفراشة الزرقاء، زنجبيل ولايم، وشاي أخضر بالنعناع. الخيار الأمثل لتجربة عالم باسكر بروز.',
    ingredients: ['٤ زجاجات × ٣٣٠ مل', 'كتيب وصفات تقديم', 'تغليف كتان محكم للتبريد'],
    steepTime: 'تشكيلة كاملة جاهزة',
    servingNote: 'أحفظ الصندوق في الثلاجة وقدّمه بارداً لضيوفك.',
    badge: 'وفر ١٥٪',
    image: '/src/assets/images/product_tasting_box_1797963042110.jpg',
    tint: [355, 1.0, 1.02],
    backdrop: 'rgb(244, 232, 217)',
    labelColor: '#f8e2c8',
    glassLine1: 'صندوق',
    glassLine2: 'التذوق',
    variants: [
      { id: 'box4', label: '٤ زجاجات', volume: 'تشكيلة ٣٣٠ مل', priceEGP: 350 },
      { id: 'box8', label: '٨ زجاجات', volume: 'تشكيلة مزدوجة', priceEGP: 660 },
      { id: 'box12', label: '١٢ زجاجة', volume: 'صندوق التجمعات', priceEGP: 940 },
    ],
  },
  {
    id: 'hibiscus-concentrate',
    name: 'مركز الكركديه المنزلي',
    subtitle: 'يكفي حتى ١٢ كوباً · زجاجة عطرية',
    category: 'concentrate',
    categoryLabel: 'المركزات',
    description:
      'خلاصة كركديه أسواني مركزة بغطاء خشبي فاخر. صبّ ٤٠ مل فوق الثلج وأضف ماءً فواراً أو بارداً لصناعة مشروبك المفضل في المنزل خلال ثوانٍ.',
    ingredients: ['خلاصة كركديه طبيعية ٣ أضعاف', 'قشر لايم', 'سكر قصب طبيعي خفيف جداً'],
    steepTime: '٢٤ ساعة استخلاص مركز',
    servingNote: 'يُخفف بنسبة ١ إلى ٤ بالماء البارد أو الصودا.',
    badge: 'جديد',
    image: '/src/assets/images/product_concentrate_bottle_1797963044567.jpg',
    tint: [350, 1.08, 0.92],
    backdrop: 'rgb(245, 224, 212)',
    labelColor: '#f8e2c8',
    glassLine1: 'مركز',
    glassLine2: 'الكركديه',
    variants: [
      { id: '250ml', label: '٢٥٠ مل', volume: 'يكفي ٦ أكواب', priceEGP: 185 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'يكفي ١٢ كوباً', priceEGP: 310 },
    ],
  },
  {
    id: 'pomegranate-rosemary',
    name: 'رمان وإكليل الجبل',
    subtitle: 'توت رمان طبيعي · روزماري عطري · فوار خفيف',
    category: 'botanical',
    categoryLabel: 'إكسير عشبي',
    description:
      'إكسير موسمي يجمع عصير الرمان القاني مع عطر إكليل الجبل الطازج ونفحات التوابل الهادئة لمشروب مسائي فاخر بدون كحول.',
    ingredients: ['عصير رمان طبيعي', 'إكليل الجبل طازج', 'نقع بتلات الورد'],
    steepTime: '١٨ ساعة نقع بارد',
    servingNote: 'يُقدّم في كوب طويل مع غصن روزماري وحبات رمان.',
    image: '/src/assets/images/product_pomegranate_rosemary_1797963622350.jpg',
    tint: [338, 0.95, 0.85],
    backdrop: 'rgb(242, 194, 200)',
    labelColor: '#f8e2c8',
    glassLine1: 'رمان',
    glassLine2: 'وروزماري',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 110 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 148 },
    ],
  },
  {
    id: 'lavender-chamomile',
    name: 'بابونج ولافندر مهدئ',
    subtitle: 'خالي من الكافيين · استرخاء مسائي',
    category: 'botanical',
    categoryLabel: 'إكسير عشبي',
    description:
      'مشروب مسائي ناعم يمزج أزهار البابونج الذهبية مع عطر اللافندر الهادئ ولمسة عسل سدر خفيفة لتجربة استرخاء باردة بعد يوم مزدحم.',
    ingredients: ['أزهار بابونج كاملة', 'بتلات لافندر طبيعي', 'لمسة عسل سدر'],
    steepTime: '١٤ ساعة نقع بارد',
    servingNote: 'يُشرب بارداً مساءً لتهدئة الأعصاب.',
    image: '/src/assets/images/product_lavender_chamomile_1797963624768.jpg',
    tint: [268, 0.56, 0.96],
    backdrop: 'rgb(225, 214, 238)',
    labelColor: '#f8e2c8',
    glassLine1: 'بابونج',
    glassLine2: 'ولافندر',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 105 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 142 },
    ],
  },
  {
    id: 'peach-oolong',
    name: 'أولونج بالخوخ الأبيض',
    subtitle: 'زهور ناعمة · فاكهي متوازن',
    category: 'iced-tea',
    categoryLabel: 'شاي مثلج',
    description:
      'أوراق شاي أولونج نصف مؤكسدة ممزوجة بنكهة الخوخ الأبيض الناضج لتوازن استثنائي بين الحلاوة الطبيعية والعطر الزهري.',
    ingredients: ['شاي أولونج فاخر', 'مستخلص خوخ أبيض طبيعي', 'مياه نقية'],
    steepTime: '١٥ ساعة نقع بارد',
    servingNote: 'مثالي مع وجبات الغداء الخفيفة والسلطات.',
    image: '/src/assets/images/product_peach_oolong_1797963625023.jpg',
    tint: [22, 0.92, 1.15],
    backdrop: 'rgb(248, 206, 174)',
    labelColor: '#5a2a08',
    glassLine1: 'أولونج',
    glassLine2: 'بالخوخ',
    variants: [
      { id: '330ml', label: '٣٣٠ مل', volume: 'زجاجة مفردة', priceEGP: 100 },
      { id: '500ml', label: '٥٠٠ مل', volume: 'حجم كبير', priceEGP: 138 },
      { id: 'pack6', label: 'عبوة ٦ زجاجات', volume: '٣٣٠ مل × ٦', priceEGP: 540 },
    ],
  },
  {
    id: 'summer-party-pack',
    name: 'باقة اللمة الصيفية',
    subtitle: '١٢ زجاجة متنوعة · شحن مجاني فوري',
    category: 'multipack',
    categoryLabel: 'عبوات التوفير',
    description:
      'باقة مصممة للقاءات الأصدقاء والمكاتب: ٣ زجاجات من كل نكهة أساسية تصل إليك في صندوق مبرد جاهز للتقديم مباشرة مع توصيل مجاني.',
    ingredients: ['٣ كركديه · ٣ فراشة زرقاء · ٣ زنجبيل · ٣ أخضر بالنعناع'],
    steepTime: '١٢ زجاجة × ٣٣٠ مل',
    servingNote: 'توصيل مجاني داخل القاهرة الكبرى والجيزة والإسكندرية.',
    badge: 'توصيل مجاني',
    image: '/src/assets/images/product_summer_party_pack_1797963625902.jpg',
    tint: [160, 0.65, 0.88],
    backdrop: 'rgb(198, 226, 218)',
    labelColor: '#f8e2c8',
    glassLine1: 'باقة',
    glassLine2: 'اللمة',
    variants: [
      { id: 'pack12', label: '١٢ زجاجة', volume: '٣٣٠ مل × ١٢', priceEGP: 890 },
      { id: 'pack24', label: '٢٤ زجاجة', volume: 'مناسبة كبيرة', priceEGP: 1680 },
    ],
  },
];

export interface GovernorateOption {
  id: string;
  name: string;
  feeEGP: number;
  eta: string;
}

export const GOVERNORATES: GovernorateOption[] = [
  { id: 'cairo', name: 'القاهرة الكبرى', feeEGP: 40, eta: 'خلال ٢٤ ساعة (توصيل مبرد)' },
  { id: 'giza', name: 'الجيزة والشيخ زايد وأكتوبر', feeEGP: 40, eta: 'خلال ٢٤ ساعة (توصيل مبرد)' },
  { id: 'alex', name: 'الإسكندرية', feeEGP: 55, eta: 'خلال ٢٤ - ٤٨ ساعة' },
  { id: 'delta', name: 'الدلتا ومدن القناة', feeEGP: 65, eta: 'خلال ٢ - ٣ أيام عمل' },
  { id: 'upper', name: 'الصعيد وباقي المحافظات', feeEGP: 75, eta: 'خلال ٣ - ٤ أيام عمل' },
];

export const FREE_SHIPPING_THRESHOLD = 450;

export const PROMO_CODES: Record<string, { type: 'percent' | 'shipping'; value: number; label: string }> = {
  BASKER10: { type: 'percent', value: 10, label: 'خصم ١٠٪ على المنتجات' },
  'باسكر10': { type: 'percent', value: 10, label: 'خصم ١٠٪ على المنتجات' },
  FREE: { type: 'shipping', value: 100, label: 'توصيل مجاني بالكامل' },
};

export interface CustomerVoice {
  id: string;
  name: string;
  location: string;
  flavor: string;
  quote: string;
}

export const CUSTOMER_VOICES: CustomerVoice[] = [
  {
    id: 'v1',
    name: 'مريم عبد الرحمن',
    location: 'الزمالك، القاهرة',
    flavor: 'كركديه أسواني باللايم',
    quote: 'أول مرة أجرب كركديه بارد بدون طعم السكر الزائد. وصلني مبرد تماماً في نفس اليوم وطعم البتلات طبيعي جداً.',
  },
  {
    id: 'v2',
    name: 'كريم المنياوي',
    location: 'سموحة، الإسكندرية',
    flavor: 'صندوق التذوق الرباعي',
    quote: 'طلبت صندوق التذوق مع الدفع عبر إنستا باي وكان الإجراء سهلاً جداً. زهرة الفراشة الزرقاء أبهرت كل ضيوفنا.',
  },
  {
    id: 'v3',
    name: 'نورهان فتحي',
    location: 'الشيخ زايد، الجيزة',
    flavor: 'زنجبيل طازج ولايم',
    quote: 'الشاي الأخضر والزنجبيل بقوا أساسيين عندي في المكتب بدل المشروبات الغازية. التغليف الزجاجي أنيق وعملي.',
  },
];

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}
