import type { AppLanguage } from '../types';

export const APP_VERSION = '2.6.0';
export const SPLASH_SEEN_VERSION_KEY = 'srain_echo_splash_seen_version';
export const SPLASH_AUTO_CLOSE_MS = 60_000;
export const SPLASH_SLIDE_INTERVAL_MS = 4_000;
export const INSTALL_PROMPT_DELAY_MS = 2_000;
export const INSTALL_AUTO_HIDE_MS = 60_000;

export function shouldShowSplashOnBoot(params: {
  seenVersion: string | null | undefined;
  currentVersion?: string;
  skipParam?: boolean;
}): boolean {
  if (params.skipParam) return false;
  const targetVersion = params.currentVersion ?? APP_VERSION;
  return params.seenVersion !== targetVersion;
}

export type DevicePlatform = 'ios' | 'android' | 'windows' | 'desktop';

export function detectPlatform(userAgent: string): DevicePlatform {
  const ua = (userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/windows|win32|win64/.test(ua)) return 'windows';
  return 'desktop';
}

export function shouldShowAutoInstallPopup(params: {
  isInstalled: boolean;
  dismissed: boolean;
  splashVisible: boolean;
  delayElapsed: boolean;
  autoHidden?: boolean;
  allowWhenInstalled?: boolean;
}): boolean {
  return (
    (params.allowWhenInstalled || !params.isInstalled) &&
    !params.dismissed &&
    !params.splashVisible &&
    params.delayElapsed &&
    !params.autoHidden
  );
}

export interface SplashSlide {
  badge: string;
  title: string;
  subtitle: string;
  gradient: string;
  ringColor: string;
  accentColor: string;
}

const SLIDE_PALETTES = [
  {
    gradient:
      'radial-gradient(circle at 22% 18%, rgba(34,211,238,0.42), transparent 46%), radial-gradient(circle at 80% 78%, rgba(59,130,246,0.42), transparent 48%), radial-gradient(circle at 50% 50%, rgba(14,116,144,0.28), transparent 62%), #08121f',
    ringColor: 'rgba(56, 189, 248, 0.55)',
    accentColor: '#38bdf8',
  },
  {
    gradient:
      'radial-gradient(circle at 75% 20%, rgba(16,185,129,0.42), transparent 46%), radial-gradient(circle at 18% 82%, rgba(6,182,212,0.40), transparent 50%), radial-gradient(circle at 55% 48%, rgba(13,148,136,0.26), transparent 60%), #07191a',
    ringColor: 'rgba(52, 211, 153, 0.55)',
    accentColor: '#34d399',
  },
  {
    gradient:
      'radial-gradient(circle at 20% 72%, rgba(168,85,247,0.42), transparent 48%), radial-gradient(circle at 82% 24%, rgba(56,189,248,0.40), transparent 46%), radial-gradient(circle at 50% 50%, rgba(99,102,241,0.30), transparent 62%), #110c24',
    ringColor: 'rgba(167, 139, 250, 0.55)',
    accentColor: '#c084fc',
  },
  {
    gradient:
      'radial-gradient(circle at 78% 72%, rgba(251,191,36,0.34), transparent 46%), radial-gradient(circle at 24% 24%, rgba(244,63,94,0.34), transparent 46%), radial-gradient(circle at 50% 52%, rgba(139,92,246,0.28), transparent 62%), #1a0f1e',
    ringColor: 'rgba(251, 191, 36, 0.5)',
    accentColor: '#fbbf24',
  },
  {
    gradient:
      'radial-gradient(circle at 30% 25%, rgba(14,165,233,0.46), transparent 48%), radial-gradient(circle at 72% 80%, rgba(20,184,166,0.42), transparent 48%), radial-gradient(circle at 50% 50%, rgba(37,99,235,0.28), transparent 60%), #071526',
    ringColor: 'rgba(45, 212, 191, 0.55)',
    accentColor: '#2dd4bf',
  },
];

type SlideText = { badge: string; title: string; subtitle: string };

