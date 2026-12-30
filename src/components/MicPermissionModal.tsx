import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Lock,
  Mic,
  PhoneOff,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types';
import { getLanguageDir } from '../utils/i18n';
import type { MicIssueReason } from '../utils/micPermission';

interface MicPermissionModalProps {
  open: boolean;
  reason: MicIssueReason;
  language: AppLanguage;
  accent: string;
  diagnostic?: string;
  retryCount?: number;
  lastRetryId?: number;
  isRetrying?: boolean;
  canImportAudio?: boolean;
  onAllowAndRecord: () => void;
  onReloadApp: () => void;
  onCopyLink: () => void;
  onImportAudioFallback?: () => void;
  onClose: () => void;
}

interface MicPopupCopy {
  titleDenied: string;
  descDenied: string;
  stepsDenied: string[];
  titleInApp: string;
  descInApp: string;
  stepsInApp: string[];
  titleIframe: string;
  descIframe: string;
  stepsIframe: string[];
  titleBusy: string;
  descBusy: string;
  stepsBusy: string[];
  titleNotFound: string;
  descNotFound: string;
  titleInsecure: string;
  descInsecure: string;
  titleUnsupported: string;
  descUnsupported: string;
  stillBlockedNotice: string;
  stillBusyNotice: string;
  allowBtn: string;
  retryBtn: string;
  reloadBtn: string;
  openBrowserBtn: string;
  copyLinkBtn: string;
  copiedBtn: string;
  importFallbackBtn: string;
  closeBtn: string;
  privacyNote: string;
}

