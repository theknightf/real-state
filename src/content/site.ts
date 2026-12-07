/**
 * ALL copy, numbers and contact details live here.
 *
 * Everything below is PLACEHOLDER / "Sample content". Nothing here is a real figure,
 * award, partnership, price, address or legal claim. Replace it before publishing.
 * Every user-visible string is { en, ar } so the EN/AR toggle works with no other code changes.
 */
export type Lang = 'en' | 'ar'
export type L = { en: string; ar: string }
const l = (en: string, ar: string): L => ({ en, ar })

export const SAMPLE_TAG = l('Sample content', 'محتوى تجريبي')

export const site = {
  brand: {
    name: 'OLEA', // placeholder brand — change here only
    wordmarkSub: 'RESIDENCES',
    suffix: l('RESIDENCES', 'ريزيدنس'),
    company: l('Olea Developments (placeholder name)', 'أوليا للتطوير العقاري (اسم تجريبي)'),
    tagline: l('Live above, in silence', 'عِش في الأعلى، في هدوء'),
  },

  /** Contact — placeholders. WhatsApp number: digits only, with country code. */
  contact: {
    whatsapp: '201000000000', // PLACEHOLDER
    phone: '+20 100 000 0000', // PLACEHOLDER
    email: 'hello@example.com', // PLACEHOLDER
    address: l('Sample address, New Cairo, Egypt', 'عنوان تجريبي، القاهرة الجديدة، مصر'),
    hours: l('Sales gallery: daily 10:00 – 20:00 (sample)', 'معرض المبيعات: يوميًا ١٠:٠٠ – ٢٠:٠٠ (تجريبي)'),
    whatsappMessage: l('Hello, I would like to book a visit.', 'مرحبًا، أودّ حجز زيارة.'),
  },

  nav: [
    { id: 'intro', label: l('Projects', 'المشروع') },
    { id: 'units', label: l('Units', 'الوحدات') },
    { id: 'amenities', label: l('Amenities', 'المرافق') },
    { id: 'location', label: l('Location', 'الموقع') },
    { id: 'contact', label: l('Contact', 'تواصل') },
  ],
  cta: l('Book a visit', 'احجز زيارة'),

  hero: {
    kicker: l('LAKESIDE PENTHOUSE · TOP FLOOR', 'بنتهاوس على البحيرة · الطابق الأخير'),
    titleBold: l('Live above,', 'عِش في الأعلى،'),
    titleAccent: l('in silence', 'في هدوء'),
    sub: l('A top-floor residence above the lake, the palms and the city skyline.', 'مسكن في الطابق الأخير يطلّ على البحيرة والنخيل وأفق المدينة.'),
    hint: l('TAP THE PENTHOUSE TO ENTER', 'اضغط على البنتهاوس للدخول'),
    scroll: l('Scroll', 'مرّر'),
    penthouse: l('Penthouse', 'بنتهاوس'),
    enter: l('enter', 'ادخل'),
    soon: l('Coming soon', 'قريبًا'),
    otherUnits: [
      { id: 'villa', label: l('Villa', 'فيلا') },
      { id: 'apartment', label: l('Apartment', 'شقة') },
    ],
  },

  /**
   * Chapters of the single tour video (raw/tour.mp4, 15.04 s). `at` / `thumb` are SOURCE seconds.
   * Copy is original sample copy: BOLD WIDE words + an italic serif accent.
   */
  tour: {
    chapters: [
      { id: 'aerial', at: 0, thumb: 0.4, bold: l('THE LAKE,', 'البحيرة،'), accent: l('in silence', 'في هدوء'), title: l('Aerial', 'من الأعلى'), desc: l('A compound of water, palms and light.', 'مجمّع من الماء والنخيل والضوء.') },
      { id: 'arrival', at: 2.2, thumb: 3.6, bold: l('THE TOWER,', 'البرج،'), accent: l('from above', 'من الأعلى'), title: l('Arrival', 'الوصول'), desc: l('Gliding down to the top-floor terrace.', 'هبوط هادئ نحو تراس الطابق الأخير.') },
      { id: 'entrance', at: 4.4, thumb: 5.0, bold: l('A DOOR', 'باب'), accent: l('to the horizon', 'على الأفق'), title: l('Entrance', 'المدخل'), desc: l('Folding glass opens the whole room.', 'زجاج قابل للطي يفتح المكان بالكامل.') },
      { id: 'living', at: 5.6, thumb: 6.2, bold: l('A ROOM', 'غرفة'), accent: l('full of light', 'مليئة بالضوء'), title: l('Living room', 'غرفة المعيشة'), desc: l('Low sofas under a warm timber ceiling.', 'أرائك منخفضة تحت سقف خشبي دافئ.') },
      { id: 'kitchen', at: 7.1, thumb: 7.8, bold: l('AN ISLAND', 'جزيرة'), accent: l('in stone', 'من الحجر'), title: l('Kitchen', 'المطبخ'), desc: l('A stone island at the heart of the home.', 'جزيرة حجرية في قلب المنزل.') },
      { id: 'dining', at: 8.8, thumb: 9.4, bold: l('A TABLE', 'طاولة'), accent: l('for long evenings', 'لأمسيات طويلة'), title: l('Dining', 'الطعام'), desc: l('Dinner with the sunset at the window.', 'عشاء والغروب على النافذة.') },
      { id: 'balcony', at: 10.6, thumb: 13.8, bold: l('THE GARDEN,', 'الحديقة،'), accent: l('at your feet', 'عند قدميك'), title: l('Balcony', 'الشرفة'), desc: l('The whole compound, from your terrace.', 'المجمّع كله من شرفتك.') },
    ],
    /** source second where the walk-in starts after pressing "Penthouse" */
    enterAt: 4.4,
    /** the balcony detail panel appears from here; motion is slowed after it */
    balconyPanelAt: 12.4,
    penthouse: l('Penthouse', 'بنتهاوس'),
    hint: l('SCROLL · DRAG · ← →', 'مرّر · اسحب · ← →'),
    compound: l('← Compound', '← المجمّع'),
    details: l('Details ↓', 'التفاصيل ↓'),
    auto: l('Auto-tour', 'جولة تلقائية'),
    pause: l('Pause', 'إيقاف مؤقت'),
    play: l('Play', 'تشغيل'),
    loading: l('LOADING FOOTAGE', 'جارٍ تحميل المشهد'),
    panel: {
      kicker: l('SAMPLE UNIT', 'وحدة تجريبية'),
      name: l('Penthouse P-01', 'بنتهاوس P-01'),
      rows: [
        { k: l('Floor', 'الطابق'), v: l('Top floor (sample)', 'الطابق الأخير (تجريبي)') },
        { k: l('Area', 'المساحة'), v: l('320 m² (sample)', '٣٢٠ م² (تجريبي)') },
        { k: l('Bedrooms', 'غرف النوم'), v: l('4 (sample)', '٤ (تجريبي)') },
        { k: l('Bathrooms', 'الحمامات'), v: l('5 (sample)', '٥ (تجريبي)') },
        { k: l('View', 'الإطلالة'), v: l('Lake & gardens', 'البحيرة والحدائق') },
        { k: l('Finishes', 'التشطيبات'), v: l('Stone, oak, bronze glazing (sample)', 'حجر، بلوط، زجاج برونزي (تجريبي)') },
      ],
      features: [l('Wrap-around terrace', 'تراس محيط'), l('Folding glass walls', 'جدران زجاجية قابلة للطي'), l('Stone kitchen island', 'جزيرة مطبخ حجرية'), l('Timber ceilings', 'أسقف خشبية')],
      backInside: l('← Back inside', '← العودة للداخل'),
      backCompound: l('Back to compound', 'العودة للمجمّع'),
      book: l('Book a visit', 'احجز زيارة'),
    },
  },

  intro: {
    kicker: l('THE PROJECT', 'المشروع'),
    boldA: l('Homes built around', 'منازل مبنية حول'),
    accent: l('stillness', 'السكينة'),
    boldB: l('water, light and air.', 'الماء والضوء والهواء.'),
    body: l(
      'Sample content. A short paragraph describing the development, its philosophy and what makes it different. Replace this with the real project story approved by the developer.',
      'محتوى تجريبي. فقرة قصيرة تصف المشروع وفلسفته وما يميّزه. استبدلها بقصة المشروع المعتمدة من المطوّر.',
    ),
  },

  units: {
    kicker: l('UNIT TYPES', 'أنواع الوحدات'),
    title: l('Choose your', 'اختر'),
    accent: l('residence', 'مسكنك'),
    sample: true,
    explore: l('Explore', 'استكشف'),
    soon: l('Coming soon', 'قريبًا'),
    live: l('Available', 'متاح'),
    labels: { area: l('Area', 'المساحة'), beds: l('Bedrooms', 'غرف النوم'), baths: l('Bathrooms', 'الحمامات') },
    items: [
      {
        id: 'penthouse',
        live: true,
        name: l('Penthouse', 'بنتهاوس'),
        area: '320 m²', // sample
        beds: 4,
        baths: 5,
        features: [l('Double-height living room', 'معيشة بارتفاع مزدوج'), l('Private roof terrace', 'تراس خاص على السطح'), l('Open kitchen & island', 'مطبخ مفتوح مع جزيرة'), l('Lake & skyline view', 'إطلالة على البحيرة والأفق')],
        image: 'kitchen',
      },
      {
        id: 'villa',
        live: false,
        name: l('Villa', 'فيلا'),
        area: '450 m²', // sample
        beds: 5,
        baths: 6,
        features: [l('Private garden', 'حديقة خاصة'), l('Garage for two cars', 'جراج لسيارتين'), l('Family lounge', 'صالة عائلية'), l('Lake access', 'وصول للبحيرة')],
        image: 'aerial',
      },
      {
        id: 'apartment',
        live: false,
        name: l('Apartment', 'شقة'),
        area: '140 m²', // sample
        beds: 2,
        baths: 2,
        features: [l('Open-plan living', 'معيشة مفتوحة'), l('Balcony', 'شرفة'), l('Built-in wardrobes', 'دواليب مدمجة'), l('Shared gardens', 'حدائق مشتركة')],
        image: 'tower',
      },
    ],
  },

  penthouse: {
    id: 'penthouse',
    kicker: l('THE PENTHOUSE', 'البنتهاوس'),
    title: l('Top floor,', 'الطابق الأخير،'),
    accent: l('all yours', 'لك وحدك'),
    body: l('Sample content. Describe the penthouse: its layout, materials and the experience of living at the top of the building.', 'محتوى تجريبي. صِف البنتهاوس: التصميم والخامات وتجربة السكن في أعلى المبنى.'),
    specsTitle: l('Specifications', 'المواصفات'),
    specs: [
      { k: l('Built-up area', 'المساحة المبنية'), v: l('320 m² (sample)', '٣٢٠ م² (تجريبي)') },
      { k: l('Terrace', 'التراس'), v: l('120 m² (sample)', '١٢٠ م² (تجريبي)') },
      { k: l('Bedrooms', 'غرف النوم'), v: '4' },
      { k: l('Bathrooms', 'الحمامات'), v: '5' },
      { k: l('Ceiling height', 'ارتفاع السقف'), v: l('5.2 m living (sample)', '٥٫٢ م في المعيشة (تجريبي)') },
      { k: l('Parking', 'مواقف السيارات'), v: l('2 spaces (sample)', 'موقفان (تجريبي)') },
      { k: l('Delivery', 'موعد التسليم'), v: l('To be announced', 'يُعلن لاحقًا') },
    ],
    planTitle: l('Floor plan', 'مخطط الطابق'),
    planNote: l('Floor-plan placeholder. Upload the real drawing.', 'مكان مخصص للمخطط. ارفع الرسم الفعلي.'),
    rooms: [l('Living', 'المعيشة'), l('Kitchen', 'المطبخ'), l('Dining', 'الطعام'), l('Terrace', 'التراس'), l('Master', 'الرئيسية'), l('Bed 2', 'غرفة ٢'), l('Bed 3', 'غرفة ٣')],
    featuresTitle: l('Key features', 'أهم المميزات'),
    features: [
      { t: l('Floor-to-ceiling glass', 'زجاج من الأرض للسقف'), d: l('Sample text about the glazing and the light it brings in.', 'نص تجريبي عن الزجاج والإضاءة الطبيعية.') },
      { t: l('Kitchen island', 'جزيرة المطبخ'), d: l('Sample text about the open kitchen and finishes.', 'نص تجريبي عن المطبخ المفتوح والتشطيبات.') },
      { t: l('Roof terrace', 'تراس السطح'), d: l('Sample text about the terrace and the panoramic view.', 'نص تجريبي عن التراس والإطلالة البانورامية.') },
      { t: l('Private entrance', 'مدخل خاص'), d: l('Sample text about the private lift lobby.', 'نص تجريبي عن مدخل المصعد الخاص.') },
    ],
    galleryTitle: l('Gallery', 'المعرض'),
    galleryNote: l('Stills taken from the project footage.', 'لقطات مأخوذة من فيديو المشروع.'),
    gallery: [
      { src: 'entrance', alt: l('Entrance hall', 'مدخل الوحدة') },
      { src: 'living', alt: l('Living room', 'غرفة المعيشة') },
      { src: 'kitchen', alt: l('Kitchen island', 'جزيرة المطبخ') },
      { src: 'dining', alt: l('Dining area', 'منطقة الطعام') },
      { src: 'doors', alt: l('Terrace', 'التراس') },
      { src: 'balcony', alt: l('View over the lake', 'إطلالة على البحيرة') },
    ],
    cta: l('Book a private viewing', 'احجز معاينة خاصة'),
    replay: l('Replay the tour ↑', 'أعد الجولة ↑'),
  },

  amenities: {
    kicker: l('AMENITIES', 'المرافق'),
    title: l('Everything', 'كل ما'),
    accent: l('close by', 'تحتاجه قريبًا'),
    items: [
      { icon: 'lake', t: l('Lake', 'البحيرة'), d: l('Sample: a landscaped lake promenade.', 'تجريبي: ممشى على البحيرة.') },
      { icon: 'garden', t: l('Gardens', 'الحدائق'), d: l('Sample: shared gardens and palm courts.', 'تجريبي: حدائق مشتركة وساحات نخيل.') },
      { icon: 'club', t: l('Clubhouse', 'النادي'), d: l('Sample: lounge, pool and residents’ café.', 'تجريبي: صالة ومسبح ومقهى للسكان.') },
      { icon: 'gym', t: l('Gym', 'النادي الرياضي'), d: l('Sample: a fully equipped fitness studio.', 'تجريبي: استوديو لياقة مجهّز.') },
      { icon: 'kids', t: l('Kids area', 'منطقة الأطفال'), d: l('Sample: safe, shaded play areas.', 'تجريبي: ملاعب آمنة ومظلّلة.') },
      { icon: 'security', t: l('Security', 'الأمن'), d: l('Sample: gated access, 24/7 team.', 'تجريبي: بوابات وفريق على مدار الساعة.') },
    ],
  },

  location: {
    kicker: l('LOCATION', 'الموقع'),
    title: l('Well', 'في قلب'),
    accent: l('connected', 'الاتصال'),
    mapNote: l('Map placeholder. Embed the real map here.', 'مكان مخصص للخريطة. أضف الخريطة الفعلية.'),
    pin: l('The project', 'المشروع'),
    distancesTitle: l('Distances (sample)', 'المسافات (تجريبي)'),
    distances: [
      { t: l('Main ring road', 'الطريق الدائري'), m: l('5 min', '٥ دقائق') },
      { t: l('International school', 'مدرسة دولية'), m: l('10 min', '١٠ دقائق') },
      { t: l('Shopping mall', 'مركز تسوّق'), m: l('12 min', '١٢ دقيقة') },
      { t: l('Hospital', 'مستشفى'), m: l('15 min', '١٥ دقيقة') },
      { t: l('Airport', 'المطار'), m: l('35 min', '٣٥ دقيقة') },
    ],
  },

  payment: {
    kicker: l('PAYMENT PLANS', 'خطط السداد'),
    title: l('Flexible', 'خطط'),
    accent: l('plans', 'مرنة'),
    from: l('Starting from', 'تبدأ من'),
    price: l('EGP X,XXX,XXX', 'ج.م X,XXX,XXX'), // placeholder, no real price
    priceNote: l('Price placeholder. Not an offer.', 'سعر تجريبي. ليس عرضًا.'),
    plans: [
      { t: l('Plan A', 'الخطة أ'), down: '10%', years: '8', note: l('Sample plan', 'خطة تجريبية') },
      { t: l('Plan B', 'الخطة ب'), down: '20%', years: '6', note: l('Sample plan', 'خطة تجريبية') },
      { t: l('Plan C', 'الخطة ج'), down: '30%', years: '5', note: l('Sample plan', 'خطة تجريبية') },
    ],
    down: l('down payment', 'مقدّم'),
    years: l('years', 'سنوات'),
    disclaimer: l('Sample content. Final prices, terms and availability are set by the developer.', 'محتوى تجريبي. الأسعار والشروط والتوفّر يحددها المطوّر.'),
  },

  story: {
    kicker: l('THE DEVELOPER', 'المطوّر'),
    title: l('A developer with a', 'مطوّر بـ'),
    accent: l('long view', 'نظرة بعيدة'),
    body: l('Sample content. Tell the developer’s story: values, approach to design and delivery. Do not publish figures that are not verified.', 'محتوى تجريبي. احكِ قصة المطوّر وقيمه ونهجه. لا تنشر أرقامًا غير موثّقة.'),
    sampleNote: l('Sample numbers, replace with verified figures.', 'أرقام تجريبية، استبدلها بأرقام موثّقة.'),
    counters: [
      { n: 15, suffix: '+', t: l('Years (sample)', 'سنة (تجريبي)') },
      { n: 12, suffix: '', t: l('Projects (sample)', 'مشروع (تجريبي)') },
      { n: 3200, suffix: '+', t: l('Homes (sample)', 'منزل (تجريبي)') },
      { n: 98, suffix: '%', t: l('Sample metric', 'مؤشر تجريبي') },
    ],
  },

  faq: {
    kicker: l('FAQ', 'أسئلة شائعة'),
    title: l('Questions,', 'أسئلتكم،'),
    accent: l('answered', 'بالإجابات'),
    items: [
      { q: l('When is delivery? (sample)', 'متى موعد التسليم؟ (تجريبي)'), a: l('Sample answer. Add the delivery schedule confirmed by the developer.', 'إجابة تجريبية. أضف جدول التسليم المعتمد.') },
      { q: l('What payment plans are available? (sample)', 'ما خطط السداد المتاحة؟ (تجريبي)'), a: l('Sample answer. Describe the plans once they are approved.', 'إجابة تجريبية. صِف الخطط بعد اعتمادها.') },
      { q: l('Can I visit the site? (sample)', 'هل يمكنني زيارة الموقع؟ (تجريبي)'), a: l('Sample answer. Use the booking form to arrange a visit.', 'إجابة تجريبية. استخدم نموذج الحجز لترتيب زيارة.') },
      { q: l('Which units are available now? (sample)', 'ما الوحدات المتاحة الآن؟ (تجريبي)'), a: l('Sample answer. The Penthouse is available to explore; Villa and Apartment are coming soon.', 'إجابة تجريبية. البنتهاوس متاح للاستكشاف، والفيلا والشقة قريبًا.') },
      { q: l('Is the footage the final design? (sample)', 'هل المشهد هو التصميم النهائي؟ (تجريبي)'), a: l('Sample answer. Clarify what is an artist impression and what is built.', 'إجابة تجريبية. وضّح ما هو تصور فني وما هو منفّذ.') },
    ],
  },

  form: {
    kicker: l('BOOK A VISIT', 'احجز زيارة'),
    title: l('Come and', 'تعال و'),
    accent: l('see it', 'شاهده'),
    body: l('Leave your details and the sales team will contact you. (Sample form, not connected to a backend yet.)', 'اترك بياناتك وسيتواصل معك فريق المبيعات. (نموذج تجريبي غير متصل بخادم بعد.)'),
    fields: {
      name: l('Full name', 'الاسم الكامل'),
      phone: l('Phone', 'الهاتف'),
      email: l('Email', 'البريد الإلكتروني'),
      unit: l('Unit of interest', 'الوحدة المطلوبة'),
      date: l('Preferred date', 'التاريخ المفضل'),
      message: l('Message (optional)', 'رسالة (اختياري)'),
      consent: l('I agree to be contacted about this project.', 'أوافق على التواصل معي بخصوص المشروع.'),
    },
    units: [l('Penthouse', 'بنتهاوس'), l('Villa', 'فيلا'), l('Apartment', 'شقة')],
    submit: l('Send request', 'إرسال الطلب'),
    sending: l('Sending…', 'جارٍ الإرسال…'),
    whatsapp: l('Chat on WhatsApp', 'تحدّث عبر واتساب'),
    ok: l('Thank you. Your request was received (demo: nothing was sent).', 'شكرًا. تم استلام طلبك (تجريبي: لم يُرسل شيء).'),
    errors: {
      required: l('This field is required.', 'هذا الحقل مطلوب.'),
      phone: l('Enter a valid phone number.', 'أدخل رقم هاتف صحيحًا.'),
      email: l('Enter a valid email.', 'أدخل بريدًا إلكترونيًا صحيحًا.'),
      consent: l('Please accept to continue.', 'يرجى الموافقة للمتابعة.'),
    },
  },

  footer: {
    rights: l('© Placeholder company. All rights reserved.', '© شركة تجريبية. جميع الحقوق محفوظة.'),
    legal: l('Sample content. Not an offer. Replace with legal text approved by the developer.', 'محتوى تجريبي. ليس عرضًا. استبدله بنص قانوني معتمد.'),
    privacy: l('Privacy', 'الخصوصية'),
    terms: l('Terms', 'الشروط'),
  },

  ui: {
    langSwitch: l('العربية', 'English'),
    menu: l('Menu', 'القائمة'),
    close: l('Close', 'إغلاق'),
    skip: l('Skip to content', 'تخطّى إلى المحتوى'),
    sound: l('Sample', 'تجريبي'),
  },
}

/** Pick the string for a language. */
export const tr = (v: L, lang: Lang) => v[lang] ?? v.en

/** Gallery / card stills (generated by scripts/make-stills.mjs into public/stills/). */
export const stillUrl = (name: string, w: 'lg' | 'sm' = 'lg') => `${import.meta.env.BASE_URL}stills/${name}-${w}.webp`
