import React from 'react';
import {
  AlertTriangle,
  Lock,
  Mic,
  PhoneOff,
  RefreshCw,
  ShieldCheck,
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
  isRetrying?: boolean;
  onAllowAndRecord: () => void;
  onClose: () => void;
}

interface MicPopupCopy {
  titleDenied: string;
  descDenied: string;
  stepsDenied: string[];
  titleBusy: string;
  descBusy: string;
  stepsBusy: string[];
  titleNotFound: string;
  descNotFound: string;
  titleInsecure: string;
  descInsecure: string;
  titleUnsupported: string;
  descUnsupported: string;
  allowBtn: string;
  retryBtn: string;
  closeBtn: string;
  privacyNote: string;
}

const MIC_COPY: Record<AppLanguage, MicPopupCopy> = {
  en: {
    titleDenied: 'Allow Microphone Access',
    descDenied: 'Your microphone permission is currently turned off or blocked. Enable it once to start recording cleanly.',
    stepsDenied: [
      'Tap "Allow Microphone" below and choose Allow in the popup.',
      'If no popup opens, tap the Lock / Site Settings icon in your browser bar.',
      'Set Microphone to Allow (or App Info → Permissions → Microphone on Android), then tap Try Again.',
    ],
    titleBusy: 'Microphone Is Busy',
    descBusy: 'Another app or an active phone call is currently using your microphone.',
    stepsBusy: [
      'End any active call or close other voice/video recording apps.',
      'Check if a green call or mic indicator is showing at the top of your phone.',
      'Come back here and tap Try Again.',
    ],
    titleNotFound: 'No Microphone Found',
    descNotFound: 'We could not detect a working microphone on this device. Connect a headset or mic and tap Try Again.',
    titleInsecure: 'Secure Connection Needed',
    descInsecure: 'Browsers only allow microphone access on HTTPS links. Open the official secure app link and try again.',
    titleUnsupported: 'Browser Does Not Support Recording',
    descUnsupported: 'Please open this app in the latest Google Chrome, Edge, or Safari browser to record audio.',
    allowBtn: 'Allow & Record',
    retryBtn: 'Try Again',
    closeBtn: 'Not Now',
    privacyNote: 'Your voice stays private on your device or inside your own account.',
  },
  hi: {
    titleDenied: 'माइक्रोफ़ोन परमिशन चालू करें',
    descDenied: 'अभी माइक्रोफ़ोन की परमिशन बंद या ब्लॉक है। रिकॉर्डिंग शुरू करने के लिए इसे एक बार Allow कर दें।',
    stepsDenied: [
      'नीचे "Allow & Record" दबाएं और पॉपअप में Allow चुनें।',
      'अगर पॉपअप न खुले, तो ब्राउज़र के ऊपर लॉक / सेटिंग आइकन पर टैप करें।',
      'Microphone को Allow करें (या Android App Info → Permissions → Microphone → Allow) और फिर कोशिश करें।',
    ],
    titleBusy: 'माइक्रोफ़ोन अभी व्यस्त है',
    descBusy: 'कोई दूसरा ऐप या चालू कॉल अभी आपका माइक्रोफ़ोन इस्तेमाल कर रहा है।',
    stepsBusy: [
      'चालू फोन कॉल काटें या कोई दूसरा रिकॉर्डिंग / वीडियो ऐप बंद करें।',
      'ऊपर हरे रंग का कॉल या माइक इंडिकेटर दिख रहा हो तो उसे बंद करें।',
      'फिर यहाँ वापस आकर "फिर कोशिश करें" दबाएं।',
    ],
    titleNotFound: 'माइक्रोफ़ोन नहीं मिला',
    descNotFound: 'इस डिवाइस पर चालू माइक्रोफ़ोन नहीं मिला। ईयरफ़ोन या माइक जोड़कर फिर से कोशिश करें।',
    titleInsecure: 'सुरक्षित लिंक (HTTPS) ज़रूरी है',
    descInsecure: 'माइक्रोफ़ोन परमिशन केवल सुरक्षित HTTPS लिंक पर ही काम करती है। सही ऐप लिंक से खोलें।',
    titleUnsupported: 'यह ब्राउज़र रिकॉर्डिंग सपोर्ट नहीं करता',
    descUnsupported: 'कृपया इस ऐप को लेटेस्ट Google Chrome, Edge या Safari ब्राउज़र में खोलें।',
    allowBtn: 'Allow करें और रिकॉर्ड करें',
    retryBtn: 'फिर कोशिश करें',
    closeBtn: 'अभी नहीं',
    privacyNote: 'आपकी रिकॉर्डिंग पूरी तरह आपके डिवाइस या आपके अपने अकाउंट में सुरक्षित रहती है।',
  },
  ur: {
    titleDenied: 'مائیکروفون کی اجازت دیں',
    descDenied: 'اس وقت مائیکروفون کی اجازت بند یا بلاک ہے۔ ریکارڈنگ شروع کرنے کے لیے ایک بار Allow کر دیں۔',
    stepsDenied: [
      'نیچے "Allow & Record" دبائیں اور پاپ اپ میں Allow منتخب کریں۔',
      'اگر پاپ اپ نہ آئے تو براؤزر بار میں لاک / سیٹنگ آئیکن پر ٹیپ کریں۔',
      'Microphone کو Allow کریں (یا Android App Info → Permissions → Microphone) اور دوبارہ کوشش کریں۔',
    ],
    titleBusy: 'مائیکروفون مصروف ہے',
    descBusy: 'کوئی دوسری ایپ یا جاری فون کال اس وقت آپ کا مائیکروفون استعمال کر رہی ہے۔',
    stepsBusy: [
      'جاری فون کال ختم کریں یا دوسری ریکارڈنگ ایپس بند کریں۔',
      'فون کے اوپر سبز کال یا مائیک آئیکن نظر آئے تو اسے بند کر دیں۔',
      'پھر واپس آ کر دوبارہ کوشش کریں۔',
    ],
    titleNotFound: 'مائیکروفون نہیں ملا',
    descNotFound: 'اس ڈیوائس پر مائیکروفون دستیاب نہیں۔ ہیڈسیٹ یا مائیک لگا کر دوبارہ کوشش کریں۔',
    titleInsecure: 'محفوظ لنک (HTTPS) ضروری ہے',
    descInsecure: 'براؤزر صرف محفوظ HTTPS لنک پر مائیکروفون کی اجازت دیتا ہے۔',
    titleUnsupported: 'ریکارڈنگ سپورٹ دستیاب نہیں',
    descUnsupported: 'براہ کرم اس ایپ کو تازہ ترین Chrome، Edge یا Safari میں کھولیں۔',
    allowBtn: 'اجازت دیں اور ریکارڈ کریں',
    retryBtn: 'دوبارہ کوشش کریں',
    closeBtn: 'ابھی نہیں',
    privacyNote: 'آپ کی آواز مکمل طور پر آپ کے ڈیوائس یا آپ کے ذاتی اکاؤنٹ میں محفوظ رہتی ہے۔',
  },
  ar: {
    titleDenied: 'السماح باستخدام الميكروفون',
    descDenied: 'صلاحية الميكروفون متوقفة أو محظورة حالياً. قم بالسماح لها مرة واحدة لبدء التسجيل بسهولة.',
    stepsDenied: [
      'اضغط على "سماح وتسجيل" بالأسفل واختر سماح في النافذة المنبثقة.',
      'إذا لم تظهر النافذة، اضغط على أيقونة القفل أو الإعدادات في شريط المتصفح.',
      'اجعل الميكروفون مسموحاً (أو معلومات التطبيق ← الأذونات ← الميكروفون) ثم أعد المحاولة.',
    ],
    titleBusy: 'الميكروفون مشغول حالياً',
    descBusy: 'هناك تطبيق آخر أو مكالمة هاتفية نشطة تستخدم الميكروفون الآن.',
    stepsBusy: [
      'أنهِ المكالمة الحالية أو أغلق تطبيقات التسجيل الأخرى.',
      'تحقق من أي مؤشر أخضر للمكالمة أو الميكروفون أعلى الشاشة.',
      'عد إلى هنا واضغط على إعادة المحاولة.',
    ],
    titleNotFound: 'لم يتم العثور على ميكروفون',
    descNotFound: 'تعذر العثور على ميكروفون في هذا الجهاز. قم بتوصيل سماعة أو ميكروفون وأعد المحاولة.',
    titleInsecure: 'مطلوب اتصال آمن (HTTPS)',
    descInsecure: 'المتصفحات تسمح بالميكروفون فقط عبر روابط HTTPS الآمنة.',
    titleUnsupported: 'المتصفح لا يدعم التسجيل',
    descUnsupported: 'يرجى فتح التطبيق باستخدام أحدث إصدار من Chrome أو Edge أو Safari.',
    allowBtn: 'سماح وتسجيل',
    retryBtn: 'إعادة المحاولة',
    closeBtn: 'ليس الآن',
    privacyNote: 'تسجيلاتك تبقى خاصة على جهازك أو داخل حسابك الشخصي فقط.',
  },
  ne: {
    titleDenied: 'माइक्रोफोन अनुमति दिनुहोस्',
    descDenied: 'अहिले माइक्रोफोन अनुमति बन्द वा ब्लक छ। रेकर्डिङ सुरु गर्न एकपटक Allow गर्नुहोस्।',
    stepsDenied: [
      'तल "Allow & Record" थिच्नुहोस् र पपअपमा Allow छान्नुहोस्।',
      'पपअप नखुले ब्राउजरको माथि लक / सेटिङ आइकनमा ट्याप गर्नुहोस्।',
      'Microphone लाई Allow गर्नुहोस् (वा App Info → Permissions → Microphone) र फेरि प्रयास गर्नुहोस्।',
    ],
    titleBusy: 'माइक्रोफोन व्यस्त छ',
    descBusy: 'अर्को एप वा चलिरहेको कलले अहिले तपाईंको माइक्रोफोन प्रयोग गरिरहेको छ।',
    stepsBusy: [
      'चलिरहेको फोन कल बन्द गर्नुहोस् वा अन्य रेकर्डिङ एप बन्द गर्नुहोस्।',
      'स्क्रिनको माथि हरियो कल वा माइक संकेत छ भने बन्द गर्नुहोस्।',
      'त्यसपछि यहाँ फर्केर फेरि प्रयास गर्नुहोस्।',
    ],
    titleNotFound: 'माइक्रोफोन भेटिएन',
    descNotFound: 'यो डिभाइसमा माइक्रोफोन भेटिएन। हेडसेट वा माइक जोडेर फेरि प्रयास गर्नुहोस्।',
    titleInsecure: 'सुरक्षित लिंक (HTTPS) चाहिन्छ',
    descInsecure: 'माइक्रोफोन अनुमति केवल सुरक्षित HTTPS लिंकमा मात्र काम गर्छ।',
    titleUnsupported: 'यो ब्राउजरले रेकर्डिङ सपोर्ट गर्दैन',
    descUnsupported: 'कृपया नवीनतम Google Chrome, Edge वा Safari मा खोल्नुहोस्।',
    allowBtn: 'Allow गरेर रेकर्ड गर्नुहोस्',
    retryBtn: 'फेरि प्रयास गर्नुहोस्',
    closeBtn: 'अहिले होइन',
    privacyNote: 'तपाईंको आवाज सुरक्षित रूपमा आफ्नै डिभाइस वा आफ्नै अकाउन्टमा मात्र रहन्छ।',
  },
  roman: {
    titleDenied: 'Microphone Permission Chalu Karein',
    descDenied: 'Abhi microphone permission band ya block hai. Recording shuru karne ke liye ek baar Allow kar dein.',
    stepsDenied: [
      'Neeche "Allow & Record" dabayein aur popup me Allow chunein.',
      'Agar popup na khule, to browser bar ke lock / settings icon par tap karein.',
      'Microphone ko Allow karein (ya Android App Info → Permissions → Microphone) aur Try Again dabayein.',
    ],
    titleBusy: 'Microphone Abhi Busy Hai',
    descBusy: 'Koi doosra app ya chal rahi phone call abhi aapka microphone use kar rahi hai.',
    stepsBusy: [
      'Chal rahi call kaat dein ya doosre recording / video apps band karein.',
      'Phone ke upar green call ya mic indicator dikhe to use band karein.',
      'Phir yahan wapas aakar Try Again dabayein.',
    ],
    titleNotFound: 'Microphone Nahi Mila',
    descNotFound: 'Is device par working microphone nahi mila. Headset ya mic laga kar Try Again karein.',
    titleInsecure: 'Secure Link (HTTPS) Zaroori Hai',
    descInsecure: 'Browsers sirf secure HTTPS link par hi microphone permission dete hain.',
    titleUnsupported: 'Browser Recording Support Nahi Karta',
    descUnsupported: 'Is app ko latest Google Chrome, Edge ya Safari me open karein.',
    allowBtn: 'Allow & Record',
    retryBtn: 'Try Again',
    closeBtn: 'Abhi Nahi',
    privacyNote: 'Aapki recording bilkul private aapke device ya aapke apne account me hi rehti hai.',
  },
};