const MIC_COPY: Record<AppLanguage, MicPopupCopy> = {
  en: {
    titleDenied: 'Allow Microphone Access',
    descDenied:
      'Your browser or phone currently blocked the microphone. Enable it once, then reload or tap Try Again.',
    stepsDenied: [
      'Tap the Lock / Tune icon at the top of Chrome (or Android App Info → Permissions).',
      'Change Microphone from Block to Allow.',
      'Tap "Reload App" below so Android/Chrome refreshes the permission.',
    ],
    titleInApp: 'Open in Chrome to Record',
    descInApp:
      'This in-app browser (WhatsApp / Facebook / Instagram) blocks live microphone recording.',
    stepsInApp: [
      'Tap "Open in Chrome" or "Copy Link" below.',
      'Paste and open the link directly inside Google Chrome or Safari.',
      'Tap Record and press Allow when prompted.',
    ],
    titleIframe: 'Open Full App to Record',
    descIframe:
      'This embedded preview window cannot access your microphone. Open the app in a full tab to record.',
    stepsIframe: [
      'Tap "Open in Browser" below to launch the full app tab.',
      'Tap Record and press Allow on the microphone prompt.',
    ],
    titleBusy: 'Microphone Is Busy',
    descBusy:
      'Another app, Bluetooth headset, or an active phone call is currently using your microphone.',
    stepsBusy: [
      'End any active call or close other voice/video recording apps.',
      'If a Bluetooth headset is connected, try disconnecting it briefly.',
      'Return here and tap Try Again.',
    ],
    titleNotFound: 'No Microphone Found',
    descNotFound:
      'We could not detect a working microphone on this device. Connect a headset or mic and tap Try Again.',
    titleInsecure: 'Secure Connection Needed',
    descInsecure:
      'Browsers only allow microphone access on HTTPS links. Open the official secure app link and try again.',
    titleUnsupported: 'Browser Does Not Support Recording',
    descUnsupported:
      'Please open this app in the latest Google Chrome, Edge, or Safari browser to record audio.',
    stillBlockedNotice:
      'Still blocked by your browser settings — the button cannot override Block. Change Microphone to Allow in Settings, then tap Reload App.',
    stillBusyNotice:
      'Microphone is still held by another app or call. Close it first, then tap Try Again.',
    allowBtn: 'Allow & Record',
    retryBtn: 'Try Again',
    reloadBtn: 'Reload App',
    openBrowserBtn: 'Open in Browser',
    copyLinkBtn: 'Copy Link',
    copiedBtn: 'Link Copied',
    importFallbackBtn: 'Use / Import Audio File Instead',
    closeBtn: 'Not Now',
    privacyNote: 'Your voice stays private on your device or inside your own account.',
  },
  hi: {
    titleDenied: 'माइक्रोफ़ोन परमिशन चालू करें',
    descDenied:
      'अभी आपके ब्राउज़र या फोन ने माइक्रोफ़ोन ब्लॉक किया हुआ है। इसे एक बार Allow करें, फिर Reload App दबाएं।',
    stepsDenied: [
      'Chrome के ऊपर लॉक / सेटिंग आइकन पर टैप करें (या Android App Info → Permissions)।',
      'Microphone को Block से हटाकर Allow कर दें।',
      'नीचे "Reload App" दबाएं ताकि परमिशन तुरंत लागू हो जाए।',
    ],
    titleInApp: 'रिकॉर्डिंग के लिए Chrome में खोलें',
    descInApp:
      'यह इन-ऐप ब्राउज़र (WhatsApp / Facebook / Instagram) लाइव माइक्रोफ़ोन ब्लॉक करता है।',
    stepsInApp: [
      'नीचे "Open in Browser" या "लिंक कॉपी करें" दबाएं।',
      'लिंक को Google Chrome या Safari में सीधे खोलें।',
      'Record दबाएं और Allow पर टैप करें।',
    ],
    titleIframe: 'रिकॉर्डिंग के लिए पूरा ऐप खोलें',
    descIframe:
      'इस प्रीव्यू विंडो में माइक्रोफ़ोन ब्लॉक रहता है। रिकॉर्ड करने के लिए ऐप को पूरे टैब में खोलें।',
    stepsIframe: [
      'नीचे "Open in Browser" दबाकर ऐप को नए टैब में खोलें।',
      'वहाँ Record दबाकर Allow करें।',
    ],
    titleBusy: 'माइक्रोफ़ोन अभी व्यस्त है',
    descBusy:
      'कोई दूसरा ऐप, Bluetooth हेडसेट या चालू कॉल अभी आपका माइक्रोफ़ोन इस्तेमाल कर रहा है।',
    stepsBusy: [
      'चालू फोन कॉल काटें या कोई दूसरा रिकॉर्डिंग / वीडियो ऐप बंद करें।',
      'अगर Bluetooth जुड़ा है, तो उसे एक पल के लिए बंद करके देखें।',
      'फिर यहाँ वापस आकर "फिर कोशिश करें" दबाएं।',
    ],
    titleNotFound: 'माइक्रोफ़ोन नहीं मिला',
    descNotFound:
      'इस डिवाइस पर चालू माइक्रोफ़ोन नहीं मिला। ईयरफ़ोन या माइक जोड़कर फिर से कोशिश करें।',
    titleInsecure: 'सुरक्षित लिंक (HTTPS) ज़रूरी है',
    descInsecure:
      'माइक्रोफ़ोन परमिशन केवल सुरक्षित HTTPS लिंक पर ही काम करती है। सही ऐप लिंक से खोलें।',
    titleUnsupported: 'यह ब्राउज़र रिकॉर्डिंग सपोर्ट नहीं करता',
    descUnsupported:
      'कृपया इस ऐप को लेटेस्ट Google Chrome, Edge या Safari ब्राउज़र में खोलें।',
    stillBlockedNotice:
      'ब्राउज़र ने अभी भी माइक ब्लॉक रखा है — बटन ब्लॉक को खुद नहीं हटा सकता। सेटिंग में जाकर Microphone को Allow करें, फिर "Reload App" दबाएं।',
    stillBusyNotice:
      'माइक्रोफ़ोन अभी भी किसी कॉल या दूसरे ऐप के पास है। उसे बंद करके फिर कोशिश करें।',
    allowBtn: 'Allow करें और रिकॉर्ड करें',
    retryBtn: 'फिर कोशिश करें',
    reloadBtn: 'Reload App',
    openBrowserBtn: 'Chrome में खोलें',
    copyLinkBtn: 'लिंक कॉपी करें',
    copiedBtn: 'लिंक कॉपी हो गया',
    importFallbackBtn: 'सीधे ऑडियो फ़ाइल इम्पोर्ट करें',
    closeBtn: 'अभी नहीं',
    privacyNote: 'आपकी रिकॉर्डिंग पूरी तरह आपके डिवाइस या आपके अपने अकाउंट में सुरक्षित रहती है।',
  },
  ur: {
    titleDenied: 'مائیکروفون کی اجازت دیں',
    descDenied:
      'آپ کے براؤزر یا فون نے فی الحال مائیکروفون بلاک کیا ہوا ہے۔ ایک بار Allow کریں پھر Reload App دبائیں۔',
    stepsDenied: [
      'Chrome کے اوپر لاک / سیٹنگ آئیکن پر ٹیپ کریں (یا Android App Info → Permissions)۔',
      'Microphone کو Block سے بدل کر Allow کر دیں۔',
      'نیچے "Reload App" دبائیں تاکہ اجازت فوراً فعال ہو جائے۔',
    ],
    titleInApp: 'ریکارڈنگ کے لیے Chrome میں کھولیں',
    descInApp:
      'یہ ان ایپ براؤزر (WhatsApp / Facebook / Instagram) لائیو مائیکروفون بلاک کرتا ہے۔',
    stepsInApp: [
      'نیچے "Chrome میں کھولیں" یا "لنک کاپی کریں" دبائیں۔',
      'لنک کو Google Chrome یا Safari میں کھولیں۔',
      'Record دبائیں اور Allow منتخب کریں۔',
    ],
    titleIframe: 'ریکارڈنگ کے لیے مکمل ایپ کھولیں',
    descIframe:
      'اس پریویو ونڈو میں مائیکروفون بلاک ہے۔ ریکارڈ کرنے کے لیے ایپ کو نئے ٹیب میں کھولیں۔',
    stepsIframe: [
      'نیچے "Chrome میں کھولیں" دبا کر نئے ٹیب میں کھولیں۔',
      'وہاں Record دبا کر Allow کریں۔',
    ],
    titleBusy: 'مائیکروفون مصروف ہے',
    descBusy:
      'کوئی دوسری ایپ، بلوٹوتھ یا جاری فون کال اس وقت آپ کا مائیکروفون استعمال کر رہی ہے۔',
    stepsBusy: [
      'جاری فون کال ختم کریں یا دوسری ریکارڈنگ ایپس بند کریں۔',
      'بلوٹوتھ ہیڈسیٹ منسلک ہو تو چند سیکنڈ کے لیے بند کر کے دیکھیں۔',
      'پھر واپس آ کر دوبارہ کوشش کریں۔',
    ],
    titleNotFound: 'مائیکروفون نہیں ملا',
    descNotFound:
      'اس ڈیوائس پر مائیکروفون دستیاب نہیں۔ ہیڈسیٹ یا مائیک لگا کر دوبارہ کوشش کریں۔',
    titleInsecure: 'محفوظ لنک (HTTPS) ضروری ہے',
    descInsecure: 'براؤزر صرف محفوظ HTTPS لنک پر مائیکروفون کی اجازت دیتا ہے۔',
    titleUnsupported: 'ریکارڈنگ سپورٹ دستیاب نہیں',
    descUnsupported: 'براہ کرم اس ایپ کو تازہ ترین Chrome، Edge یا Safari میں کھولیں۔',
    stillBlockedNotice:
      'براؤزر ابھی بھی مائیک بلاک کر رہا ہے — سیٹنگ میں جا کر Allow کریں، پھر "Reload App" دبائیں۔',
    stillBusyNotice:
      'مائیکروفون ابھی کسی کال یا دوسری ایپ کے پاس ہے۔ اسے بند کر کے دوبارہ کوشش کریں۔',
    allowBtn: 'اجازت دیں اور ریکارڈ کریں',
    retryBtn: 'دوبارہ کوشش کریں',
    reloadBtn: 'Reload App',
    openBrowserBtn: 'Chrome میں کھولیں',
    copyLinkBtn: 'لنک کاپی کریں',
    copiedBtn: 'لنک کاپی ہو گیا',
    importFallbackBtn: 'آڈیو فائل امپورٹ کریں',
    closeBtn: 'ابھی نہیں',
    privacyNote: 'آپ کی آواز مکمل طور پر آپ کے ڈیوائس یا آپ کے ذاتی اکاؤنٹ میں محفوظ رہتی ہے۔',
  },
  ar: {
    titleDenied: 'السماح باستخدام الميكروفون',
    descDenied:
      'المتصفح أو الهاتف يحظر الميكروفون حالياً. اسمح به مرة واحدة ثم اضغط على إعادة تحميل التطبيق.',
    stepsDenied: [
      'اضغط على أيقونة القفل أو الإعدادات أعلى المتصفح (أو معلومات التطبيق ← الأذونات).',
      'غيّر الميكروفون من حظر إلى سماح.',
      'اضغط على "إعادة تحميل" بالأسفل لتفعيل الصلاحية فوراً.',
    ],
    titleInApp: 'افتح التطبيق في Chrome للتسجيل',
    descInApp:
      'متصفح التطبيقات (واتساب / فيسبوك / إنستغرام) يمنع تسجيل الميكروفون المباشر.',
    stepsInApp: [
      'اضغط على "فتح في المتصفح" أو "نسخ الرابط" بالأسفل.',
      'افتح الرابط مباشرة داخل Chrome أو Safari.',
      'اضغط على تسجيل ثم اختر سماح.',
    ],
    titleIframe: 'افتح التطبيق الكامل للتسجيل',
    descIframe:
      'نافذة المعاينة هذه لا تسمح بالوصول إلى الميكروفون. افتح التطبيق في علامة تبويب كاملة.',
    stepsIframe: [
      'اضغط على "فتح في المتصفح" بالأسفل.',
      'اضغط على تسجيل واختر سماح للميكروفون.',
    ],
    titleBusy: 'الميكروفون مشغول حالياً',
    descBusy:
      'هناك تطبيق آخر أو سماعة بلوتوث أو مكالمة هاتفية نشطة تستخدم الميكروفون الآن.',
    stepsBusy: [
      'أنهِ المكالمة الحالية أو أغلق تطبيقات التسجيل الأخرى.',
      'إذا كانت سماعة بلوتوث متصلة، جرّب فصلها مؤقتاً.',
      'عد إلى هنا واضغط على إعادة المحاولة.',
    ],
    titleNotFound: 'لم يتم العثور على ميكروفون',
    descNotFound:
      'تعذر العثور على ميكروفون في هذا الجهاز. قم بتوصيل سماعة أو ميكروفون وأعد المحاولة.',
    titleInsecure: 'مطلوب اتصال آمن (HTTPS)',
    descInsecure: 'المتصفحات تسمح بالميكروفون فقط عبر روابط HTTPS الآمنة.',
    titleUnsupported: 'المتصفح لا يدعم التسجيل',
    descUnsupported: 'يرجى فتح التطبيق باستخدام أحدث إصدار من Chrome أو Edge أو Safari.',
    stillBlockedNotice:
      'ما زال المتصفح يحظر الميكروفون. غيّر الإذن إلى سماح في الإعدادات ثم اضغط على إعادة تحميل.',
    stillBusyNotice:
      'الميكروفون لا يزال مشغولاً بتطبيق آخر أو مكالمة. أغلقه ثم أعد المحاولة.',
    allowBtn: 'سماح وتسجيل',
    retryBtn: 'إعادة المحاولة',
    reloadBtn: 'إعادة تحميل',
    openBrowserBtn: 'فتح في المتصفح',
    copyLinkBtn: 'نسخ الرابط',
    copiedBtn: 'تم النسخ',
    importFallbackBtn: 'استيراد ملف صوتي بدلاً من ذلك',
    closeBtn: 'ليس الآن',
    privacyNote: 'تسجيلاتك تبقى خاصة على جهازك أو داخل حسابك الشخصي فقط.',
  },
  ne: {
    titleDenied: 'माइक्रोफोन अनुमति दिनुहोस्',
    descDenied:
      'ब्राउजर वा फोनले अहिले माइक्रोफोन ब्लक गरेको छ। एकपटक Allow गर्नुहोस् अनि Reload App थिच्नुहोस्।',
    stepsDenied: [
      'Chrome को माथि लक / सेटिङ आइकनमा ट्याप गर्नुहोस् (वा App Info → Permissions)।',
      'Microphone लाई Block बाट Allow गर्नुहोस्।',
      'तल "Reload App" थिच्नुहोस् ताकि अनुमति तुरुन्त लागु होस्।',
    ],
    titleInApp: 'रेकर्ड गर्न Chrome मा खोल्नुहोस्',
    descInApp:
      'यो इन-एप ब्राउजर (WhatsApp / Facebook / Instagram) ले लाइभ माइक्रोफोन रोक्छ।',
    stepsInApp: [
      'तल "Chrome मा खोल्नुहोस्" वा "लिंक कपी गर्नुहोस्" थिच्नुहोस्।',
      'लिंकलाई Google Chrome वा Safari मा खोल्नुहोस्।',
      'Record थिचेर Allow गर्नुहोस्।',
    ],
    titleIframe: 'रेकर्ड गर्न पूरा एप खोल्नुहोस्',
    descIframe:
      'यो प्रिभ्यू विन्डोमा माइक्रोफोन चल्दैन। नयाँ ट्याबमा पूरा एप खोल्नुहोस्।',
    stepsIframe: [
      'तल "Chrome मा खोल्नुहोस्" थिचेर नयाँ ट्याबमा खोल्नुहोस्।',
      'त्यहाँ Record थिचेर Allow गर्नुहोस्।',
    ],
    titleBusy: 'माइक्रोफोन व्यस्त छ',
    descBusy:
      'अर्को एप, ब्लुटुथ वा चलिरहेको कलले अहिले तपाईंको माइक्रोफोन प्रयोग गरिरहेको छ।',
    stepsBusy: [
      'चलिरहेको फोन कल बन्द गर्नुहोस् वा अन्य रेकर्डिङ एप बन्द गर्नुहोस्।',
      'ब्लुटुथ जोडिएको छ भने एकछिन बन्द गरेर हेर्नुहोस्।',
      'त्यसपछि यहाँ फर्केर फेरि प्रयास गर्नुहोस्।',
    ],
    titleNotFound: 'माइक्रोफोन भेटिएन',
    descNotFound:
      'यो डिभाइसमा माइक्रोफोन भेटिएन। हेडसेट वा माइक जोडेर फेरि प्रयास गर्नुहोस्।',
    titleInsecure: 'सुरक्षित लिंक (HTTPS) चाहिन्छ',
    descInsecure: 'माइक्रोफोन अनुमति केवल सुरक्षित HTTPS लिंकमा मात्र काम गर्छ।',
    titleUnsupported: 'यो ब्राउजरले रेकर्डिङ सपोर्ट गर्दैन',
    descUnsupported: 'कृपया नवीनतम Google Chrome, Edge वा Safari मा खोल्नुहोस्।',
    stillBlockedNotice:
      'ब्राउजरले अझै माइक ब्लक राखेको छ — सेटिङमा गएर Allow गर्नुहोस् अनि "Reload App" थिच्नुहोस्।',
    stillBusyNotice:
      'माइक्रोफोन अझै अर्को एप वा कलमा व्यस्त छ। पहिले त्यो बन्द गरेर फेरि प्रयास गर्नुहोस्।',
    allowBtn: 'Allow गरेर रेकर्ड गर्नुहोस्',
    retryBtn: 'फेरि प्रयास गर्नुहोस्',
    reloadBtn: 'Reload App',
    openBrowserBtn: 'Chrome मा खोल्नुहोस्',
    copyLinkBtn: 'लिंक कपी गर्नुहोस्',
    copiedBtn: 'लिंक कपी भयो',
    importFallbackBtn: 'अडियो फाइल इम्पोर्ट गर्नुहोस्',
    closeBtn: 'अहिले होइन',
    privacyNote: 'तपाईंको आवाज सुरक्षित रूपमा आफ्नै डिभाइस वा आफ्नै अकाउन्टमा मात्र रहन्छ।',
  },
  roman: {
    titleDenied: 'Microphone Permission Chalu Karein',
    descDenied:
      'Aapke browser ya phone ne abhi microphone block kiya hua hai. Ek baar Allow karein, phir Reload App dabayein.',
    stepsDenied: [
      'Chrome ke upar Lock / Settings icon par tap karein (ya Android App Info → Permissions).',
      'Microphone ko Block se hata kar Allow kar dein.',
      'Neeche "Reload App" dabayein taaki permission turant active ho jaye.',
    ],
    titleInApp: 'Recording Ke Liye Chrome Me Kholein',
    descInApp:
      'Yeh in-app browser (WhatsApp / Facebook / Instagram) live microphone block karta hai.',
    stepsInApp: [
      'Neeche "Open in Browser" ya "Copy Link" dabayein.',
      'Link ko Google Chrome ya Safari me seedha kholein.',
      'Record dabayein aur Allow chunein.',
    ],
    titleIframe: 'Recording Ke Liye Poora App Kholein',
    descIframe:
      'Is preview window me microphone block rehta hai. Record karne ke liye naye tab me kholein.',
    stepsIframe: [
      'Neeche "Open in Browser" daba kar naye tab me app kholein.',
      'Wahan Record daba kar Allow karein.',
    ],
    titleBusy: 'Microphone Abhi Busy Hai',
    descBusy:
      'Koi doosra app, Bluetooth headset ya chal rahi phone call abhi aapka microphone use kar rahi hai.',
    stepsBusy: [
      'Chal rahi call kaat dein ya doosre recording / video apps band karein.',
      'Bluetooth connected ho to ek second band karke try karein.',
      'Phir yahan wapas aakar Try Again dabayein.',
    ],
    titleNotFound: 'Microphone Nahi Mila',
    descNotFound:
      'Is device par working microphone nahi mila. Headset ya mic laga kar Try Again karein.',
    titleInsecure: 'Secure Link (HTTPS) Zaroori Hai',
    descInsecure: 'Browsers sirf secure HTTPS link par hi microphone permission dete hain.',
    titleUnsupported: 'Browser Recording Support Nahi Karta',
    descUnsupported: 'Is app ko latest Google Chrome, Edge ya Safari me open karein.',
    stillBlockedNotice:
      'Browser abhi bhi mic block kar raha hai — Settings me Microphone ko Allow karein, phir "Reload App" dabayein.',
    stillBusyNotice:
      'Microphone abhi bhi kisi call ya doosre app ke paas hai. Use band karke Try Again dabayein.',
    allowBtn: 'Allow & Record',
    retryBtn: 'Try Again',
    reloadBtn: 'Reload App',
    openBrowserBtn: 'Open in Browser',
    copyLinkBtn: 'Copy Link',
    copiedBtn: 'Link Copied',
    importFallbackBtn: 'Audio File Import Karein',
    closeBtn: 'Abhi Nahi',
    privacyNote: 'Aapki recording bilkul private aapke device ya aapke apne account me hi rehti hai.',
  },
};