const SLIDE_COPY: Record<AppLanguage, SlideText[]> = {
  en: [
    { badge: 'STUDIO EDITION', title: 'SRAIN ECHO', subtitle: 'Crystal-clear voice recording & stereo echo studio' },
    { badge: 'NOISE-FREE DSP', title: 'Pure Studio Sound', subtitle: 'Soft noise gate, de-esser & velvet vocal clarity' },
    { badge: '22 PRO PRESETS', title: 'Echo & Voice Magic', subtitle: 'Golden Hall, Broadcast Master, Podcast & more' },
    { badge: 'INSTALLABLE APP', title: 'Mobile & Windows Ready', subtitle: 'Save to Home Screen or PC for instant studio launch' },
    { badge: 'MADE BY SHAKIL', title: 'Record. Echo. Share.', subtitle: 'Clean WAV & MP3 downloads with one tap' },
  ],
  hi: [
    { badge: 'स्टूडियो एडिशन', title: 'SRAIN ECHO', subtitle: 'बिल्कुल साफ़ आवाज़ रिकॉर्डिंग और स्टीरियो इको स्टूडियो' },
    { badge: 'नॉइज़-फ़्री DSP', title: 'प्योर स्टूडियो साउंड', subtitle: 'सॉफ़्ट नॉइज़ गेट, डी-एस्सर और साफ़ वोकल क्वालिटी' },
    { badge: '22 प्रो प्रीसेट', title: 'इको और वॉइस जादू', subtitle: 'गोल्डन हॉल, ब्रॉडकास्ट मास्टर, पॉडकास्ट व और भी बहुत कुछ' },
    { badge: 'इंस्टॉल करने योग्य ऐप', title: 'मोबाइल और विंडोज़ के लिए', subtitle: 'तुरंत चलाने के लिए होम स्क्रीन या पीसी पर इंस्टॉल करें' },
    { badge: 'क्रिएटर: शकील नेपाली', title: 'रिकॉर्ड. इको. शेयर.', subtitle: 'एक टैप में साफ़ WAV और MP3 डाउनलोड करें' },
  ],
  ne: [
    { badge: 'स्टुडियो संस्करण', title: 'SRAIN ECHO', subtitle: 'सफा आवाज रेकर्डिङ र स्टेरियो इको स्टुडियो' },
    { badge: 'नोइज-फ्री DSP', title: 'शुद्ध स्टुडियो साउन्ड', subtitle: 'सफ्ट नोइज गेट, डी-एस्सर र स्पष्ट भोकल गुणस्तर' },
    { badge: '२२ प्रो प्रिसेट', title: 'इको र आवाज जादू', subtitle: 'गोल्डेन हल, ब्रडकास्ट मास्टर र पोडकास्ट इफेक्ट' },
    { badge: 'इन्स्टल गर्न मिल्ने एप', title: 'मोबाइल र विन्डोजका लागि', subtitle: 'छिटो खोल्न होम स्क्रिन वा पीसीमा इन्स्टल गर्नुहोस्' },
    { badge: 'निर्माता: शकिल नेपाली', title: 'रेकर्ड. इको. सेयर.', subtitle: 'एक ट्यापमै सफा WAV र MP3 डाउनलोड' },
  ],
  ur: [
    { badge: 'اسٹوڈیو ایڈیشن', title: 'SRAIN ECHO', subtitle: 'صاف آواز ریکارڈنگ اور اسٹیریو ایکو اسٹوڈیو' },
    { badge: 'نوئز فری DSP', title: 'خالص اسٹوڈیو ساؤنڈ', subtitle: 'سافٹ نوئز گیٹ، ڈی ایسر اور شفاف ووکل کوالٹی' },
    { badge: '22 پرو پری سیٹس', title: 'ایکو اور آواز کا جادو', subtitle: 'گولڈن ہال، براڈکاسٹ ماسٹر اور پوڈکاسٹ ایفیکٹس' },
    { badge: 'انسٹال ایبل ایپ', title: 'موبائل اور ونڈوز کے لیے', subtitle: 'فوری استعمال کے لیے ہوم اسکرین یا پی سی پر انسٹال کریں' },
    { badge: 'تخلیق کار: شکیل نیپالی', title: 'ریکارڈ. ایکو. شیئر.', subtitle: 'ایک ٹیپ میں صاف WAV اور MP3 ڈاؤن لوڈ' },
  ],
  ar: [
    { badge: 'نسخة الاستوديو', title: 'SRAIN ECHO', subtitle: 'تسجيل صوتي نقي واستوديو صدى ستيريو احترافي' },
    { badge: 'معالجة بلا ضوضاء', title: 'صوت استوديو صافي', subtitle: 'عزل ضوضاء ناعم ووضوح فائق للصوت البشري' },
    { badge: '22 مؤثر احترافي', title: 'سحر الصدى والصوت', subtitle: 'القاعة الذهبية، البث الإذاعي، البودكاست والمزيد' },
    { badge: 'تطبيق قابل للتثبيت', title: 'للهاتف والكمبيوتر', subtitle: 'ثبّت التطبيق على الشاشة الرئيسية أو ويندوز فوراً' },
    { badge: 'تطوير: شکیل نیبالی', title: 'سجّل. صدّى. شارك.', subtitle: 'تنزيل نقي بصيغة WAV و MP3 بضغطة واحدة' },
  ],
  roman: [
    { badge: 'STUDIO EDITION', title: 'SRAIN ECHO', subtitle: 'Bilkul saaf voice recording aur stereo echo studio' },
    { badge: 'NOISE-FREE DSP', title: 'Pure Studio Sound', subtitle: 'Soft noise gate, de-esser aur saaf vocal clarity' },
    { badge: '22 PRO PRESETS', title: 'Echo aur Voice Magic', subtitle: 'Golden Hall, Broadcast Master, Podcast aur mazeed' },
    { badge: 'INSTALLABLE APP', title: 'Mobile aur Windows Ready', subtitle: 'Fauri open ke liye Home Screen ya PC par install karein' },
    { badge: 'BY SHAKIL NEPALI', title: 'Record. Echo. Share.', subtitle: 'Ek tap mein saaf WAV aur MP3 download karein' },
  ],
};

