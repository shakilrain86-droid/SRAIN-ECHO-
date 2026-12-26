import type { AppLanguage, FeedbackCategory } from '../types';

export interface AboutLocaleCopy {
  menuChatLabel: string;
  sectionAbout: string;
  headingAppRole: string;
  descriptionLead: string;
  descriptionBody: string;
  labelDeveloper: string;
  labelVersion: string;
  labelCreated: string;
  labelEngine: string;
  engineValue: string;
  createdValue: string;
  sectionFeatures: string;
  features: Array<{ title: string; desc: string }>;
  sectionFreeVsPro: string;
  presetsBadge: string;
  guestFreeTitle: string;
  guestFreeBadge: string;
  guestFreeItems: string[];
  proTitle: string;
  proBadge: string;
  proItems: string[];
  viewProPlansBtn: string;
  sectionQuality: string;
  qualityItems: Array<{ title: string; detail: string }>;
  footerChatTitle: string;
  footerChatDesc: string;
  footerChatBtn: string;
  // Plans comparison table
  plansCompareHeading: string;
  plansFeatureCol: string;
  plansGuestCol: string;
  plansFreeCol: string;
  plansProCol: string;
  plansRows: Array<{ label: string; guest: string; free: string; pro: string }>;
}

const ABOUT_COPY: Record<AppLanguage, AboutLocaleCopy> = {
  en: {
    menuChatLabel: 'Feedback & Chat',
    sectionAbout: 'About SRAIN ECHO',
    headingAppRole: 'Mobile Studio Voice Recorder',
    descriptionLead: 'SRAIN ECHO is a clean, noise-free studio voice recorder and stereo echo mastering app',
    descriptionBody: 'crafted for naat, ghazal, poetry, podcasts, YouTube narration, and daily voice notes. Everything runs smoothly right inside your browser with private on-device storage.',
    labelDeveloper: 'Developer',
    labelVersion: 'Version',
    labelCreated: 'Created',
    labelEngine: 'Audio Engine',
    engineValue: 'Stereo Web Audio DSP',
    createdValue: 'December 2026',
    sectionFeatures: 'Studio Features',
    features: [
      { title: 'Noise-Free Studio DSP Engine', desc: 'Deep soft noise gate, nasal trim, hiss guard, de-esser, and smooth vocal compression.' },
      { title: '22 Echo & Voice Presets', desc: '5 clean starter presets plus 17 Premier hall, broadcast & voice converters.' },
      { title: 'Live Stereo L/R Meters', desc: 'Real-time 24-band spectrum bars with segmented peak-hold indicators.' },
      { title: 'Clean WAV & MP3 Downloads', desc: 'One-tap Original (dry) or Echo Master downloads straight to your device.' },
      { title: 'Own Audio Upload + Echo', desc: 'Import MP3, WAV, M4A, or OGG files and apply studio echo effects cleanly.' },
      { title: '6 Languages (Native Fonts & RTL)', desc: 'English, Arabic (RTL), Nepali, Urdu (RTL), Hindi & Roman Urdu.' },
    ],
    sectionFreeVsPro: 'Free vs. Pro (Premium)',
    presetsBadge: '22 Presets',
    guestFreeTitle: 'Guest & Free Plan',
    guestFreeBadge: '2 / 5 Presets',
    guestFreeItems: [
      'Guest: Original Clean + Basic Clean Echo (no login needed)',
      'Free Login: 5 crisp starter studio & podcast presets',
      'Clean WAV & MP3 downloads with soft noise gate',
    ],
    proTitle: 'Pro (Premium)',
    proBadge: 'All 22 Presets',
    proItems: [
      'Golden Premier Hall Echo & Concert Stage Echo',
      'Broadcast Auto-Level Master & Cinema Narrator',
      'Male, Female, Child & Epic Giant Voice Converters',
    ],
    viewProPlansBtn: 'View Pro Plans',
    sectionQuality: 'Studio Quality Standards',
    qualityItems: [
      { title: 'Soft Noise Gate', detail: 'Silences room hiss between words without chopping natural vocal endings.' },
      { title: 'De-Esser, Nasal Trim & Hiss Guard', detail: 'Tames sharp S-sounds, breath noise, and preamp hiss for silky audio.' },
      { title: 'Damped Stereo Ping-Pong Echo', detail: 'Warm left-right reflections keep your lead voice crisp and centered.' },
      { title: 'True-Peak Limiter', detail: 'Protects recordings from clipping and distortion on phone speakers.' },
      { title: 'Instant Default Reset', detail: 'One-tap recovery in Settings restores clean studio settings safely.' },
    ],
    footerChatTitle: 'Feedback, Review & Support Chat',
    footerChatDesc: 'Found a mistake, want a new feature, or want to rate the app? Send a message straight to Admin.',
    footerChatBtn: 'Open Chat & Review',
    plansCompareHeading: 'What You Get By Account Level',
    plansFeatureCol: 'Feature',
    plansGuestCol: 'Guest',
    plansFreeCol: 'Login',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'Studio Recording + Pause/Resume', guest: 'Yes', free: 'Yes', pro: 'Yes' },
      { label: 'Echo & Voice Presets', guest: '2 / 22', free: '5 / 22', pro: '11 → 22' },
      { label: 'WAV & MP3 Downloads', guest: 'Yes', free: 'Yes', pro: 'Yes' },
      { label: 'Upload Audio + Apply Echo', guest: 'Basic', free: 'Yes', pro: 'Full' },
      { label: 'Male / Female / Child Converters', guest: '—', free: '—', pro: 'Included' },
      { label: 'Profile Photo & Saved History', guest: '—', free: 'Yes', pro: 'Yes' },
    ],
  },
  hi: {
    menuChatLabel: 'चैट और फ़ीडबैक',
    sectionAbout: 'SRAIN ECHO के बारे में',
    headingAppRole: 'मोबाइल स्टूडियो वॉइस रिकॉर्डर',
    descriptionLead: 'SRAIN ECHO एक साफ़, नॉइज़-फ़्री स्टूडियो वॉइस रिकॉर्डर और स्टीरियो इको मास्टरिंग ऐप है,',
    descriptionBody: 'जो नात, ग़ज़ल, शायरी, पॉडकास्ट, यूट्यूब वॉइसओवर और रोज़ाना वॉइस नोट्स के लिए बनाया गया है। पूरा सिस्टम तेज़ी से आपके ब्राउज़र में सुरक्षित लोकल स्टोरेज के साथ चलता है।',
    labelDeveloper: 'डेवलपर',
    labelVersion: 'वर्ज़न',
    labelCreated: 'निर्माण तिथि',
    labelEngine: 'ऑडियो इंजन',
    engineValue: 'स्टीरियो वेब ऑडियो DSP',
    createdValue: 'दिसंबर 2026',
    sectionFeatures: 'स्टूडियो फ़ीचर्स',
    features: [
      { title: 'नॉइज़-फ़्री स्टूडियो DSP इंजन', desc: 'सॉफ़्ट नॉइज़ गेट, नोज़/ब्रेथ ट्रिम, हिस गार्ड, डी-एस्सर और स्मूथ कंप्रेसर।' },
      { title: '22 इको और वॉइस प्रीसेट', desc: '5 साफ़ स्टार्टर प्रीसेट और 17 प्रीमियर हॉल, ब्रॉडकास्ट व वॉइस कन्वर्टर।' },
      { title: 'लाइव स्टीरियो L/R मीटर', desc: 'रियल-टाइम 24-बैंड स्पेक्ट्रम और पीक-होल्ड इंडिकेटर।' },
      { title: 'साफ़ WAV और MP3 डाउनलोड', desc: 'एक टैप में ओरिजिनल (बिना इको) या इको मास्टर डाउनलोड।' },
      { title: 'अपना ऑडियो अपलोड + इको', desc: 'MP3, WAV, M4A या OGG जोड़ें और स्टूडियो इको लगाएँ।' },
      { title: '6 भाषाएँ (सही फ़ॉन्ट व RTL)', desc: 'English, Arabic (RTL), Nepali, Urdu (RTL), Hindi और Roman Urdu।' },
    ],
    sectionFreeVsPro: 'फ्री बनाम Pro (प्रीमियम)',
    presetsBadge: '22 प्रीसेट',
    guestFreeTitle: 'गेस्ट और फ्री प्लान',
    guestFreeBadge: '2 / 5 प्रीसेट',
    guestFreeItems: [
      'बिना लॉगिन (गेस्ट): Original Clean + Basic Clean Echo',
      'फ्री लॉगिन: 5 बेहतरीन स्टूडियो और पॉडकास्ट प्रीसेट',
      'नॉइज़ गेट के साथ साफ़ WAV और MP3 डाउनलोड',
    ],
    proTitle: 'Pro (प्रीमियम सब्सक्रिप्शन)',
    proBadge: 'सभी 22 प्रीसेट',
    proItems: [
      'Golden Premier Hall Echo और Concert Stage Echo',
      'Broadcast Auto-Level Master और Cinema Narrator',
      'लड़का, लड़की, बच्चा और Epic Giant वॉइस कन्वर्टर',
    ],
    viewProPlansBtn: 'Pro प्लान देखें',
    sectionQuality: 'स्टूडियो क्वालिटी मानक',
    qualityItems: [
      { title: 'सॉफ़्ट नॉइज़ गेट', detail: 'शब्दों के बीच की शोर-गूंज को बिना आवाज़ काटे शांत करता है।' },
      { title: 'डी-एस्सर और नोज़/हिस गार्ड', detail: 'तेज़ "स" ध्वनि, सांस और बैकग्राउंड हिस को मुलायम बनाता है।' },
      { title: 'डैम्प्ड स्टीरियो पिंग-पॉन्ग इको', detail: 'मुख्य आवाज़ को साफ़ और सेंटर में रखते हुए शानदार बायाँ-दायाँ इको।' },
      { title: 'ट्रू-पीक लिमिटर', detail: 'मोबाइल स्पीकर पर आवाज़ फटने से बचाता है।' },
      { title: 'इंस्टेंट डिफ़ॉल्ट रीसेट', detail: 'सेटिंग्स में एक टैप से सबसे अच्छी स्टूडियो सेटिंग्स वापस पाएँ।' },
    ],
    footerChatTitle: 'फ़ीडबैक, रिव्यू और सपोर्ट चैट',
    footerChatDesc: 'कोई गलती दिखे, नया फ़ीचर चाहिए या स्टार रिव्यू देना हो — सीधे एडमिन को संदेश भेजें।',
    footerChatBtn: 'चैट और रिव्यू खोलें',
    plansCompareHeading: 'अकाउंट के अनुसार आपको क्या मिलेगा',
    plansFeatureCol: 'फ़ीचर',
    plansGuestCol: 'गेस्ट',
    plansFreeCol: 'लॉगिन',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'स्टूडियो रिकॉर्डिंग + होल्ड/जारी', guest: 'हाँ', free: 'हाँ', pro: 'हाँ' },
      { label: 'इको और वॉइस प्रीसेट', guest: '2 / 22', free: '5 / 22', pro: '11 → 22' },
      { label: 'WAV और MP3 डाउनलोड', guest: 'हाँ', free: 'हाँ', pro: 'हाँ' },
      { label: 'ऑडियो अपलोड + इको', guest: 'बेसिक', free: 'हाँ', pro: 'फुल' },
      { label: 'मेल / फीमेल / चाइल्ड कन्वर्टर', guest: '—', free: '—', pro: 'शामिल' },
      { label: 'प्रोफ़ाइल फ़ोटो व सेव रिकॉर्डिंग्स', guest: '—', free: 'हाँ', pro: 'हाँ' },
    ],
  },
  ne: {
    menuChatLabel: 'च्याट र सुझाव',
    sectionAbout: 'SRAIN ECHO को बारेमा',
    headingAppRole: 'मोबाइल स्टुडियो भ्वाइस रेकर्डर',
    descriptionLead: 'SRAIN ECHO एक सफा, नोइज-फ्री स्टुडियो भ्वाइस रेकर्डर र स्टेरियो इको मास्टरिङ एप हो,',
    descriptionBody: 'जुन नात, गजल, कविता, पोडकास्ट र दैनिक आवाज रेकर्डिङको लागि बनाइएको हो। सबै डेटा तपाईँको डिभाइसमै सुरक्षित रहन्छ।',
    labelDeveloper: 'डेभलपर',
    labelVersion: 'संस्करण',
    labelCreated: 'निर्माण मिति',
    labelEngine: 'अडियो इन्जिन',
    engineValue: 'स्टेरियो वेब अडियो DSP',
    createdValue: 'डिसेम्बर 2026',
    sectionFeatures: 'स्टुडियो विशेषताहरू',
    features: [
      { title: 'नोइज-फ्री स्टुडियो DSP इन्जिन', desc: 'सफ्ट नोइज गेट, हिस गार्ड, डी-एस्सर र स्मूथ कम्प्रेसर।' },
      { title: '२२ इको र भ्वाइस प्रिसेट', desc: '५ नि:शुल्क प्रिसेट र १७ प्रिमियर हल व भ्वाइस कन्भर्टर।' },
      { title: 'लाइभ स्टेरियो L/R मिटर', desc: 'रियल-टाइम २४-ब्यान्ड स्पेक्ट्रम र पीक-होल्ड बार।' },
      { title: 'सफा WAV र MP3 डाउनलोड', desc: 'ओरिजिनल र इको मास्टर एक ट्यापमै डाउनलोड।' },
      { title: 'आफ्नो अडियो अपलोड + इको', desc: 'MP3, WAV, M4A वा OGG फाइलमा स्टुडियो इको लगाउनुहोस्।' },
      { title: '६ भाषाहरू (सही फन्ट र RTL)', desc: 'English, Arabic, Nepali, Urdu, Hindi र Roman Urdu।' },
    ],
    sectionFreeVsPro: 'नि:शुल्क बनाम Pro (प्रिमियम)',
    presetsBadge: '२२ प्रिसेट',
    guestFreeTitle: 'गेस्ट र नि:शुल्क प्लान',
    guestFreeBadge: '२ / ५ प्रिसेट',
    guestFreeItems: [
      'गेस्ट (लगइन बिना): Original Clean + Basic Clean Echo',
      'नि:शुल्क लगइन: ५ स्टुडियो र पोडकास्ट प्रिसेट',
      'सफा WAV र MP3 डाउनलोड सुविधा',
    ],
    proTitle: 'Pro (प्रिमियम)',
    proBadge: 'सबै २२ प्रिसेट',
    proItems: [
      'Golden Premier Hall Echo र Concert Stage Echo',
      'Broadcast Auto-Level Master र Cinema Narrator',
      'केटा, केटी, बच्चा र Epic Giant भ्वाइस कन्भर्टर',
    ],
    viewProPlansBtn: 'Pro प्लान हेर्नुहोस्',
    sectionQuality: 'स्टुडियो गुणस्तर मापदण्ड',
    qualityItems: [
      { title: 'सफ्ट नोइज गेट', detail: 'शब्दहरू बीचको हल्ला र हिस नकाटीकन कम गर्छ।' },
      { title: 'डी-एस्सर र हिस गार्ड', detail: 'तीखो आवाज र सासको हल्लालाई सफा बनाउँछ।' },
      { title: 'डैम्प्ड स्टेरियो इको', detail: 'मुख्य आवाजलाई स्पष्ट राख्दै मीठो स्टेरियो इको दिन्छ।' },
      { title: 'ट्रू-पीक लिमिटर', detail: 'मोबाइल स्पिकरमा आवाज फुट्नबाट जोगाउँछ।' },
      { title: 'तुरुन्त डिफल्ट रिसेट', detail: 'एक ट्यापमै सफा स्टुडियो सेटिङ फर्काउँछ।' },
    ],
    footerChatTitle: 'सुझाव, रिभ्यू र सपोर्ट च्याट',
    footerChatDesc: 'कुनै समस्या, नयाँ फिचर सुझाव वा स्टार रिभ्यू सिधै एडमिनलाई पठाउनुहोस्।',
    footerChatBtn: 'च्याट र रिभ्यू खोल्नुहोस्',
    plansCompareHeading: 'खाता अनुसार सुविधाहरू',
    plansFeatureCol: 'सुविधा',
    plansGuestCol: 'गेस्ट',
    plansFreeCol: 'लगइन',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'स्टुडियो रेकर्डिङ + पज/जारी', guest: 'छ', free: 'छ', pro: 'छ' },
      { label: 'इको र भ्वाइस प्रिसेट', guest: '२ / २२', free: '५ / २२', pro: '११ → २२' },
      { label: 'WAV र MP3 डाउनलोड', guest: 'छ', free: 'छ', pro: 'छ' },
      { label: 'अडियो अपलोड + इको', guest: 'बेसिक', free: 'छ', pro: 'पूर्ण' },
      { label: 'भ्वाइस कन्भर्टर (केटा/केटी/बच्चा)', guest: '—', free: '—', pro: 'समावेश' },
      { label: 'प्रोफाइल फोटो र सेभ इतिहास', guest: '—', free: 'छ', pro: 'छ' },
    ],
  },
  ur: {
    menuChatLabel: 'چیٹ اور فیڈبیک',
    sectionAbout: 'SRAIN ECHO کا تعارف',
    headingAppRole: 'موبائل اسٹوڈیو وائس ریکارڈر',
    descriptionLead: 'SRAIN ECHO ایک صاف، شور سے پاک اسٹوڈیو وائس ریکارڈر اور اسٹیریو ایکو ماسٹرنگ ایپ ہے،',
    descriptionBody: 'جو نعت، غزل، شاعری، پوڈکاسٹ اور روزمرہ وائس نوٹس کے لیے خاص طور پر تیار کی گئی ہے۔ تمام ریکارڈنگز محفوظ طریقے سے آپ کے اپنے ڈیوائس پر رہتی ہیں۔',
    labelDeveloper: 'ڈویلپر',
    labelVersion: 'ورژن',
    labelCreated: 'تیاری کی تاریخ',
    labelEngine: 'آڈیو انجن',
    engineValue: 'اسٹیریو ویب آڈیو DSP',
    createdValue: 'دسمبر 2026',
    sectionFeatures: 'اسٹوڈیو خصوصیات',
    features: [
      { title: 'نوئز فری اسٹوڈیو DSP انجن', desc: 'سافٹ نوئز گیٹ، نیزل ٹرم، ہِس گارڈ اور ہموار کمپریسر۔' },
      { title: '22 ایکو اور وائس پری سیٹس', desc: '5 مفت پری سیٹس اور 17 پریمیم ہال، براڈکاسٹ اور وائس کنورٹرز۔' },
      { title: 'لائیو اسٹیریو L/R میٹرز', desc: 'ریئل ٹائم 24 بینڈ اسپیکٹرم اور پیک ہولڈ اشارے۔' },
      { title: 'صاف WAV اور MP3 ڈاؤن لوڈ', desc: 'ایک ٹیپ میں اصل یا ایکو ماسٹر فائل ڈاؤن لوڈ کریں۔' },
      { title: 'اپنا آڈیو اپ لوڈ + ایکو', desc: 'MP3, WAV, M4A یا OGG فائل پر اسٹوڈیو ایکو لگائیں۔' },
      { title: '6 زبانیں (اصلی فونٹس و RTL)', desc: 'English، عربی، نیپالی، اردو، ہندی اور رومن اردو۔' },
    ],
    sectionFreeVsPro: 'مفت بمقابلہ Pro (پریمیم)',
    presetsBadge: '22 پری سیٹس',
    guestFreeTitle: 'گیسٹ اور مفت پلان',
    guestFreeBadge: '2 / 5 پری سیٹس',
    guestFreeItems: [
      'بغیر لاگ ان (گیسٹ): Original Clean اور Basic Clean Echo',
      'مفت لاگ ان: 5 بہترین اسٹوڈیو اور پوڈکاسٹ پری سیٹس',
      'شور کم کرنے کے ساتھ صاف WAV اور MP3 ڈاؤن لوڈ',
    ],
    proTitle: 'Pro (پریمیم سبسکرپشن)',
    proBadge: 'تمام 22 پری سیٹس',
    proItems: [
      'Golden Premier Hall Echo اور Concert Stage Echo',
      'Broadcast Auto-Level Master اور Cinema Narrator',
      'مرد، عورت، بچے اور Epic Giant وائس کنورٹرز',
    ],
    viewProPlansBtn: 'Pro پلانز دیکھیں',
    sectionQuality: 'اسٹوڈیو کوالٹی معیارات',
    qualityItems: [
      { title: 'سافٹ نوئز گیٹ', detail: 'الفاظ کے درمیان کمرے کے شور کو نرم طریقے سے خاموش کرتا ہے۔' },
      { title: 'ڈی ایسر اور نیزل/ہِس گارڈ', detail: 'تیز سانس، "س" کی آواز اور پس منظر کی ہِس کو صاف کرتا ہے۔' },
      { title: 'ڈیمپڈ اسٹیریو پنگ پونگ ایکو', detail: 'مرکزی آواز کو واضح رکھتے ہوئے خوبصورت دائیں بائیں ایکو۔' },
      { title: 'ٹرو پیک لیمیٹر', detail: 'فون اسپیکر پر آواز پھٹنے سے محفوظ رکھتا ہے۔' },
      { title: 'فوری ڈیفالٹ ری سیٹ', detail: 'سیٹنگز میں ایک ٹیپ سے بہترین اسٹوڈیو سیٹنگ واپس پائیں۔' },
    ],
    footerChatTitle: 'فیڈبیک، ریویو اور سپورٹ چیٹ',
    footerChatDesc: 'کوئی غلطی نظر آئے، نیا فیچر درکار ہو یا اسٹار ریویو دینا ہو — براہِ راست ایڈمن کو پیغام بھیجیں۔',
    footerChatBtn: 'چیٹ اور ریویو کھولیں',
    plansCompareHeading: 'اکاؤنٹ کے لحاظ سے سہولیات',
    plansFeatureCol: 'سہولت',
    plansGuestCol: 'گیسٹ',
    plansFreeCol: 'لاگ ان',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'ریکارڈنگ + ہولڈ/جاری', guest: 'جی ہاں', free: 'جی ہاں', pro: 'جی ہاں' },
      { label: 'ایکو اور وائس پری سیٹس', guest: '2 / 22', free: '5 / 22', pro: '11 → 22' },
      { label: 'WAV اور MP3 ڈاؤن لوڈ', guest: 'جی ہاں', free: 'جی ہاں', pro: 'جی ہاں' },
      { label: 'آڈیو اپ لوڈ + ایکو', guest: 'بیسک', free: 'جی ہاں', pro: 'مکمل' },
      { label: 'مرد / عورت / بچے وائس کنورٹر', guest: '—', free: '—', pro: 'شامل' },
      { label: 'پروفائل فوٹو اور محفوظ ہسٹری', guest: '—', free: 'جی ہاں', pro: 'جی ہاں' },
    ],
  },
  ar: {
    menuChatLabel: 'الدردشة والملاحظات',
    sectionAbout: 'حول SRAIN ECHO',
    headingAppRole: 'مسجل صوت استوديو للهاتف',
    descriptionLead: 'تطبيق SRAIN ECHO هو مسجل صوت نقي وخالٍ من الضوضاء مع معالجة صدى ستيريو احترافية،',
    descriptionBody: 'مصمم للأناشيد والبودكاست والشعر والتعليق الصوتي والملاحظات اليومية. تعمل جميع المزايا بسلاسة مع تخزين خاص على جهازك.',
    labelDeveloper: 'المطوّر',
    labelVersion: 'الإصدار',
    labelCreated: 'تاريخ الإنشاء',
    labelEngine: 'محرك الصوت',
    engineValue: 'معالجة DSP ستيريو',
    createdValue: 'ديسمبر 2026',
    sectionFeatures: 'مزايا الاستوديو',
    features: [
      { title: 'محرك DSP نقي بلا ضوضاء', desc: 'بوابة ضوضاء ناعمة، وتنقية الأنفاس، وحماية من الهسيس، وضغط صوتي سلس.' },
      { title: '22 مؤثر صدى وصوت', desc: '5 مؤثرات أساسية نظيفة بالإضافة إلى 17 مؤثراً احترافياً ومحوّل أصوات.' },
      { title: 'مؤشرات ستيريو L/R مباشرة', desc: 'طيف ترددي فوري من 24 نطاقاً مع مؤشرات ذروة دقيقة.' },
      { title: 'تنزيل WAV و MP3 نقي', desc: 'تنزيل الصوت الأصلي أو مع الصدى بضغطة واحدة.' },
      { title: 'رفع ملفك الصوتي + الصدى', desc: 'استيراد MP3 أو WAV أو M4A أو OGG وتطبيق الصدى بسهولة.' },
      { title: '6 لغات (خطوط أصلية و RTL)', desc: 'الإنجليزية، العربية، النيبالية، الأردية، الهندية والأردية الرومانية.' },
    ],
    sectionFreeVsPro: 'المجاني مقابل Pro (الاحترافي)',
    presetsBadge: '22 مؤثراً',
    guestFreeTitle: 'الضيف والمجاني',
    guestFreeBadge: '2 / 5 مؤثرات',
    guestFreeItems: [
      'الضيف (بلا تسجيل): الصوت الأصلي + صدى أساسي نقي',
      'الحساب المجاني: 5 مؤثرات استوديو وبودكاست نقية',
      'تنزيل WAV و MP3 مع عزل ضوضاء ناعم',
    ],
    proTitle: 'Pro (اشتراك احترافي)',
    proBadge: 'جميع 22 مؤثراً',
    proItems: [
      'القاعة الذهبية وصدى المسرح الاحترافي',
      'موازن البث الإذاعي والراوي السينمائي',
      'محولات أصوات الرجال والنساء والأطفال',
    ],
    viewProPlansBtn: 'عرض خطط Pro',
    sectionQuality: 'معايير جودة الاستوديو',
    qualityItems: [
      { title: 'بوابة الضوضاء الناعمة', detail: 'تخفض ضوضاء الغرفة بين الكلمات دون قطع نهايات الصوت.' },
      { title: 'منقي الصفير والهسيس', detail: 'يخفف حدة حروف الصفير وأصوات التنفس لتسجيل مريح.' },
      { title: 'صدى ستيريو متوازن', detail: 'يحافظ على وضوح الصوت الأساسي في المنتصف مع صدى دافئ.' },
      { title: 'محدد الذروة الحقيقي', detail: 'يحمي التسجيل من التشويه على سماعات الهاتف.' },
      { title: 'إعادة الضبط الفورية', detail: 'استعادة أفضل إعدادات الاستوديو بضغطة واحدة.' },
    ],
    footerChatTitle: 'الملاحظات والتقييم والدردشة',
    footerChatDesc: 'هل لديك اقتراح تطوير أو مشكلة أو تقييم بالنجوم؟ أرسل رسالتك مباشرة للمسؤول.',
    footerChatBtn: 'فتح الدردشة والتقييم',
    plansCompareHeading: 'المزايا حسب مستوى الحساب',
    plansFeatureCol: 'الميزة',
    plansGuestCol: 'ضيف',
    plansFreeCol: 'مجاني',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'التسجيل + الإيقاف المؤقت', guest: 'نعم', free: 'نعم', pro: 'نعم' },
      { label: 'مؤثرات الصدى والصوت', guest: '2 / 22', free: '5 / 22', pro: '11 → 22' },
      { label: 'تنزيل WAV و MP3', guest: 'نعم', free: 'نعم', pro: 'نعم' },
      { label: 'رفع صوت + إضافة صدى', guest: 'أساسي', free: 'نعم', pro: 'كامل' },
      { label: 'محولات الأصوات المتقدمة', guest: '—', free: '—', pro: 'متاح' },
      { label: 'صورة الحساب والسجل', guest: '—', free: 'نعم', pro: 'نعم' },
    ],
  },
  roman: {
    menuChatLabel: 'Chat aur Feedback',
    sectionAbout: 'SRAIN ECHO ke baare mein',
    headingAppRole: 'Mobile Studio Voice Recorder',
    descriptionLead: 'SRAIN ECHO ek saaf, noise-free studio voice recorder aur stereo echo mastering app hai,',
    descriptionBody: 'jo naat, ghazal, shayari, podcast, YouTube voiceover aur rozana voice notes ke liye banaya gaya hai. Saara data aapke apne device par Mehfooz rehta hai.',
    labelDeveloper: 'Developer',
    labelVersion: 'Version',
    labelCreated: 'Banaya Gaya',
    labelEngine: 'Audio Engine',
    engineValue: 'Stereo Web Audio DSP',
    createdValue: 'December 2026',
    sectionFeatures: 'Studio Features',
    features: [
      { title: 'Noise-Free Studio DSP Engine', desc: 'Soft noise gate, nasal trim, hiss guard, de-esser aur smooth compressor.' },
      { title: '22 Echo aur Voice Presets', desc: '5 clean starter presets aur 17 Premier hall, broadcast aur voice converters.' },
      { title: 'Live Stereo L/R Meters', desc: 'Real-time 24-band spectrum aur peak-hold indicators.' },
      { title: 'Saaf WAV aur MP3 Downloads', desc: 'Ek tap mein Original (dry) ya Echo Master download.' },
      { title: 'Apna Audio Upload + Echo', desc: 'MP3, WAV, M4A ya OGG files par studio echo lagayein.' },
      { title: '6 Zabaanein (Sahi Fonts & RTL)', desc: 'English, Arabic, Nepali, Urdu, Hindi aur Roman Urdu.' },
    ],
    sectionFreeVsPro: 'Free vs. Pro (Premium)',
    presetsBadge: '22 Presets',
    guestFreeTitle: 'Guest aur Free Plan',
    guestFreeBadge: '2 / 5 Presets',
    guestFreeItems: [
      'Guest (Bina Login): Original Clean + Basic Clean Echo',
      'Free Login: 5 saaf studio aur podcast presets',
      'Noise gate ke saath WAV aur MP3 downloads',
    ],
    proTitle: 'Pro (Premium Subscription)',
    proBadge: 'Saare 22 Presets',
    proItems: [
      'Golden Premier Hall Echo aur Concert Stage Echo',
      'Broadcast Auto-Level Master aur Cinema Narrator',
      'Male, Female, Child aur Epic Giant Voice Converters',
    ],
    viewProPlansBtn: 'Pro Plans Dekhein',
    sectionQuality: 'Studio Quality Standards',
    qualityItems: [
      { title: 'Soft Noise Gate', detail: 'Alfaaz ke beech ka shor bina awaaz kaate kam karta hai.' },
      { title: 'De-Esser aur Nasal/Hiss Guard', detail: 'Tez "S" awaaz, saans aur background hiss ko naram karta hai.' },
      { title: 'Damped Stereo Ping-Pong Echo', detail: 'Main awaaz ko centre aur crystal clear rakhta hai.' },
      { title: 'True-Peak Limiter', detail: 'Phone speaker par awaaz phatne se bachata hai.' },
      { title: 'Instant Default Reset', detail: 'Ek tap mein behtareen default studio settings wapas layein.' },
    ],
    footerChatTitle: 'Feedback, Review aur Support Chat',
    footerChatDesc: 'Koi ghalti mile, naya feature chahiye ya star review dena ho — seedha Admin ko bhejein.',
    footerChatBtn: 'Chat aur Review Kholein',
    plansCompareHeading: 'Account Level ke Hisaab se Features',
    plansFeatureCol: 'Feature',
    plansGuestCol: 'Guest',
    plansFreeCol: 'Login',
    plansProCol: 'Pro',
    plansRows: [
      { label: 'Studio Recording + Hold/Resume', guest: 'Haan', free: 'Haan', pro: 'Haan' },
      { label: 'Echo aur Voice Presets', guest: '2 / 22', free: '5 / 22', pro: '11 → 22' },
      { label: 'WAV aur MP3 Downloads', guest: 'Haan', free: 'Haan', pro: 'Haan' },
      { label: 'Audio Upload + Echo', guest: 'Basic', free: 'Haan', pro: 'Full' },
      { label: 'Voice Converters (Male/Female/Child)', guest: '—', free: '—', pro: 'Shamil' },
      { label: 'Profile Photo aur Saved History', guest: '—', free: 'Haan', pro: 'Haan' },
    ],
  },
};