export const MicPermissionModal: React.FC<MicPermissionModalProps> = ({
  open,
  reason,
  language,
  accent,
  diagnostic,
  retryCount = 0,
  lastRetryId = 0,
  isRetrying = false,
  canImportAudio = true,
  onAllowAndRecord,
  onReloadApp,
  onCopyLink,
  onImportAudioFallback,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [flashRetry, setFlashRetry] = useState(false);

  useEffect(() => {
    if (!open || lastRetryId === 0) return;
    setFlashRetry(true);
    const id = window.setTimeout(() => setFlashRetry(false), 650);
    return () => window.clearTimeout(id);
  }, [open, lastRetryId]);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setFlashRetry(false);
    }
  }, [open]);

  if (!open) return null;

  const copy = MIC_COPY[language] ?? MIC_COPY.en;
  const dir = getLanguageDir(language);

  const isDenied = reason === 'denied';
  const isInApp = reason === 'in_app_browser';
  const isIframe = reason === 'iframe';
  const isBusy = reason === 'busy';
  const isInsecure = reason === 'insecure';
  const isUnsupported = reason === 'unsupported';
  const showOpenBrowser = isInApp || isIframe || (isDenied && retryCount >= 1);

  const title = isInApp
    ? copy.titleInApp
    : isIframe
      ? copy.titleIframe
      : isDenied
        ? copy.titleDenied
        : isBusy
          ? copy.titleBusy
          : isInsecure
            ? copy.titleInsecure
            : isUnsupported
              ? copy.titleUnsupported
              : copy.titleNotFound;

  const description = isInApp
    ? copy.descInApp
    : isIframe
      ? copy.descIframe
      : isDenied
        ? copy.descDenied
        : isBusy
          ? copy.descBusy
          : isInsecure
            ? copy.descInsecure
            : isUnsupported
              ? copy.descUnsupported
              : copy.descNotFound;

  const steps = isInApp
    ? copy.stepsInApp
    : isIframe
      ? copy.stepsIframe
      : isDenied
        ? copy.stepsDenied
        : isBusy
          ? copy.stepsBusy
          : [];

  const Icon = isBusy
    ? PhoneOff
    : isInsecure
      ? Lock
      : isInApp || isIframe
        ? ExternalLink
        : isDenied
          ? Mic
          : AlertTriangle;

  const iconTone = isBusy
    ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
    : isInsecure || isUnsupported || isInApp || isIframe
      ? 'bg-sky-400/15 text-sky-300 border-sky-400/35'
      : 'bg-[#4bb4c0]/15 text-[#66dce7] border-[#4bb4c0]/35';

  const currentHref = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-permission-modal-title"
      dir={dir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl bg-[#1d2226] border border-white/[0.14] p-5 sm:p-6 shadow-2xl space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconTone}`}>
              <Icon className="w-5 h-5" />
            </div>
            {diagnostic && (
              <span
                dir="ltr"
                className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/[0.12] text-[10px] font-mono font-bold text-[#d4dce5] truncate max-w-[180px]"
              >
                {diagnostic}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/[0.08] text-[#a1a7b3] hover:text-white flex items-center justify-center shrink-0"
            aria-label="Close microphone permission dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 id="mic-permission-modal-title" className="text-lg font-extrabold text-[#f4f5f7] leading-snug">
            {title}
          </h2>
          <p className="text-xs sm:text-[13px] text-[#c3cbd4] leading-relaxed">
            {description}
          </p>
        </div>

        {/* Live feedback whenever retry failed so button taps never feel broken */}
        {retryCount > 0 && (
          <div
            role="alert"
            className={`rounded-2xl px-3.5 py-2.5 border text-[11px] font-semibold leading-relaxed transition-colors ${
              flashRetry
                ? 'bg-amber-500/25 border-amber-300/60 text-amber-100'
                : 'bg-amber-500/12 border-amber-400/35 text-amber-200'
            }`}
          >
            {isBusy ? copy.stillBusyNotice : copy.stillBlockedNotice}
          </div>
        )}

        {steps.length > 0 && (
          <div className="rounded-2xl bg-[#14181b] border border-white/[0.08] p-3.5 space-y-2.5">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-[#dde3ea] leading-relaxed">
                <span
                  className="w-5 h-5 rounded-full text-[11px] font-extrabold text-[#0c1618] flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: accent }}
                >
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        )}

        {/* Helpful recovery buttons for Android Chrome, WebAPK, WhatsApp WebView, and iframe */}
        {(showOpenBrowser || isDenied || isBusy) && (
          <div className="grid grid-cols-2 gap-2">
            {(isDenied || isBusy) && (
              <button
                type="button"
                onClick={onReloadApp}
                className="min-h-[38px] px-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] border border-white/[0.1] text-[11px] font-bold text-[#f4f5f7] inline-flex items-center justify-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{copy.reloadBtn}</span>
              </button>
            )}
            {showOpenBrowser && (
              <a
                href={currentHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-[11px] font-bold text-sky-100 inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{copy.openBrowserBtn}</span>
              </a>
            )}
            {(isInApp || isIframe || (isDenied && retryCount >= 1)) && (
              <button
                type="button"
                onClick={() => {
                  onCopyLink();
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                }}
                className={`min-h-[38px] px-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] border border-white/[0.1] text-[11px] font-bold text-[#f4f5f7] inline-flex items-center justify-center gap-1.5 ${
                  !isDenied && !isBusy ? 'col-span-2' : 'col-span-2'
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{copied ? copy.copiedBtn : copy.copyLinkBtn}</span>
              </button>
            )}
          </div>
        )}

        {canImportAudio && onImportAudioFallback && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onImportAudioFallback();
            }}
            className="w-full min-h-[40px] px-3 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold text-emerald-200 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.importFallbackBtn}</span>
          </button>
        )}

        <div className="flex items-center gap-2 text-[11px] text-[#9fb3b8] px-1">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{copy.privacyNote}</span>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-[#e2e8f0] shrink-0 transition-colors"
          >
            {copy.closeBtn}
          </button>
          {!isUnsupported && !isInsecure && (
            <button
              type="button"
              disabled={isRetrying}
              onClick={onAllowAndRecord}
              className="flex-1 min-h-[44px] px-4 rounded-xl text-xs font-extrabold text-[#0a1416] inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
              style={{ backgroundColor: accent }}
            >
              {isRetrying ? (
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              ) : isDenied ? (
                <Mic className="w-4 h-4 shrink-0" />
              ) : (
                <RefreshCw className="w-4 h-4 shrink-0" />
              )}
              <span>{isDenied && retryCount === 0 ? copy.allowBtn : copy.retryBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