export function getSplashSlides(language: AppLanguage): SplashSlide[] {
  const copy = SLIDE_COPY[language] || SLIDE_COPY.en;
  return copy.map((item, idx) => ({
    ...item,
    ...SLIDE_PALETTES[idx % SLIDE_PALETTES.length],
  }));
}

export interface PwaUiCopy {
  skip: string;
  enterStudio: string;
  chooseLanguage: string;
  installMenuLabel: string;
  installBadge: string;
  appsBadge: string;
  installTickerWords: string[];
  alreadyInstalledNote: string;
  popupTitle: string;
  popupDescMobile: string;
  popupDescDesktop: string;
  installBtn: string;
  laterBtn: string;
  guideTitle: string;
  guideSubtitle: string;
  guideAndroidTitle: string;
  guideAndroidStep: string;
  guideIosTitle: string;
  guideIosStep: string;
  guideWinTitle: string;
  guideWinStep: string;
  closeBtn: string;
  offlineLabel: string;
  installedToast: string;
}

const PWA_COPY: Record<AppLanguage, PwaUiCopy> = {
  en: {
    skip: 'Skip',
    enterStudio: 'Enter Studio',
    chooseLanguage: 'Language',
    installMenuLabel: 'Install App',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['Install', 'Apps', 'Install App'],
    alreadyInstalledNote: 'App mode is already active on this device. You can also install SRAIN ECHO on Windows PC or another phone below.',
    popupTitle: 'Install SRAIN ECHO App',
    popupDescMobile: 'Add to your home screen for fast, full-screen recording.',
    popupDescDesktop: 'Install on Windows / PC for instant desktop studio launch.',
    installBtn: 'Install',
    laterBtn: 'Later',
    guideTitle: 'Install SRAIN ECHO',
    guideSubtitle: 'Works on Android, iPhone/iPad, and Windows PC with auto-fit layout.',
    guideAndroidTitle: 'Android Mobile (Chrome)',
    guideAndroidStep: 'Tap the browser 3-dot menu (⋮) and choose "Install app" or "Add to Home screen".',
    guideIosTitle: 'iPhone / iPad (Safari)',
    guideIosStep: 'Tap the Share button at the bottom, scroll down, and tap "Add to Home Screen".',
    guideWinTitle: 'Windows / PC (Chrome or Edge)',
    guideWinStep: 'Click the Install icon inside the address bar (or menu → Apps → Install SRAIN ECHO).',
    closeBtn: 'Got it',
    offlineLabel: 'Offline Mode',
    installedToast: 'SRAIN ECHO installed successfully!',
  },
  hi: {
    skip: 'स्किप करें',
    enterStudio: 'स्टूडियो खोलें',
    chooseLanguage: 'भाषा',
    installMenuLabel: 'ऐप इंस्टॉल करें',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['इंस्टॉल', 'ऐप्स (Apps)', 'Install App'],
    alreadyInstalledNote: 'यह ऐप इस डिवाइस पर पहले से इंस्टॉल है। नीचे से इसे Windows PC या दूसरे मोबाइल पर भी इंस्टॉल कर सकते हैं।',
    popupTitle: 'SRAIN ECHO ऐप इंस्टॉल करें',
    popupDescMobile: 'तेज़ और फ़ुल-स्क्रीन रिकॉर्डिंग के लिए होम स्क्रीन पर जोड़ें।',
    popupDescDesktop: 'तुरंत चलाने के लिए विंडोज़ / पीसी पर इंस्टॉल करें।',
    installBtn: 'इंस्टॉल करें',
    laterBtn: 'बाद में',
    guideTitle: 'SRAIN ECHO इंस्टॉल करें',
    guideSubtitle: 'एंड्रॉइड, आईफ़ोन/आईपैड और विंडोज़ पीसी पर अपने-आप फिट होता है।',
    guideAndroidTitle: 'एंड्रॉइड मोबाइल (Chrome)',
    guideAndroidStep: 'ब्राउज़र के 3-डॉट मेनू (⋮) पर टैप करें और "Install app" या "Add to Home screen" चुनें।',
    guideIosTitle: 'iPhone / iPad (Safari)',
    guideIosStep: 'नीचे Share बटन पर टैप करें, स्क्रॉल करें और "Add to Home Screen" चुनें।',
    guideWinTitle: 'Windows / PC (Chrome या Edge)',
    guideWinStep: 'एड्रेस बार में Install आइकन दबाएँ (या मेनू → Apps → Install SRAIN ECHO)।',
    closeBtn: 'समझ गया',
    offlineLabel: 'ऑफ़लाइन मोड',
    installedToast: 'SRAIN ECHO सफलतापूर्वक इंस्टॉल हो गया!',
  },
  ne: {
    skip: 'स्किप गर्नुहोस्',
    enterStudio: 'स्टुडियो खोल्नुहोस्',
    chooseLanguage: 'भाषा',
    installMenuLabel: 'एप इन्स्टल गर्नुहोस्',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['इन्स्टल', 'एप्स (Apps)', 'Install App'],
    alreadyInstalledNote: 'यो एप यस डिभाइसमा पहिले नै इन्स्टल छ। तलबाट Windows PC वा अर्को मोबाइलमा पनि इन्स्टल गर्न सकिन्छ।',
    popupTitle: 'SRAIN ECHO एप इन्स्टल गर्नुहोस्',
    popupDescMobile: 'छिटो र फुल-स्क्रिन रेकर्डिङको लागि होम स्क्रिनमा राख्नुहोस्।',
    popupDescDesktop: 'तुरुन्त खोल्न विन्डोज / पीसीमा इन्स्टल गर्नुहोस्।',
    installBtn: 'इन्स्टल',
    laterBtn: 'पछि',
    guideTitle: 'SRAIN ECHO इन्स्टल गर्नुहोस्',
    guideSubtitle: 'एन्ड्रोइड, आइफोन र विन्डोज पीसीमा स्वतः फिट हुन्छ।',
    guideAndroidTitle: 'एन्ड्रोइड मोबाइल (Chrome)',
    guideAndroidStep: 'ब्राउजरको 3-डट मेनु (⋮) मा थिचेर "Install app" वा "Add to Home screen" छान्नुहोस्।',
    guideIosTitle: 'iPhone / iPad (Safari)',
    guideIosStep: 'तल Share बटनमा थिच्नुहोस् र "Add to Home Screen" छान्नुहोस्।',
    guideWinTitle: 'Windows / PC (Chrome वा Edge)',
    guideWinStep: 'एड्रेस बारको Install आइकन क्लिक गर्नुहोस् (वा मेनु → Apps → Install SRAIN ECHO)।',
    closeBtn: 'ठीक छ',
    offlineLabel: 'अफलाइन मोड',
    installedToast: 'SRAIN ECHO सफलतापूर्वक इन्स्टल भयो!',
  },
  ur: {
    skip: 'اسکپ کریں',
    enterStudio: 'اسٹوڈیو کھولیں',
    chooseLanguage: 'زبان',
    installMenuLabel: 'ایپ انسٹال کریں',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['انسٹال', 'ایپس (Apps)', 'Install App'],
    alreadyInstalledNote: 'یہ ایپ اس ڈیوائس پر پہلے سے انسٹال ہے۔ نیچے سے اسے ونڈوز پی سی یا دوسرے فون پر بھی انسٹال کر سکتے ہیں۔',
    popupTitle: 'SRAIN ECHO ایپ انسٹال کریں',
    popupDescMobile: 'تیز اور فل اسکرین ریکارڈنگ کے لیے ہوم اسکرین پر شامل کریں۔',
    popupDescDesktop: 'فوری استعمال کے لیے ونڈوز / پی سی پر انسٹال کریں۔',
    installBtn: 'انسٹال',
    laterBtn: 'بعد میں',
    guideTitle: 'SRAIN ECHO انسٹال کریں',
    guideSubtitle: 'اینڈرائیڈ، آئی فون اور ونڈوز پی سی پر خودکار طور پر ایڈجسٹ ہوتا ہے۔',
    guideAndroidTitle: 'اینڈرائیڈ موبائل (Chrome)',
    guideAndroidStep: 'براؤزر کے 3 ڈاٹ مینو (⋮) پر ٹیپ کریں اور "Install app" منتخب کریں۔',
    guideIosTitle: 'iPhone / iPad (Safari)',
    guideIosStep: 'نیچے Share بٹن دبائیں اور "Add to Home Screen" منتخب کریں۔',
    guideWinTitle: 'Windows / PC (Chrome یا Edge)',
    guideWinStep: 'ایڈریس بار میں Install آئیکن پر کلک کریں (یا مینو → Apps → Install SRAIN ECHO)۔',
    closeBtn: 'سمجھ گیا',
    offlineLabel: 'آف لائن موڈ',
    installedToast: 'SRAIN ECHO کامیابی سے انسٹال ہو گیا!',
  },
  ar: {
    skip: 'تخطي',
    enterStudio: 'افتح الاستوديو',
    chooseLanguage: 'اللغة',
    installMenuLabel: 'تثبيت التطبيق',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['تثبيت', 'التطبيقات', 'Install App'],
    alreadyInstalledNote: 'التطبيق مثبت بالفعل على هذا الجهاز. يمكنك أيضاً تثبيته على ويندوز أو هاتف آخر بالأسفل.',
    popupTitle: 'تثبيت تطبيق SRAIN ECHO',
    popupDescMobile: 'أضفه إلى الشاشة الرئيسية لتسجيل سريع بملء الشاشة.',
    popupDescDesktop: 'ثبّت على ويندوز أو الكمبيوتر لتشغيل فوري للاستوديو.',
    installBtn: 'تثبيت',
    laterBtn: 'لاحقاً',
    guideTitle: 'تثبيت SRAIN ECHO',
    guideSubtitle: 'يتوافق تلقائياً مع أندرويد وآيفون وويندوز.',
    guideAndroidTitle: 'هاتف أندرويد (Chrome)',
    guideAndroidStep: 'اضغط على قائمة المتصفح (⋮) واختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية".',
    guideIosTitle: 'آيفون / آيباد (Safari)',
    guideIosStep: 'اضغط على زر المشاركة بالأسفل ثم اختر "إضافة إلى الشاشة الرئيسية".',
    guideWinTitle: 'ويندوز / كمبيوتر (Chrome أو Edge)',
    guideWinStep: 'اضغط على أيقونة التثبيت في شريط العنوان (أو القائمة ← التطبيقات ← تثبيت SRAIN ECHO).',
    closeBtn: 'حسناً',
    offlineLabel: 'وضع غير متصل',
    installedToast: 'تم تثبيت SRAIN ECHO بنجاح!',
  },
  roman: {
    skip: 'Skip',
    enterStudio: 'Studio Kholein',
    chooseLanguage: 'Zabaan',
    installMenuLabel: 'Install App',
    installBadge: 'APP',
    appsBadge: 'APPS',
    installTickerWords: ['Install', 'Apps', 'Install App'],
    alreadyInstalledNote: 'Yeh app is device par pehle se installed hai. Neeche se Windows PC ya dusre mobile par bhi install kar sakte hain.',
    popupTitle: 'SRAIN ECHO App Install Karein',
    popupDescMobile: 'Tez full-screen recording ke liye Home Screen par add karein.',
    popupDescDesktop: 'Fauri studio launch ke liye Windows / PC par install karein.',
    installBtn: 'Install',
    laterBtn: 'Baad mein',
    guideTitle: 'SRAIN ECHO Install Karein',
    guideSubtitle: 'Android, iPhone/iPad aur Windows PC ke hisaab se auto-fit hota hai.',
    guideAndroidTitle: 'Android Mobile (Chrome)',
    guideAndroidStep: 'Browser ka 3-dot menu (⋮) kholein aur "Install app" ya "Add to Home screen" chunein.',
    guideIosTitle: 'iPhone / iPad (Safari)',
    guideIosStep: 'Neeche Share button dabayein aur "Add to Home Screen" select karein.',
    guideWinTitle: 'Windows / PC (Chrome ya Edge)',
    guideWinStep: 'Address bar ka Install icon click karein (ya Menu → Apps → Install SRAIN ECHO).',
    closeBtn: 'Theek hai',
    offlineLabel: 'Offline Mode',
    installedToast: 'SRAIN ECHO kamyabi se install ho gaya!',
  },
};

export function getPwaUiCopy(language: AppLanguage): PwaUiCopy {
  return PWA_COPY[language] || PWA_COPY.en;
}