export function getAboutCopy(language: AppLanguage): AboutLocaleCopy {
  return ABOUT_COPY[language] || ABOUT_COPY.en;
}

export interface ChatUiCopy {
  title: string;
  subtitle: string;
  namePlaceholder: string;
  messagePlaceholder: string;
  ratingLabel: string;
  sendBtn: string;
  emptyTitle: string;
  emptyDesc: string;
  autoReplyTag: string;
  adminReplyTag: string;
  resolvedTag: string;
  categories: Record<FeedbackCategory, string>;
}

const CHAT_COPY: Record<AppLanguage, ChatUiCopy> = {
  en: {
    title: 'Feedback, Review & Chat',
    subtitle: 'Send suggestions, report issues, or rate SRAIN ECHO — delivered straight to Admin.',
    namePlaceholder: 'Your name (optional)',
    messagePlaceholder: 'Write your suggestion, mistake report, or review...',
    ratingLabel: 'Rate your experience',
    sendBtn: 'Send to Admin',
    emptyTitle: 'No messages yet',
    emptyDesc: 'Share a review or idea below and receive an instant official confirmation.',
    autoReplyTag: 'Official Auto-Reply',
    adminReplyTag: 'Admin Reply',
    resolvedTag: 'Resolved',
    categories: { suggestion: 'Improve', bug: 'Fix / Bug', feature: 'New Feature', review: 'Star Review' },
  },
  hi: {
    title: 'फ़ीडबैक, रिव्यू और चैट',
    subtitle: 'सुझाव दें, कोई गलती बताएँ या स्टार रिव्यू दें — आपका संदेश सीधे एडमिन तक पहुँचेगा।',
    namePlaceholder: 'आपका नाम (वैकल्पिक)',
    messagePlaceholder: 'अपना सुझाव, सुधार, समस्या या रिव्यू लिखें...',
    ratingLabel: 'अपनी रेटिंग चुनें',
    sendBtn: 'एडमिन को भेजें',
    emptyTitle: 'अभी कोई संदेश नहीं है',
    emptyDesc: 'नीचे अपना सुझाव या रिव्यू लिखें — तुरंत आधिकारिक जवाब मिलेगा।',
    autoReplyTag: 'आधिकारिक ऑटो-रिप्लाई',
    adminReplyTag: 'एडमिन का जवाब',
    resolvedTag: 'पूरा हुआ',
    categories: { suggestion: 'बेहतर बनाएँ', bug: 'गलती / बग', feature: 'नया फ़ीचर', review: 'रिव्यू' },
  },
  ne: {
    title: 'सुझाव, रिभ्यू र च्याट',
    subtitle: 'सुझाव, समस्या वा स्टार रिभ्यू सिधै एडमिन र डेभलपरलाई पठाउनुहोस्।',
    namePlaceholder: 'तपाईँको नाम (वैकल्पिक)',
    messagePlaceholder: 'आफ्नो सुझाव, गल्ती वा रिभ्यू लेख्नुहोस्...',
    ratingLabel: 'स्टार रेटिङ छान्नुहोस्',
    sendBtn: 'एडमिनलाई पठाउनुहोस्',
    emptyTitle: 'अहिले कुनै सन्देश छैन',
    emptyDesc: 'तल लेखेर पठाउनुहोस् — तुरुन्त आधिकारिक जवाफ प्राप्त हुनेछ।',
    autoReplyTag: 'आधिकारिक अटो-रिप्लाई',
    adminReplyTag: 'एडमिनको जवाफ',
    resolvedTag: 'समाधान भयो',
    categories: { suggestion: 'सुधार', bug: 'समस्या / बग', feature: 'नयाँ फिचर', review: 'रिभ्यू' },
  },
  ur: {
    title: 'فیڈبیک، ریویو اور چیٹ',
    subtitle: 'مشورہ دیں، کوئی غلطی بتائیں یا ریویو لکھیں — یہ براہِ راست ایڈمن تک پہنچے گا۔',
    namePlaceholder: 'آپ کا نام (اختیاری)',
    messagePlaceholder: 'اپنا مشورہ، مسئلہ یا ریویو یہاں لکھیں...',
    ratingLabel: 'اپنی اسٹار ریٹنگ منتخب کریں',
    sendBtn: 'ایڈمن کو بھیجیں',
    emptyTitle: 'ابھی کوئی پیغام نہیں ہے',
    emptyDesc: 'نیچے پیغام بھیجیں — فوراً آفیشل جواب موصول ہوگا۔',
    autoReplyTag: 'آفیشل آٹو ریپلائی',
    adminReplyTag: 'ایڈمن کا جواب',
    resolvedTag: 'حل ہو گیا',
    categories: { suggestion: 'بہتری', bug: 'غلطی / بگ', feature: 'نیا فیچر', review: 'ریویو' },
  },
  ar: {
    title: 'الدردشة والتقييم والملاحظات',
    subtitle: 'أرسل اقتراحك أو بلّغ عن مشكلة أو قيّم التطبيق ليصل مباشرة إلى المسؤول.',
    namePlaceholder: 'اسمك (اختياري)',
    messagePlaceholder: 'اكتب اقتراحك أو ملاحظتك أو تقييمك هنا...',
    ratingLabel: 'قيّم تجربتك بالنجوم',
    sendBtn: 'إرسال للمسؤول',
    emptyTitle: 'لا توجد رسائل بعد',
    emptyDesc: 'أرسل رسالتك بالأسفل لتحصل على رد رسمي فوري.',
    autoReplyTag: 'رد رسمي تلقائي',
    adminReplyTag: 'رد المسؤول',
    resolvedTag: 'تمت المعالجة',
    categories: { suggestion: 'تحسين', bug: 'مشكلة', feature: 'ميزة جديدة', review: 'تقييم' },
  },
  roman: {
    title: 'Feedback, Review aur Chat',
    subtitle: 'Mashwara dein, ghalti batayein ya star review dein — yeh seedha Admin ko pahunchega.',
    namePlaceholder: 'Aapka naam (optional)',
    messagePlaceholder: 'Apna mashwara, ghalti ya review yahan likhein...',
    ratingLabel: 'Apni star rating chunein',
    sendBtn: 'Admin ko Bhejein',
    emptyTitle: 'Abhi koi message nahi hai',
    emptyDesc: 'Neeche apna message bhejein — fauran official reply milega.',
    autoReplyTag: 'Official Auto-Reply',
    adminReplyTag: 'Admin ka Jawab',
    resolvedTag: 'Mukammal',
    categories: { suggestion: 'Behtar Banayein', bug: 'Ghalti / Bug', feature: 'Naya Feature', review: 'Star Review' },
  },
};