export const MicPermissionModal: React.FC<MicPermissionModalProps> = ({
  open,
  reason,
  language,
  accent,
  isRetrying = false,
  onAllowAndRecord,
  onClose,
}) => {
  if (!open) return null;

  const copy = MIC_COPY[language] ?? MIC_COPY.en;
  const dir = getLanguageDir(language);

  const isDenied = reason === 'denied';
  const isBusy = reason === 'busy';
  const isInsecure = reason === 'insecure';
  const isUnsupported = reason === 'unsupported';

  const title = isDenied
    ? copy.titleDenied
    : isBusy
      ? copy.titleBusy
      : isInsecure
        ? copy.titleInsecure
        : isUnsupported
          ? copy.titleUnsupported
          : copy.titleNotFound;

  const description = isDenied
    ? copy.descDenied
    : isBusy
      ? copy.descBusy
      : isInsecure
        ? copy.descInsecure
        : isUnsupported
          ? copy.descUnsupported
          : copy.descNotFound;

  const steps = isDenied ? copy.stepsDenied : isBusy ? copy.stepsBusy : [];

  const Icon = isBusy ? PhoneOff : isInsecure ? Lock : isDenied ? Mic : AlertTriangle;
  const iconTone = isBusy
    ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
    : isInsecure || isUnsupported
      ? 'bg-sky-400/15 text-sky-300 border-sky-400/35'
      : 'bg-[#4bb4c0]/15 text-[#66dce7] border-[#4bb4c0]/35';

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
        className="w-full max-w-sm rounded-3xl bg-[#1d2226] border border-white/[0.14] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${iconTone}`}>
            <Icon className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/[0.08] text-[#a1a7b3] hover:text-white flex items-center justify-center"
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
              <span>{isDenied ? copy.allowBtn : copy.retryBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