export function getChatUiCopy(language: AppLanguage): ChatUiCopy {
  return CHAT_COPY[language] || CHAT_COPY.en;
}

export interface ExtraUiCopy {
  uploadMenuLabel: string;
  uploadAudioBtn: string;
  originalDownload: string;
  echoDownload: string;
  searchRecordingsPlaceholder: string;
  noMatchingRecordings: string;
  deleteConfirm: string;
  restoreDefaultsTitle: string;
  restoreDefaultsDesc: string;
  restoreDefaultsBtn: string;
  secondsUnit: string;
  defaultBadge: string;
  planUnlockHeading: string;
  totalEffectsSuffix: string;
  echoDisabledByAdmin: string;
  planLabels: Record<'guest' | 'free' | '1m' | '2m' | '3m' | '6m' | '1y' | 'lifetime', string>;
}

const EXTRA_UI_COPY: Record<AppLanguage, ExtraUiCopy> = {
  en: {
    uploadMenuLabel: 'Upload MP3 / Audio',
    uploadAudioBtn: 'Upload MP3',
    originalDownload: 'Original Download',
    echoDownload: 'Echo Download',
    searchRecordingsPlaceholder: 'Search recordings...',
    noMatchingRecordings: 'No recordings match your search.',
    deleteConfirm: 'Delete',
    restoreDefaultsTitle: 'Restore Best Studio Defaults',
    restoreDefaultsDesc:
      'Accidentally changed echo or voice sliders? One tap restores clean, noise-free studio defaults (30% echo, 0.2s delay, noise gate ON). Your saved recordings and chosen language stay safe.',
    restoreDefaultsBtn: 'Restore Best Studio Defaults',
    secondsUnit: 'seconds',
    defaultBadge: 'Default',
    planUnlockHeading: 'Plan Unlock Progress',
    totalEffectsSuffix: 'Total Effects',
    echoDisabledByAdmin: 'Echo effects are currently turned off by Admin. You can still download Original Clean audio.',
    planLabels: {
      guest: 'Guest',
      free: 'Free Gmail',
      '1m': '1 Month',
      '2m': '2 Months',
      '3m': '3 Months',
      '6m': '6 Months',
      '1y': '1 Year',
      lifetime: 'Lifetime',
    },
  },
  hi: {
    uploadMenuLabel: 'MP3 / ऑडियो अपलोड करें',
    uploadAudioBtn: 'MP3 अपलोड',
    originalDownload: 'ओरिजिनल डाउनलोड',
    echoDownload: 'इको डाउनलोड',
    searchRecordingsPlaceholder: 'रिकॉर्डिंग खोजें...',
    noMatchingRecordings: 'आपकी खोज से कोई रिकॉर्डिंग नहीं मिली।',
    deleteConfirm: 'डिलीट करें',
    restoreDefaultsTitle: 'बेस्ट स्टूडियो डिफ़ॉल्ट वापस करें',
    restoreDefaultsDesc:
      'इको या आवाज़ की सेटिंग गलती से बदल गई? एक टैप में साफ, नॉइज़-फ्री स्टूडियो डिफ़ॉल्ट वापस लाएँ (30% इको, 0.2s डिले, नॉइज़ गेट ON)। आपकी सेव रिकॉर्डिंग और भाषा सुरक्षित रहेंगी।',
    restoreDefaultsBtn: 'बेस्ट डिफ़ॉल्ट सेट करें',
    secondsUnit: 'सेकंड',
    defaultBadge: 'डिफ़ॉल्ट',
    planUnlockHeading: 'प्लान अनलॉक प्रगति',
    totalEffectsSuffix: 'कुल इफेक्ट्स',
    echoDisabledByAdmin: 'एडमिन ने अभी इको इफेक्ट बंद किया है। आप ओरिजिनल क्लीन ऑडियो डाउनलोड कर सकते हैं।',
    planLabels: {
      guest: 'गेस्ट',
      free: 'फ्री Gmail',
      '1m': '1 महीना',
      '2m': '2 महीने',
      '3m': '3 महीने',
      '6m': '6 महीने',
      '1y': '1 साल',
      lifetime: 'लाइफटाइम',
    },
  },
  ne: {
    uploadMenuLabel: 'MP3 / अडियो अपलोड गर्नुहोस्',
    uploadAudioBtn: 'MP3 अपलोड',
    originalDownload: 'ओरिजिनल डाउनलोड',
    echoDownload: 'इको डाउनलोड',
    searchRecordingsPlaceholder: 'रेकर्डिङ खोज्नुहोस्...',
    noMatchingRecordings: 'तपाईँको खोजसँग मिल्ने रेकर्डिङ भेटिएन।',
    deleteConfirm: 'मेटाउनुहोस्',
    restoreDefaultsTitle: 'उत्कृष्ट स्टुडियो डिफल्ट फर्काउनुहोस्',
    restoreDefaultsDesc:
      'इको वा आवाजको सेटिङ गल्तीले बदलियो? एक ट्यापमा सफा, नोइज-फ्री स्टुडियो डिफल्ट फर्काउनुहोस् (30% इको, 0.2s डिले, नोइज गेट ON)। तपाईँका सेभ रेकर्डिङ र भाषा सुरक्षित रहन्छन्।',
    restoreDefaultsBtn: 'डिफल्ट फर्काउनुहोस्',
    secondsUnit: 'सेकेन्ड',
    defaultBadge: 'डिफल्ट',
    planUnlockHeading: 'प्लान अनलक प्रगति',
    totalEffectsSuffix: 'कुल इफेक्टहरू',
    echoDisabledByAdmin: 'एडमिनले अहिले इको इफेक्ट बन्द गर्नुभएको छ। ओरिजिनल सफा अडियो डाउनलोड गर्न सक्नुहुन्छ।',
    planLabels: {
      guest: 'गेस्ट',
      free: 'फ्री Gmail',
      '1m': '1 महिना',
      '2m': '2 महिना',
      '3m': '3 महिना',
      '6m': '6 महिना',
      '1y': '1 वर्ष',
      lifetime: 'लाइफटाइम',
    },
  },
  ur: {
    uploadMenuLabel: 'MP3 / آڈیو اپ لوڈ کریں',
    uploadAudioBtn: 'MP3 اپ لوڈ',
    originalDownload: 'اوریجنل ڈاؤن لوڈ',
    echoDownload: 'ایکو ڈاؤن لوڈ',
    searchRecordingsPlaceholder: 'ریکارڈنگ تلاش کریں...',
    noMatchingRecordings: 'آپ کی تلاش کے مطابق کوئی ریکارڈنگ نہیں ملی۔',
    deleteConfirm: 'حذف کریں',
    restoreDefaultsTitle: 'بہترین اسٹوڈیو ڈیفالٹ بحال کریں',
    restoreDefaultsDesc:
      'ایکو یا آواز کی سیٹنگ غلطی سے بدل گئی؟ ایک ٹچ سے صاف، شور سے پاک اسٹوڈیو ڈیفالٹ بحال کریں (30% ایکو، 0.2s ڈیلے، نوائز گیٹ ON)۔ آپ کی محفوظ ریکارڈنگز اور زبان محفوظ رہیں گی۔',
    restoreDefaultsBtn: 'بہترین ڈیفالٹ بحال کریں',
    secondsUnit: 'سیکنڈ',
    defaultBadge: 'ڈیفالٹ',
    planUnlockHeading: 'پلان ان لاک پیشرفت',
    totalEffectsSuffix: 'کل ایفیکٹس',
    echoDisabledByAdmin: 'ایڈمن نے ابھی ایکو ایفیکٹ بند کیا ہے۔ آپ اوریجنل صاف آڈیو ڈاؤن لوڈ کر سکتے ہیں۔',
    planLabels: {
      guest: 'گیسٹ',
      free: 'فری Gmail',
      '1m': '1 مہینہ',
      '2m': '2 مہینے',
      '3m': '3 مہینے',
      '6m': '6 مہینے',
      '1y': '1 سال',
      lifetime: 'لائف ٹائم',
    },
  },
  ar: {
    uploadMenuLabel: 'رفع MP3 / ملف صوتي',
    uploadAudioBtn: 'رفع MP3',
    originalDownload: 'تحميل الأصلي',
    echoDownload: 'تحميل الإيكو',
    searchRecordingsPlaceholder: 'ابحث في التسجيلات...',
    noMatchingRecordings: 'لا توجد تسجيلات مطابقة لبحثك.',
    deleteConfirm: 'حذف',
    restoreDefaultsTitle: 'استعادة أفضل إعدادات الاستوديو',
    restoreDefaultsDesc:
      'هل غيّرت إعدادات الصدى أو الصوت بالخطأ؟ بلمسة واحدة تُستعاد الإعدادات الصافية بدون ضوضاء (30% صدى، 0.2 ثانية تأخير، بوابة الضوضاء مفعلة). ستبقى تسجيلاتك ولغتك آمنة.',
    restoreDefaultsBtn: 'استعادة الإعدادات الافتراضية',
    secondsUnit: 'ثوانٍ',
    defaultBadge: 'افتراضي',
    planUnlockHeading: 'تقدم فتح الخطط',
    totalEffectsSuffix: 'إجمالي المؤثرات',
    echoDisabledByAdmin: 'تم إيقاف مؤثرات الصدى مؤقتًا من المسؤول. يمكنك تحميل الصوت الأصلي النقي.',
    planLabels: {
      guest: 'زائر',
      free: 'Gmail مجاني',
      '1m': 'شهر واحد',
      '2m': 'شهران',
      '3m': '3 أشهر',
      '6m': '6 أشهر',
      '1y': 'سنة واحدة',
      lifetime: 'مدى الحياة',
    },
  },
  roman: {
    uploadMenuLabel: 'MP3 / Audio Upload Karein',
    uploadAudioBtn: 'Upload MP3',
    originalDownload: 'Original Download',
    echoDownload: 'Echo Download',
    searchRecordingsPlaceholder: 'Recordings search karein...',
    noMatchingRecordings: 'Aapki search se koi recording nahi mili.',
    deleteConfirm: 'Delete karein',
    restoreDefaultsTitle: 'Best Studio Default Wapas Karein',
    restoreDefaultsDesc:
      'Echo ya voice slider ghalti se badal gaya? Ek tap se saaf, noise-free studio default wapas laayein (30% echo, 0.2s delay, noise gate ON). Aapki saved recordings aur language safe rahengi.',
    restoreDefaultsBtn: 'Best Default Set Karein',
    secondsUnit: 'seconds',
    defaultBadge: 'Default',
    planUnlockHeading: 'Plan Unlock Progress',
    totalEffectsSuffix: 'Total Effects',
    echoDisabledByAdmin: 'Admin ne abhi echo effect band kiya hai. Aap Original Clean audio download kar sakte hain.',
    planLabels: {
      guest: 'Guest',
      free: 'Free Gmail',
      '1m': '1 Mahina',
      '2m': '2 Mahine',
      '3m': '3 Mahine',
      '6m': '6 Mahine',
      '1y': '1 Saal',
      lifetime: 'Lifetime',
    },
  },
};

export function getExtraUiCopy(language: AppLanguage): ExtraUiCopy {
  return EXTRA_UI_COPY[language] || EXTRA_UI_COPY.en;
}

