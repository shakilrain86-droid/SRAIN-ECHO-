import type { AppLanguage } from '../types';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'ar', nativeLabel: 'العربية (Arabic)', englishName: 'Arabic', dir: 'rtl' },
  { code: 'ne', nativeLabel: 'नेपाली (Nepali)', englishName: 'Nepali', dir: 'ltr' },
  { code: 'ur', nativeLabel: 'اردو (Urdu)', englishName: 'Urdu', dir: 'rtl' },
  { code: 'hi', nativeLabel: 'हिन्दी (Hindi)', englishName: 'Hindi', dir: 'ltr' },
  { code: 'roman', nativeLabel: 'Roman Urdu', englishName: 'Roman Urdu', dir: 'ltr' },
];

export interface TranslationDict {
  // Header & Menu
  signIn: string;
  menuRecordings: string;
  menuPresets: string;
  menuSettings: string;
  menuPlans: string;
  menuAbout: string;
  menuWelcome: string;
  menuAdmin: string;
  reset: string;
  adminShort: string;

  // Studio
  readyStatus: string;
  recordingStatus: string;
  pausedStatus: string;
  stoppedStatus: string;
  savedStatus: string;
  noAudioStatus: string;
  micUnavailableStatus: string;
  demoReadyStatus: string;
  stop: string;
  star: string;
  saved: string;
  replay: string;
  record: string;
  stopRec: string;
  hold: string;
  pauseRecLabel: string;
  resumeRecLabel: string;
  retry: string;

  // Settings
  quickPresets: string;
  viewAllPresets: string;
  recordButton: string;
  holdToRecord: string;
  tapToStart: string;
  uploadTitle: string;
  uploadDesc: string;
  uploadBtn: string;
  voiceShaping: string;
  voiceThinThick: string;
  voiceSize: string;
  soundEffects: string;
  echoEffect: string;
  echoEffectDesc: string;
  echoVolume: string;
  echoVolumeDesc: string;
  echoDelay: string;
  echoDelayDesc: string;
  broadcastLeveler: string;
  broadcastLevelerDesc: string;
  warmth: string;
  warmthDesc: string;
  reverb: string;
  reverbDesc: string;
  noiseSuppression: string;
  noiseSuppressionDesc: string;
  lowCut: string;
  lowCutDesc: string;
  ambientShift: string;
  ambientShiftDesc: string;
  liveMonitor: string;
  liveMonitorDesc: string;
  defaultExportFormat: string;
  interfaceLanguage: string;
  mp3Option: string;
  wavOption: string;

  // Recordings
  recordingsTitle: string;
  recordingsSubtitle: string;
  loadDemo: string;
  noRecordingsMsg: string;
  loadDemoSample: string;
  rename: string;
  renameTitle: string;
  cancel: string;
  save: string;
  voicePresetLabel: string;
  playOriginal: string;
  playEcho: string;
  previewDownloadShare: string;
  done: string;
  demoTag: string;
  savedTag: string;

  // Plans & About
  guestPlanTitle: string;
  guestPlanDesc: string;
  freePlanTitle: string;
  freePlanDesc: string;
  proPlanTitle: string;
  proPlanDesc: string;
  durationsLine: string;
  unlockedLabel: string;
  creatorSupport: string;
  phoneLabel: string;
  whatsappBtn: string;
  callBtn: string;
  emailBtn: string;
  copyPhone: string;
  copyGmail: string;
  communityMetrics: string;
  adminPanelLink: string;
  savedOnDevice: string;
  metricUsers: string;
  metricGmail: string;
  metricPro: string;
  metricLifetime: string;
  metricFree: string;
  metricOtp: string;

  // Export Modal
  exportModalTitle: string;
  originalClean: string;
  echoWithEffect: string;
  effectPresetLabel: string;
  fileFormatLabel: string;
  previewBeforeDownload: string;
  renderingAudio: string;
  echoTailAdded: string;
  downloadBtn: string;
  directLink: string;
  shareToSocial: string;
  copyCaption: string;
  copied: string;
  sharePhoneMenu: string;
  socialVideoTitle: string;
  socialVideoDesc: string;
  createVideoBtn: string;

  // Preset Picker Modal
  studioPresetsTitle: string;
  presetPickerSubtitle: string;
  presetPickerFooter: string;
  viewPlans: string;
  freeLoginLabel: string;

  // Auth Modal
  accountTitle: string;
  guestStudioUser: string;
  signInUnlockMsg: string;
  signOut: string;
  tabLogin: string;
  tabCreate: string;
  tabOtp: string;
  autoConnect: string;
  rememberedGmails: string;
  connectBtn: string;
  goBtn: string;
  createAccountBtn: string;
  otpRemaining: string;
  generateOtp: string;
  verifyResetOtp: string;
  placeholderGmailOrUser: string;
  placeholderPassword: string;
  placeholderFullName: string;
  placeholderGmail: string;
  placeholderMobile: string;
  placeholderUsername: string;
  placeholderOtpUser: string;
  placeholderOtpCode: string;
  placeholderNewPass: string;

  // Toasts
  toastSettingsReset: string;
  toastSavedRec: string;
  toastRenamed: string;
  toastDeleted: string;
  toastDownloaded: string;
  toastDemoLoaded: string;
  toastPhoneCopied: string;
  toastEmailCopied: string;
  toastCaptionCopied: string;
  toastShared: string;
  toastShareFallback: string;
  toastVideoSaved: string;
  toastStopRecForWelcome: string;
}

const EN: TranslationDict = {
  signIn: 'Sign In',
  menuRecordings: 'Recordings',
  menuPresets: 'Echo Presets',
  menuSettings: 'Settings',
  menuPlans: 'Subscription Plans',
  menuAbout: 'About & Contact',
  menuWelcome: 'Welcome Screen',
  menuAdmin: 'Admin Control Panel',
  reset: 'Reset',
  adminShort: 'Admin',

  readyStatus: 'Ready — Studio Audio Engine',
  recordingStatus: 'Recording...',
  pausedStatus: 'Paused — Tap Resume to continue',
  stoppedStatus: 'Stopped',
  savedStatus: 'Recorded — Tap Star or Replay',
  noAudioStatus: 'Ready — No audio captured',
  micUnavailableStatus: 'Microphone unavailable — Check permission',
  demoReadyStatus: 'Demo Ready — Replay or Download',
  stop: 'STOP',
  star: 'STAR',
  saved: 'SAVED',
  replay: 'REPLAY',
  record: 'RECORD',
  stopRec: 'STOP REC',
  hold: 'HOLD',
  pauseRecLabel: 'Pause recording',
  resumeRecLabel: 'Resume recording',
  retry: 'Retry',

  quickPresets: 'QUICK STUDIO PRESETS',
  viewAllPresets: 'View All',
  recordButton: 'Record button',
  holdToRecord: 'Hold to record / release to stop',
  tapToStart: 'Tap to start / stop',
  uploadTitle: 'Upload Audio for Echo & Effects',
  uploadDesc: 'Import MP3, WAV, M4A, or OGG to apply Echo, Podcast, or Voice effects.',
  uploadBtn: 'Upload Audio',
  voiceShaping: 'VOICE SHAPING',
  voiceThinThick: 'Voice: Thin ↔ Thick',
  voiceSize: 'Voice Size: Small ↔ Large',
  soundEffects: 'SOUND EFFECTS',
  echoEffect: 'Echo effect',
  echoEffectDesc: 'Refined echo on playback & export',
  echoVolume: 'Echo volume',
  echoVolumeDesc: 'Volume of each echo (default 30%)',
  echoDelay: 'Echo delay',
  echoDelayDesc: 'Delay before echo (default 0.2s)',
  broadcastLeveler: 'Broadcast auto-leveler',
  broadcastLevelerDesc: 'Balances loud and soft phrases like a radio studio',
  warmth: 'Studio warmth & clarity',
  warmthDesc: 'De-mud, presence & compression',
  reverb: 'Studio reverb',
  reverbDesc: 'Subtle room ambience tail for echo presets',
  noiseSuppression: 'Noise suppression & soft gate',
  noiseSuppressionDesc: 'Reduces room hiss & background noise between words',
  lowCut: 'Low-cut hum filter (85 Hz)',
  lowCutDesc: 'Removes low-frequency rumble & mic bumps',
  ambientShift: 'Ambient subtle color shift',
  ambientShiftDesc: 'Gently shifts subtle background hue while recording',
  liveMonitor: 'Live Mic Monitor',
  liveMonitorDesc: 'Use headphones while monitoring',
  defaultExportFormat: 'Default Export Format',
  interfaceLanguage: 'Interface Language',
  mp3Option: 'MP3 (128kbps — Social Media Ready)',
  wavOption: 'WAV (16-bit Lossless Studio PCM)',

  recordingsTitle: 'Recordings & Downloads',
  recordingsSubtitle: 'saved tracks · export genuine playable WAV or MP3 files',
  loadDemo: 'Load Demo',
  noRecordingsMsg: 'No recordings saved yet. Record your voice in the Studio, import an audio file, or load the demo sample.',
  loadDemoSample: 'Load Demo Sample',
  rename: 'Rename',
  renameTitle: 'Rename Recording',
  cancel: 'Cancel',
  save: 'Save',
  voicePresetLabel: 'Voice / Echo Preset',
  playOriginal: 'Play Original',
  playEcho: 'Play Echo',
  previewDownloadShare: 'Preview, Download & Social Share',
  done: 'Saved',
  demoTag: 'Demo',
  savedTag: 'Saved',

  guestPlanTitle: 'Guest (No Login)',
  guestPlanDesc: 'Original (Default Clean) & Basic Clean Echo with reliable WAV & MP3 downloads.',
  freePlanTitle: 'Free Gmail Account',
  freePlanDesc: 'Adds Advanced Studio Echo, Studio Vocal Clarity & Podcast Pro Voice — 5 high-quality presets free.',
  proPlanTitle: 'Pro Subscriber (Admin Activated)',
  proPlanDesc: 'Unlocks all studio presets (Golden Premier Hall Echo, Broadcast Master, Podcast Pro & DSP Voice Converters) + Upload Audio.',
  durationsLine: 'Durations: 1 Month · 2 Months · 3 Months · 6 Months · 1 Year · Lifetime',
  unlockedLabel: 'Unlocked',
  creatorSupport: 'CREATOR & SUPPORT',
  phoneLabel: 'Phone / WhatsApp:',
  whatsappBtn: 'WhatsApp',
  callBtn: 'Call',
  emailBtn: 'Email',
  copyPhone: 'Copy Phone',
  copyGmail: 'Copy Gmail',
  communityMetrics: 'COMMUNITY METRICS',
  adminPanelLink: 'Admin Panel',
  savedOnDevice: 'Saved recordings on this device:',
  metricUsers: 'Users',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'Lifetime',
  metricFree: 'Free',
  metricOtp: 'OTP Used',

  exportModalTitle: 'Export & Social Share Studio',
  originalClean: 'Original (Clean)',
  echoWithEffect: 'Echo / Effect',
  effectPresetLabel: 'Effect Preset',
  fileFormatLabel: 'File Format',
  previewBeforeDownload: 'Preview exact export file',
  renderingAudio: 'Rendering playable audio...',
  echoTailAdded: 'Echo tail preserved so the ending fades naturally.',
  downloadBtn: 'Download',
  directLink: 'Direct link',
  shareToSocial: 'Share to Social Media',
  copyCaption: 'Copy Caption',
  copied: 'Copied',
  sharePhoneMenu: 'Share Audio File (WhatsApp, Telegram, Mail & More)',
  socialVideoTitle: 'Social Video Card (Status / Reels / Shorts)',
  socialVideoDesc: 'Export a square waveform video with your audio ready to post directly.',
  createVideoBtn: 'Export Video',

  studioPresetsTitle: 'Studio Presets',
  presetPickerSubtitle: '100% copyright-free studio DSP · Guest 2 · Free 5 · Pro all',
  presetPickerFooter: 'Free Gmail unlocks 5; Pro unlocks all.',
  viewPlans: 'View Plans',
  freeLoginLabel: 'Free Gmail',

  accountTitle: 'SRAIN ECHO Account',
  guestStudioUser: 'Guest Studio User',
  signInUnlockMsg: 'Sign in to unlock 5 presets',
  signOut: 'Sign Out',
  tabLogin: 'Login',
  tabCreate: 'Create',
  tabOtp: 'OTP (2x)',
  autoConnect: 'Auto-Connect:',
  rememberedGmails: 'REMEMBERED GMAIL ACCOUNTS (1-TAP RE-CONNECT)',
  connectBtn: 'Connect',
  goBtn: 'Go',
  createAccountBtn: 'Create Free Account',
  otpRemaining: 'Remaining OTP resets:',
  generateOtp: 'Generate OTP Code',
  verifyResetOtp: 'Verify OTP & Reset Password',
  placeholderGmailOrUser: 'Gmail or Username',
  placeholderPassword: 'Password',
  placeholderFullName: 'Full name',
  placeholderGmail: 'Gmail address',
  placeholderMobile: 'Mobile number (optional)',
  placeholderUsername: 'Username',
  placeholderOtpUser: 'Gmail, username, or mobile',
  placeholderOtpCode: '6-digit OTP code',
  placeholderNewPass: 'New password (min 4 chars)',

  toastSettingsReset: 'Settings reset to defaults',
  toastSavedRec: 'Saved to Recordings',
  toastRenamed: 'Recording renamed',
  toastDeleted: 'Recording deleted',
  toastDownloaded: 'Downloaded',
  toastDemoLoaded: 'Demo sample loaded — ready to play, download WAV/MP3, or share',
  toastPhoneCopied: 'Phone copied',
  toastEmailCopied: 'Email copied',
  toastCaptionCopied: 'Caption copied',
  toastShared: 'Audio shared',
  toastShareFallback: 'File downloaded & caption copied — upload directly to WhatsApp, Instagram, or YouTube',
  toastVideoSaved: 'Social video saved:',
  toastStopRecForWelcome: 'Stop recording first to open Welcome Screen',
};

const HI: TranslationDict = {
  signIn: 'लॉगिन',
  menuRecordings: 'रिकॉर्डिंग्स',
  menuPresets: 'इको प्रीसेट',
  menuSettings: 'सेटिंग्स',
  menuPlans: 'सब्सक्रिप्शन प्लान्स',
  menuAbout: 'परिचय और संपर्क',
  menuWelcome: 'स्वागत स्क्रीन',
  menuAdmin: 'एडमिन कंट्रोल पैनल',
  reset: 'रीसेट',
  adminShort: 'एडमिन',

  readyStatus: 'तैयार — स्टूडियो ऑडियो इंजन',
  recordingStatus: 'रिकॉर्डिंग जारी है...',
  pausedStatus: 'रोका गया (होल्ड) — जारी रखने के लिए दबाएँ',
  stoppedStatus: 'रोक दिया गया',
  savedStatus: 'रिकॉर्ड हो गया — स्टार या रीप्ले दबाएँ',
  noAudioStatus: 'तैयार — कोई ऑडियो नहीं मिला',
  micUnavailableStatus: 'माइक उपलब्ध नहीं — अनुमति जाँचें',
  demoReadyStatus: 'डेमो तैयार — सुनें या डाउनलोड करें',
  stop: 'स्टॉप',
  star: 'स्टार',
  saved: 'सेव हो गया',
  replay: 'रीप्ले',
  record: 'रिकॉर्ड',
  stopRec: 'रोकें',
  hold: 'दबाकर रखें',
  pauseRecLabel: 'रिकॉर्डिंग होल्ड करें',
  resumeRecLabel: 'रिकॉर्डिंग जारी रखें',
  retry: 'फिर प्रयास करें',

  quickPresets: 'क्विक स्टूडियो प्रीसेट',
  viewAllPresets: 'सभी देखें',
  recordButton: 'रिकॉर्ड बटन',
  holdToRecord: 'दबाकर रखें, छोड़ने पर रुकेगा',
  tapToStart: 'शुरू और बंद करने के लिए टैप करें',
  uploadTitle: 'अपना ऑडियो अपलोड करके इको लगाएँ',
  uploadDesc: 'MP3, WAV, M4A या OGG फ़ाइल जोड़ें, कोई भी इफेक्ट लगाएँ और डाउनलोड करें।',
  uploadBtn: 'ऑडियो अपलोड करें',
  voiceShaping: 'वॉइस शेपिंग (पतली ↔ मोटी)',
  voiceThinThick: 'आवाज़: पतली ↔ मोटी',
  voiceSize: 'आवाज़ साइज: छोटी ↔ बड़ी/भारी',
  soundEffects: 'साउंड इफेक्ट्स',
  echoEffect: 'इको इफेक्ट (Echo effect)',
  echoEffectDesc: 'प्लेबैक और एक्सपोर्ट में साफ़ स्टूडियो इको',
  echoVolume: 'इको वॉल्यूम (Echo volume)',
  echoVolumeDesc: 'हर इको की आवाज़ (डिफ़ॉल्ट 30%)',
  echoDelay: 'इको डिले (Echo delay)',
  echoDelayDesc: 'इको आने से पहले का समय (डिफ़ॉल्ट 0.2s)',
  broadcastLeveler: 'रेडियो स्मूथ ऑटो-लेवलर',
  broadcastLevelerDesc: 'तेज़ और धीमी आवाज़ को बराबर व स्टूडियो जैसा स्मूथ बनाता है',
  warmth: 'स्टूडियो वार्म्थ और क्लैरिटी',
  warmthDesc: 'डी-मड EQ, प्रेजेंस और स्मूथ कंप्रेसर',
  reverb: 'स्टूडियो रीवर्ब (Reverb)',
  reverbDesc: 'हल्की हॉल एम्बिएंस गहराई',
  noiseSuppression: 'नॉइज़ सप्रेशन व सॉफ्ट गेट',
  noiseSuppressionDesc: 'बैकग्राउंड शोर और शांत हिस्सों की हिस घटाएँ',
  lowCut: 'लो-कट हम फ़िल्टर (85 Hz)',
  lowCutDesc: 'पंखे व भारी गूंज को कम करें',
  ambientShift: 'स्क्रीन हल्का कलर शिफ्ट',
  ambientShiftDesc: 'स्टूडियो बैकग्राउंड का रंग धीरे-धीरे हल्का बदलेगा',
  liveMonitor: 'लाइव माइक मॉनिटर',
  liveMonitorDesc: 'हेडफ़ोन लगाकर रिकॉर्डिंग सुनें',
  defaultExportFormat: 'डिफ़ॉल्ट डाउनलोड फ़ॉर्मेट',
  interfaceLanguage: 'भाषा (Language)',
  mp3Option: 'MP3 (128kbps — सोशल मीडिया रेडी)',
  wavOption: 'WAV (16-bit लॉसलेस स्टूडियो PCM)',

  recordingsTitle: 'रिकॉर्डिंग्स और डाउनलोड',
  recordingsSubtitle: 'ऑडियो फ़ाइलें · हर रिकॉर्डिंग असली WAV या MP3 में डाउनलोड करें',
  loadDemo: 'डेमो जोड़ें',
  noRecordingsMsg: 'अभी कोई रिकॉर्डिंग सेव नहीं है। स्टूडियो से अपनी आवाज़ रिकॉर्ड करें या डेमो सैंपल जोड़ें।',
  loadDemoSample: 'डेमो ऑडियो लोड करें',
  rename: 'नाम बदलें',
  renameTitle: 'रिकॉर्डिंग का नाम बदलें',
  cancel: 'रद्द करें',
  save: 'सेव करें',
  voicePresetLabel: 'इको / आवाज़ इफेक्ट चुनें',
  playOriginal: 'ओरिजिनल सुनें',
  playEcho: 'इको सुनें',
  previewDownloadShare: 'प्रिव्यू, डाउनलोड और सोशल मीडिया शेयर',
  done: 'हो गया',
  demoTag: 'डेमो',
  savedTag: 'सेव',

  guestPlanTitle: 'गेस्ट (बिना लॉगिन)',
  guestPlanDesc: 'Original और Basic Clean Echo प्रीसेट के साथ असली WAV और MP3 डाउनलोड मुफ्त।',
  freePlanTitle: 'फ्री Gmail अकाउंट',
  freePlanDesc: 'Advanced Studio Echo, Studio Vocal Clarity और Podcast Pro Voice — कुल 5 प्रीसेट मुफ्त।',
  proPlanTitle: 'Pro सब्सक्राइबर (एडमिन एक्टिवेटेड)',
  proPlanDesc: 'सभी स्टूडियो प्रीसेट (Golden Hall Echo, Broadcast Master और वॉइस कन्वर्टर) + ऑडियो अपलोड।',
  durationsLine: 'अवधि: 1 महीना · 2 महीने · 3 महीने · 6 महीने · 1 साल · लाइफटाइम',
  unlockedLabel: 'अनलॉक',
  creatorSupport: 'क्रिएटर और सहायता',
  phoneLabel: 'फ़ोन / WhatsApp:',
  whatsappBtn: 'WhatsApp',
  callBtn: 'कॉल',
  emailBtn: 'ईमेल',
  copyPhone: 'फ़ोन कॉपी',
  copyGmail: 'Gmail कॉपी',
  communityMetrics: 'कम्युनिटी आँकड़े (लोकल)',
  adminPanelLink: 'एडमिन पैनल',
  savedOnDevice: 'इस डिवाइस पर सेव रिकॉर्डिंग्स:',
  metricUsers: 'यूज़र्स',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'लाइफटाइम',
  metricFree: 'फ्री',
  metricOtp: 'OTP उपयोग',

  exportModalTitle: 'डाउनलोड और सोशल शेयर स्टूडियो',
  originalClean: 'ओरिजिनल (क्लीन)',
  echoWithEffect: 'इको / इफेक्ट के साथ',
  effectPresetLabel: 'इफेक्ट प्रीसेट',
  fileFormatLabel: 'फ़ाइल फ़ॉर्मेट',
  previewBeforeDownload: 'डाउनलोड से पहले सुनें',
  renderingAudio: 'ऑडियो तैयार हो रहा है...',
  echoTailAdded: 'इको टेल अपने आप जोड़ा गया है ताकि आवाज़ अधूरी न कटे।',
  downloadBtn: 'डाउनलोड करें',
  directLink: 'सीधे सेव करें',
  shareToSocial: 'सोशल मीडिया पर शेयर करें',
  copyCaption: 'कैप्शन कॉपी',
  copied: 'कॉपी हुआ',
  sharePhoneMenu: 'फ़ोन शेयर मेनू खोलें (WhatsApp / Insta / Drive)',
  socialVideoTitle: 'Instagram / WhatsApp स्टेटस के लिए वीडियो बनाएँ',
  socialVideoDesc: 'वेवफ़ॉर्म एनिमेशन और ऑडियो के साथ वीडियो एक्सपोर्ट करें।',
  createVideoBtn: 'वीडियो बनाएँ',

  studioPresetsTitle: 'स्टूडियो प्रीसेट',
  presetPickerSubtitle: '100% कॉपीराइट-फ्री स्टूडियो DSP · गेस्ट 2 · फ्री 5 · Pro सभी',
  presetPickerFooter: 'फ्री Gmail से 5, Pro से सभी प्रीसेट अनलॉक होते हैं।',
  viewPlans: 'प्लान देखें',
  freeLoginLabel: 'फ्री लॉगिन',

  accountTitle: 'SRAIN ECHO अकाउंट',
  guestStudioUser: 'गेस्ट स्टूडियो यूज़र',
  signInUnlockMsg: '5 प्रीसेट अनलॉक करने के लिए लॉगिन करें',
  signOut: 'साइन आउट',
  tabLogin: 'लॉगिन',
  tabCreate: 'नया खाता',
  tabOtp: 'OTP (2x)',
  autoConnect: 'ऑटो-कनेक्ट:',
  rememberedGmails: 'सेव Gmail अकाउंट्स (1-टैप कनेक्ट)',
  connectBtn: 'कनेक्ट',
  goBtn: 'जाएँ',
  createAccountBtn: 'फ्री अकाउंट बनाएँ',
  otpRemaining: 'बचे हुए OTP रीसेट:',
  generateOtp: 'OTP कोड बनाएँ',
  verifyResetOtp: 'OTP जांचें और पासवर्ड बदलें',
  placeholderGmailOrUser: 'Gmail या यूज़रनेम',
  placeholderPassword: 'पासवर्ड',
  placeholderFullName: 'पूरा नाम',
  placeholderGmail: 'Gmail पता',
  placeholderMobile: 'मोबाइल नंबर (वैकल्पिक)',
  placeholderUsername: 'यूज़रनेम',
  placeholderOtpUser: 'Gmail, यूज़रनेम या मोबाइल',
  placeholderOtpCode: '6-अंकों का OTP कोड',
  placeholderNewPass: 'नया पासवर्ड (कम से कम 4 अक्षर)',

  toastSettingsReset: 'सेटिंग्स रीसेट हो गईं',
  toastSavedRec: 'रिकॉर्डिंग सेव हो गई',
  toastRenamed: 'नाम बदल दिया गया',
  toastDeleted: 'रिकॉर्डिंग हटा दी गई',
  toastDownloaded: 'डाउनलोड हो गया:',
  toastDemoLoaded: 'डेमो ऑडियो तैयार है! अब सुनें या डाउनलोड करें।',
  toastPhoneCopied: 'फ़ोन नंबर कॉपी हुआ',
  toastEmailCopied: 'Gmail कॉपी हुआ',
  toastCaptionCopied: 'कैप्शन कॉपी हुआ',
  toastShared: 'ऑडियो शेयर हो गया',
  toastShareFallback: 'फ़ाइल डाउनलोड हुई और कैप्शन कॉपी हुआ — WhatsApp / Instagram पर अपलोड करें',
  toastVideoSaved: 'सोशल वीडियो तैयार:',
  toastStopRecForWelcome: 'स्वागत स्क्रीन देखने के लिए पहले रिकॉर्डिंग रोकें',
};

const NE: TranslationDict = {
  signIn: 'साइन इन',
  menuRecordings: 'रेकर्डिङहरू',
  menuPresets: 'इको प्रिसेटहरू',
  menuSettings: 'सेटिङहरू',
  menuPlans: 'सदस्यता प्लानहरू',
  menuAbout: 'परिचय र सम्पर्क',
  menuWelcome: 'स्वागत स्क्रिन',
  menuAdmin: 'एडमिन कन्ट्रोल प्यानल',
  reset: 'रिसेट',
  adminShort: 'एडमिन',

  readyStatus: 'तयार — स्टुडियो अडियो इन्जिन',
  recordingStatus: 'रेकर्डिङ भइरहेको छ...',
  pausedStatus: 'रोकियो (होल्ड) — जारी राख्न थिच्नुहोस्',
  stoppedStatus: 'रोकियो',
  savedStatus: 'रेकर्ड भयो — स्टार वा रिप्ले थिच्नुहोस्',
  noAudioStatus: 'तयार — अडियो भेटिएन',
  micUnavailableStatus: 'माइक उपलब्ध छैन — अनुमति जाँच्नुहोस्',
  demoReadyStatus: 'डेमो तयार — सुन्नुहोस् वा डाउनलोड गर्नुहोस्',
  stop: 'स्टप',
  star: 'स्टार',
  saved: 'सेभ भयो',
  replay: 'रिप्ले',
  record: 'रेकर्ड',
  stopRec: 'रोक्नुहोस्',
  hold: 'थिचिराख्नुहोस्',
  pauseRecLabel: 'रेकर्डिङ पज गर्नुहोस्',
  resumeRecLabel: 'रेकर्डिङ जारी राख्नुहोस्',
  retry: 'फेरि प्रयास',

  quickPresets: 'क्विक स्टुडियो प्रिसेट',
  viewAllPresets: 'सबै हेर्नुहोस्',
  recordButton: 'रेकर्ड बटन',
  holdToRecord: 'थिचिराख्नुहोस्, छोड्दा रोकिनेछ',
  tapToStart: 'सुरु र बन्द गर्न ट्याप गर्नुहोस्',
  uploadTitle: 'आफ्नो अडियो अपलोड गरी इको थप्नुहोस्',
  uploadDesc: 'MP3, WAV, M4A वा OGG फाइल थपेर इको र भ्वाइस इफेक्ट लगाउनुहोस्।',
  uploadBtn: 'अडियो अपलोड',
  voiceShaping: 'भ्वाइस सेपिङ (पातलो ↔ मोटो)',
  voiceThinThick: 'आवाज: पातलो ↔ मोटो',
  voiceSize: 'आवाज साइज: सानो ↔ ठूलो',
  soundEffects: 'साउन्ड इफेक्टहरू',
  echoEffect: 'इको इफेक्ट (Echo effect)',
  echoEffectDesc: 'प्लेब्याक र एक्सपोर्टमा सफा स्टुडियो इको',
  echoVolume: 'इको भोल्युम (Echo volume)',
  echoVolumeDesc: 'हरेक इकोको आवाज (डिफल्ट 30%)',
  echoDelay: 'इको डिले (Echo delay)',
  echoDelayDesc: 'इको आउनु अघिको समय (डिफल्ट 0.2s)',
  broadcastLeveler: 'रेडियो अटो-लेभलर',
  broadcastLevelerDesc: 'ठूलो र सानो आवाजलाई बराबर र सफा बनाउँछ',
  warmth: 'स्टुडियो वार्म्थ र क्ल्यारिटी',
  warmthDesc: 'सफा EQ, प्रेजेन्स र कम्प्रेसन',
  reverb: 'स्टुडियो रिभर्ब (Reverb)',
  reverbDesc: 'हल्का हल इको गहिराइ',
  noiseSuppression: 'नोइज सप्रेसन र सफ्ट गेट',
  noiseSuppressionDesc: 'वरिपरिको हल्ला र सानो आवाज घटाउँछ',
  lowCut: 'लो-कट फिल्टर (85 Hz)',
  lowCutDesc: 'पंखा र भारी गुन्जन कम गर्छ',
  ambientShift: 'स्क्रिन हल्का रङ परिवर्तन',
  ambientShiftDesc: 'ब्याकग्राउन्डको रङ बिस्तारै हल्का बदलिन्छ',
  liveMonitor: 'लाइभ माइक मनिटर',
  liveMonitorDesc: 'सुन्नको लागि हेडफोन प्रयोग गर्नुहोस्',
  defaultExportFormat: 'डिफल्ट डाउनलोड फर्म्याट',
  interfaceLanguage: 'भाषा (Language)',
  mp3Option: 'MP3 (128kbps — सोसल मिडिया रेडी)',
  wavOption: 'WAV (16-bit स्टुडियो PCM)',

  recordingsTitle: 'रेकर्डिङ र डाउनलोड',
  recordingsSubtitle: 'सेभ भएका अडियो · WAV वा MP3 मा डाउनलोड गर्नुहोस्',
  loadDemo: 'डेमो थप्नुहोस्',
  noRecordingsMsg: 'अहिले कुनै रेकर्डिङ सेभ छैन। स्टुडियोबाट रेकर्ड गर्नुहोस् वा डेमो लोड गर्नुहोस्।',
  loadDemoSample: 'डेमो अडियो लोड गर्नुहोस्',
  rename: 'नाम फेर्नुहोस्',
  renameTitle: 'रेकर्डिङको नाम फेर्नुहोस्',
  cancel: 'रद्द',
  save: 'सेभ',
  voicePresetLabel: 'इको / आवाज इफेक्ट',
  playOriginal: 'ओरिजिनल सुन्नुहोस्',
  playEcho: 'इको सुन्नुहोस्',
  previewDownloadShare: 'प्रिभ्यू, डाउनलोड र सोसल सेयर',
  done: 'भयो',
  demoTag: 'डेमो',
  savedTag: 'सेभ',

  guestPlanTitle: 'गेस्ट (लगइन बिना)',
  guestPlanDesc: 'Original र Basic Clean Echo प्रिसेट सहित WAV र MP3 डाउनलोड नि:शुल्क।',
  freePlanTitle: 'नि:शुल्क Gmail खाता',
  freePlanDesc: 'Advanced Studio Echo, Studio Vocal र Podcast Pro सहित ५ प्रिसेट नि:शुल्क।',
  proPlanTitle: 'Pro सदस्य (एडमिनबाट सक्रिय)',
  proPlanDesc: 'सबै स्टुडियो प्रिसेट र भ्वाइस कन्भर्टर + अडियो अपलोड सुविधा।',
  durationsLine: 'अवधि: १ महिना · २ महिना · ३ महिना · ६ महिना · १ वर्ष · लाइफटाइम',
  unlockedLabel: 'खुला',
  creatorSupport: 'निर्माता र सहायता',
  phoneLabel: 'फोन / WhatsApp:',
  whatsappBtn: 'WhatsApp',
  callBtn: 'कल',
  emailBtn: 'इमेल',
  copyPhone: 'फोन कपी',
  copyGmail: 'Gmail कपी',
  communityMetrics: 'समुदाय तथ्यांक',
  adminPanelLink: 'एडमिन प्यानल',
  savedOnDevice: 'यस डिभाइसमा सेभ रेकर्डिङहरू:',
  metricUsers: 'प्रयोगकर्ता',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'लाइफटाइम',
  metricFree: 'नि:शुल्क',
  metricOtp: 'OTP प्रयोग',

  exportModalTitle: 'डाउनलोड र सोसल सेयर स्टुडियो',
  originalClean: 'ओरिजिनल (सफा)',
  echoWithEffect: 'इको / इफेक्ट सहित',
  effectPresetLabel: 'इफेक्ट प्रिसेट',
  fileFormatLabel: 'फाइल फर्म्याट',
  previewBeforeDownload: 'डाउनलोड अघि सुन्नुहोस्',
  renderingAudio: 'अडियो तयार हुँदैछ...',
  echoTailAdded: 'इको पुच्छर सुरक्षित गरिएको छ ताकि आवाज नकाटियोस्।',
  downloadBtn: 'डाउनलोड गर्नुहोस्',
  directLink: 'सिधै सेभ',
  shareToSocial: 'सोसल मिडियामा सेयर गर्नुहोस्',
  copyCaption: 'क्याप्सन कपी',
  copied: 'कपी भयो',
  sharePhoneMenu: 'फोन सेयर मेनु खोल्नुहोस् (WhatsApp / Insta / Drive)',
  socialVideoTitle: 'Reels / WhatsApp स्टेटस भिडियो बनाउनुहोस्',
  socialVideoDesc: 'वेभफर्म सहितको भिडियो एक्सपोर्ट गर्नुहोस्।',
  createVideoBtn: 'भिडियो बनाउनुहोस्',

  studioPresetsTitle: 'स्टुडियो प्रिसेटहरू',
  presetPickerSubtitle: 'कपीराइट-फ्री स्टुडियो DSP · गेस्ट २ · फ्री ५ · Pro सबै',
  presetPickerFooter: 'फ्री Gmail बाट ५, Pro बाट सबै खुल्छन्।',
  viewPlans: 'प्लान हेर्नुहोस्',
  freeLoginLabel: 'फ्री लगइन',

  accountTitle: 'SRAIN ECHO खाता',
  guestStudioUser: 'गेस्ट स्टुडियो प्रयोगकर्ता',
  signInUnlockMsg: '५ प्रिसेट खोल्न साइन इन गर्नुहोस्',
  signOut: 'साइन आउट',
  tabLogin: 'लगइन',
  tabCreate: 'नयाँ खाता',
  tabOtp: 'OTP (2x)',
  autoConnect: 'अटो-कनेक्ट:',
  rememberedGmails: 'सेभ Gmail खाताहरू (१-ट्याप कनेक्ट)',
  connectBtn: 'कनेक्ट',
  goBtn: 'जानुहोस्',
  createAccountBtn: 'नि:शुल्क खाता बनाउनुहोस्',
  otpRemaining: 'बाँकी OTP रिसेट:',
  generateOtp: 'OTP कोड बनाउनुहोस्',
  verifyResetOtp: 'OTP जाँचेर पासवर्ड फेर्नुहोस्',
  placeholderGmailOrUser: 'Gmail वा युजरनेम',
  placeholderPassword: 'पासवर्ड',
  placeholderFullName: 'पूरा नाम',
  placeholderGmail: 'Gmail ठेगाना',
  placeholderMobile: 'मोबाइल नम्बर (वैकल्पिक)',
  placeholderUsername: 'युजरनेम',
  placeholderOtpUser: 'Gmail, युजरनेम वा मोबाइल',
  placeholderOtpCode: '६ अंकको OTP कोड',
  placeholderNewPass: 'नयाँ पासवर्ड (कम्तीमा ४ अक्षर)',

  toastSettingsReset: 'सेटिङहरू रिसेट भए',
  toastSavedRec: 'रेकर्डिङ सेभ भयो',
  toastRenamed: 'नाम परिवर्तन भयो',
  toastDeleted: 'रेकर्डिङ मेटाइयो',
  toastDownloaded: 'डाउनलोड भयो:',
  toastDemoLoaded: 'डेमो अडियो तयार भयो!',
  toastPhoneCopied: 'फोन नम्बर कपी भयो',
  toastEmailCopied: 'Gmail कपी भयो',
  toastCaptionCopied: 'क्याप्सन कपी भयो',
  toastShared: 'अडियो सेयर भयो',
  toastShareFallback: 'फाइल डाउनलोड र क्याप्सन कपी भयो — WhatsApp / Instagram मा राख्नुहोस्',
  toastVideoSaved: 'सोसल भिडियो तयार:',
  toastStopRecForWelcome: 'स्वागत स्क्रिन हेर्न पहिले रेकर्डिङ रोक्नुहोस्',
};

const UR: TranslationDict = {
  signIn: 'سائن ان',
  menuRecordings: 'ریکارڈنگز',
  menuPresets: 'ایکو پری سیٹس',
  menuSettings: 'سیٹنگز',
  menuPlans: 'سبسکرپشن پلانز',
  menuAbout: 'تعارف اور رابطہ',
  menuWelcome: 'خوش آمدید اسکرین',
  menuAdmin: 'ایڈمن کنٹرول پینل',
  reset: 'ری سیٹ',
  adminShort: 'ایڈمن',

  readyStatus: 'تیار — اسٹوڈیو آڈیو انجن',
  recordingStatus: 'ریکارڈنگ جاری ہے...',
  pausedStatus: 'روکا گیا (ہولڈ) — جاری رکھنے کے لیے دبائیں',
  stoppedStatus: 'رک گیا',
  savedStatus: 'ریکارڈ ہو گیا — اسٹار یا ری پلے دبائیں',
  noAudioStatus: 'تیار — کوئی آڈیو نہیں ملا',
  micUnavailableStatus: 'مائیک دستیاب نہیں — اجازت چیک کریں',
  demoReadyStatus: 'ڈیمو تیار — سنیں یا ڈاؤن لوڈ کریں',
  stop: 'اسٹاپ',
  star: 'اسٹار',
  saved: 'محفوظ',
  replay: 'ری پلے',
  record: 'ریکارڈ',
  stopRec: 'روکیں',
  hold: 'دبائے رکھیں',
  pauseRecLabel: 'ریکارڈنگ روکیں (ہولڈ)',
  resumeRecLabel: 'ریکارڈنگ جاری رکھیں',
  retry: 'دوبارہ کوشش',

  quickPresets: 'فوری اسٹوڈیو پری سیٹس',
  viewAllPresets: 'سب دیکھیں',
  recordButton: 'ریکارڈ بٹن',
  holdToRecord: 'دبائے رکھیں، چھوڑنے پر رکے گا',
  tapToStart: 'شروع اور بند کرنے کے لیے ٹیپ کریں',
  uploadTitle: 'اپنا آڈیو اپ لوڈ کر کے ایکو لگائیں',
  uploadDesc: 'MP3, WAV, M4A یا OGG فائل شامل کریں اور ایکو ایفیکٹ لگائیں۔',
  uploadBtn: 'آڈیو اپ لوڈ کریں',
  voiceShaping: 'وائس شیپنگ (پتلی ↔ موٹی)',
  voiceThinThick: 'آواز: پتلی ↔ موٹی',
  voiceSize: 'آواز کا سائز: چھوٹی ↔ بڑی',
  soundEffects: 'ساؤنڈ ایفیکٹس',
  echoEffect: 'ایکو ایفیکٹ (Echo effect)',
  echoEffectDesc: 'پلے بیک اور ایکسپورٹ میں صاف اسٹوڈیو ایکو',
  echoVolume: 'ایکو والیوم (Echo volume)',
  echoVolumeDesc: 'ہر ایکو کی آواز (ڈیفالٹ 30%)',
  echoDelay: 'ایکو ڈیلے (Echo delay)',
  echoDelayDesc: 'ایکو آنے سے پہلے کا وقفہ (ڈیفالٹ 0.2s)',
  broadcastLeveler: 'ریڈیو آٹو لیولر',
  broadcastLevelerDesc: 'تیز اور دھیمی آواز کو برابر اور ہموار بناتا ہے',
  warmth: 'اسٹوڈیو وارمتھ اور کلیئرٹی',
  warmthDesc: 'صاف EQ اور ہموار کمپریسر',
  reverb: 'اسٹوڈیو ریورب (Reverb)',
  reverbDesc: 'ہلکی ہال گونج کی گہرائی',
  noiseSuppression: 'شور میں کمی (Noise gate)',
  noiseSuppressionDesc: 'پس منظر کا شور کم کرتا ہے',
  lowCut: 'لو کٹ فلٹر (85 Hz)',
  lowCutDesc: 'پنکھے اور بھاری گونج کو کم کرتا ہے',
  ambientShift: 'ہلکا اسکرین رنگ بدلاؤ',
  ambientShiftDesc: 'بیک گراؤنڈ کا رنگ آہستہ آہستہ ہلکا بدلے گا',
  liveMonitor: 'لائیو مائیک مانیٹر',
  liveMonitorDesc: 'سننے کے لیے ہیڈفون لگائیں',
  defaultExportFormat: 'ڈیفالٹ ڈاؤن لوڈ فارمیٹ',
  interfaceLanguage: 'زبان (Language)',
  mp3Option: 'MP3 (128kbps — سوشل میڈیا کے لیے)',
  wavOption: 'WAV (16-bit اسٹوڈیو PCM)',

  recordingsTitle: 'ریکارڈنگز اور ڈاؤن لوڈ',
  recordingsSubtitle: 'محفوظ فائلیں · اصلی WAV یا MP3 میں ڈاؤن لوڈ کریں',
  loadDemo: 'ڈیمو شامل کریں',
  noRecordingsMsg: 'ابھی کوئی ریکارڈنگ محفوظ نہیں ہے۔ اسٹوڈیو میں ریکارڈ کریں یا ڈیمو لوڈ کریں۔',
  loadDemoSample: 'ڈیمو آڈیو لوڈ کریں',
  rename: 'نام بدلیں',
  renameTitle: 'ریکارڈنگ کا نام بدلیں',
  cancel: 'منسوخ',
  save: 'محفوظ',
  voicePresetLabel: 'ایکو / آواز پری سیٹ',
  playOriginal: 'اصل سنیں',
  playEcho: 'ایکو سنیں',
  previewDownloadShare: 'پری ویو، ڈاؤن لوڈ اور شیئر',
  done: 'ہو گیا',
  demoTag: 'ڈیمو',
  savedTag: 'محفوظ',

  guestPlanTitle: 'گیسٹ (بغیر لاگ ان)',
  guestPlanDesc: 'Original اور Basic Clean Echo کے ساتھ مفت WAV اور MP3 ڈاؤن لوڈ۔',
  freePlanTitle: 'مفت Gmail اکاؤنٹ',
  freePlanDesc: 'Advanced Studio Echo، Studio Vocal اور Podcast Pro سمیت 5 پری سیٹس مفت۔',
  proPlanTitle: 'Pro سبسکرائبر (ایڈمن سے فعال)',
  proPlanDesc: 'تمام اسٹوڈیو پری سیٹس، وائس کنورٹر اور آڈیو اپ لوڈ سہولت۔',
  durationsLine: 'مدت: 1 ماہ · 2 ماہ · 3 ماہ · 6 ماہ · 1 سال · لائف ٹائم',
  unlockedLabel: 'کھلا ہوا',
  creatorSupport: 'ڈویلپر اور رابطہ',
  phoneLabel: 'فون / WhatsApp:',
  whatsappBtn: 'WhatsApp',
  callBtn: 'کال',
  emailBtn: 'ای میل',
  copyPhone: 'فون کاپی',
  copyGmail: 'Gmail کاپی',
  communityMetrics: 'کمیونٹی اعداد و شمار',
  adminPanelLink: 'ایڈمن پینل',
  savedOnDevice: 'اس ڈیوائس پر محفوظ ریکارڈنگز:',
  metricUsers: 'صارفین',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'لائف ٹائم',
  metricFree: 'مفت',
  metricOtp: 'OTP استعمال',

  exportModalTitle: 'ڈاؤن لوڈ اور سوشل شیئر اسٹوڈیو',
  originalClean: 'اصل (صاف)',
  echoWithEffect: 'ایکو / ایفیکٹ کے ساتھ',
  effectPresetLabel: 'ایفیکٹ پری سیٹ',
  fileFormatLabel: 'فائل فارمیٹ',
  previewBeforeDownload: 'ڈاؤن لوڈ سے پہلے سنیں',
  renderingAudio: 'آڈیو تیار ہو رہا ہے...',
  echoTailAdded: 'ایکو کی گونج مکمل محفوظ کی گئی ہے تاکہ آواز نہ کٹے۔',
  downloadBtn: 'ڈاؤن لوڈ کریں',
  directLink: 'براہِ راست لنک',
  shareToSocial: 'سوشل میڈیا پر شیئر کریں',
  copyCaption: 'کیپشن کاپی',
  copied: 'کاپی ہو گیا',
  sharePhoneMenu: 'فون شیئر مینو کھولیں (WhatsApp / Insta)',
  socialVideoTitle: 'Reels / اسٹیٹس ویڈیو بنائیں',
  socialVideoDesc: 'ویو فارم اینیمیشن کے ساتھ ویڈیو ایکسپورٹ کریں۔',
  createVideoBtn: 'ویڈیو بنائیں',

  studioPresetsTitle: 'اسٹوڈیو پری سیٹس',
  presetPickerSubtitle: 'کاپی رائٹ فری اسٹوڈیو DSP · گیسٹ 2 · فری 5 · Pro سب',
  presetPickerFooter: 'مفت Gmail سے 5، Pro سے تمام پری سیٹس کھلتے ہیں۔',
  viewPlans: 'پلانز دیکھیں',
  freeLoginLabel: 'مفت لاگ ان',

  accountTitle: 'SRAIN ECHO اکاؤنٹ',
  guestStudioUser: 'گیسٹ اسٹوڈیو صارف',
  signInUnlockMsg: '5 پری سیٹس کھولنے کے لیے سائن ان کریں',
  signOut: 'سائن آؤٹ',
  tabLogin: 'لاگ ان',
  tabCreate: 'نیا اکاؤنٹ',
  tabOtp: 'OTP (2x)',
  autoConnect: 'آٹو کنیکٹ:',
  rememberedGmails: 'محفوظ Gmail اکاؤنٹس (1-ٹیپ کنیکٹ)',
  connectBtn: 'کنیکٹ',
  goBtn: 'جائیں',
  createAccountBtn: 'مفت اکاؤنٹ بنائیں',
  otpRemaining: 'باقی OTP ری سیٹ:',
  generateOtp: 'OTP کوڈ بنائیں',
  verifyResetOtp: 'OTP تصدیق اور پاسورڈ تبدیلی',
  placeholderGmailOrUser: 'Gmail یا یوزرنیم',
  placeholderPassword: 'پاسورڈ',
  placeholderFullName: 'پورا نام',
  placeholderGmail: 'Gmail ایڈریس',
  placeholderMobile: 'موبائل نمبر (اختیاری)',
  placeholderUsername: 'یوزرنیم',
  placeholderOtpUser: 'Gmail، یوزرنیم یا موبائل',
  placeholderOtpCode: '6 ہندسوں کا OTP کوڈ',
  placeholderNewPass: 'نیا پاسورڈ (کم از کم 4 حروف)',

  toastSettingsReset: 'سیٹنگز ری سیٹ ہو گئیں',
  toastSavedRec: 'ریکارڈنگ محفوظ ہو گئی',
  toastRenamed: 'نام تبدیل ہو گیا',
  toastDeleted: 'ریکارڈنگ حذف ہو گئی',
  toastDownloaded: 'ڈاؤن لوڈ ہو گیا:',
  toastDemoLoaded: 'ڈیمو آڈیو تیار ہے!',
  toastPhoneCopied: 'فون نمبر کاپی ہو گیا',
  toastEmailCopied: 'Gmail کاپی ہو گیا',
  toastCaptionCopied: 'کیپشن کاپی ہو گیا',
  toastShared: 'آڈیو شیئر ہو گیا',
  toastShareFallback: 'فائل ڈاؤن لوڈ اور کیپشن کاپی ہو گیا — سوشل میڈیا پر اپ لوڈ کریں',
  toastVideoSaved: 'سوشل ویڈیو تیار:',
  toastStopRecForWelcome: 'خوش آمدید اسکرین دیکھنے کے لیے پہلے ریکارڈنگ روکیں',
};

const AR: TranslationDict = {
  signIn: 'تسجيل الدخول',
  menuRecordings: 'التسجيلات',
  menuPresets: 'مؤثرات الصدى',
  menuSettings: 'الإعدادات',
  menuPlans: 'خطط الاشتراك',
  menuAbout: 'حول والتواصل',
  menuWelcome: 'شاشة الترحيب',
  menuAdmin: 'لوحة تحكم المسؤول',
  reset: 'إعادة ضبط',
  adminShort: 'المسؤول',

  readyStatus: 'جاهز — محرك صوت الاستوديو',
  recordingStatus: 'جارٍ التسجيل...',
  pausedStatus: 'متوقف مؤقتاً — اضغط للمتابعة',
  stoppedStatus: 'تم الإيقاف',
  savedStatus: 'تم التسجيل — اضغط النجمة أو إعادة التشغيل',
  noAudioStatus: 'جاهز — لم يتم التقاط صوت',
  micUnavailableStatus: 'الميكروفون غير متاح — تحقق من الإذن',
  demoReadyStatus: 'العينة جاهزة — استمع أو حمّل',
  stop: 'إيقاف',
  star: 'نجمة',
  saved: 'تم الحفظ',
  replay: 'إعادة',
  record: 'تسجيل',
  stopRec: 'إيقاف التسجيل',
  hold: 'اضغط مطولاً',
  pauseRecLabel: 'إيقاف التسجيل مؤقتاً',
  resumeRecLabel: 'متابعة التسجيل',
  retry: 'إعادة المحاولة',

  quickPresets: 'إعدادات الاستوديو السريعة',
  viewAllPresets: 'عرض الكل',
  recordButton: 'زر التسجيل',
  holdToRecord: 'اضغط مطولاً للتسجيل واترك للإيقاف',
  tapToStart: 'اضغط للبدء أو الإيقاف',
  uploadTitle: 'رفع ملف صوتي لإضافة الصدى',
  uploadDesc: 'استورد MP3 أو WAV أو M4A أو OGG لتطبيق الصدى وتأثيرات الصوت.',
  uploadBtn: 'رفع صوت',
  voiceShaping: 'تشكيل الصوت',
  voiceThinThick: 'الصوت: رفيع ↔ غليظ',
  voiceSize: 'حجم الصوت: صغير ↔ كبير',
  soundEffects: 'المؤثرات الصوتية',
  echoEffect: 'تأثير الصدى',
  echoEffectDesc: 'صدى استوديو نقي أثناء التشغيل والتصدير',
  echoVolume: 'مستوى الصدى',
  echoVolumeDesc: 'شدة كل صدى (الافتراضي 30%)',
  echoDelay: 'تأخير الصدى',
  echoDelayDesc: 'الزمن قبل بدء الصدى (الافتراضي 0.2s)',
  broadcastLeveler: 'موازن البث التلقائي',
  broadcastLevelerDesc: 'يوازن الأصوات العالية والمنخفضة كاستوديو الإذاعة',
  warmth: 'دفء ووضوح الاستوديو',
  warmthDesc: 'تنقية الصوت وضغط ناعم',
  reverb: 'صدى القاعة (Reverb)',
  reverbDesc: 'عمق مكاني ناعم لإعدادات الصدى',
  noiseSuppression: 'عزل الضوضاء والبوابة الناعمة',
  noiseSuppressionDesc: 'يقلل التشويش وضوضاء الخلفية بين الكلمات',
  lowCut: 'مرشح الطنين المنخفض (85 Hz)',
  lowCutDesc: 'يزيل صوت المروحة والطنين العميق',
  ambientShift: 'تغيير ألوان الخلفية اللطيف',
  ambientShiftDesc: 'يتبدل لون خلفية الاستوديو بهدوء تلقائياً',
  liveMonitor: 'مراقبة الميكروفون المباشرة',
  liveMonitorDesc: 'استخدم سماعات الرأس أثناء التسجيل',
  defaultExportFormat: 'صيغة التنزيل الافتراضية',
  interfaceLanguage: 'اللغة',
  mp3Option: 'MP3 (128kbps — جاهز للمشاركة)',
  wavOption: 'WAV (16-bit PCM استوديو)',

  recordingsTitle: 'التسجيلات والتنزيلات',
  recordingsSubtitle: 'الصوتيات المحفوظة · حمّل WAV أو MP3',
  loadDemo: 'تحميل عينة',
  noRecordingsMsg: 'لا توجد تسجيلات محفوظة بعد. سجّل من الاستوديو أو حمّل عينة تجريبية.',
  loadDemoSample: 'تحميل صوت تجريبي',
  rename: 'إعادة تسمية',
  renameTitle: 'تغيير اسم التسجيل',
  cancel: 'إلغاء',
  save: 'حفظ',
  voicePresetLabel: 'تأثير الصدى / الصوت',
  playOriginal: 'تشغيل الأصلي',
  playEcho: 'تشغيل بالصدى',
  previewDownloadShare: 'معاينة وتنزيل ومشاركة',
  done: 'تم',
  demoTag: 'تجريبي',
  savedTag: 'محفوظ',

  guestPlanTitle: 'زائر (بدون تسجيل)',
  guestPlanDesc: 'الأصلي وصدى الاستوديو الأساسي مع تنزيل WAV و MP3 مجاناً.',
  freePlanTitle: 'حساب Gmail مجاني',
  freePlanDesc: '5 إعدادات مجانية تشمل الصدى المتقدم وبودكاست برو.',
  proPlanTitle: 'مشترك Pro (مفعّل من المسؤول)',
  proPlanDesc: 'جميع إعدادات الاستوديو الـ 22 ومحوّلات الصوت ورفع الملفات.',
  durationsLine: 'المدد: شهر · شهران · 3 أشهر · 6 أشهر · سنة · مدى الحياة',
  unlockedLabel: 'مفتوح',
  creatorSupport: 'المطور والدعم الفني',
  phoneLabel: 'الهاتف / واتساب:',
  whatsappBtn: 'واتساب',
  callBtn: 'اتصال',
  emailBtn: 'بريد',
  copyPhone: 'نسخ الرقم',
  copyGmail: 'نسخ Gmail',
  communityMetrics: 'إحصائيات المجتمع',
  adminPanelLink: 'لوحة المسؤول',
  savedOnDevice: 'التسجيلات المحفوظة على هذا الجهاز:',
  metricUsers: 'المستخدمون',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'مدى الحياة',
  metricFree: 'مجاني',
  metricOtp: 'استخدام OTP',

  exportModalTitle: 'استوديو التنزيل والمشاركة',
  originalClean: 'أصلي (نقي)',
  echoWithEffect: 'مع الصدى / التأثير',
  effectPresetLabel: 'إعداد التأثير',
  fileFormatLabel: 'صيغة الملف',
  previewBeforeDownload: 'استمع قبل التنزيل',
  renderingAudio: 'جارٍ تجهيز الصوت...',
  echoTailAdded: 'تم حفظ نهاية الصدى بالكامل حتى لا ينقطع الصوت.',
  downloadBtn: 'تنزيل',
  directLink: 'حفظ مباشر',
  shareToSocial: 'مشاركة على التواصل الاجتماعي',
  copyCaption: 'نسخ الوصف',
  copied: 'تم النسخ',
  sharePhoneMenu: 'فتح قائمة المشاركة (WhatsApp / Insta)',
  socialVideoTitle: 'إنشاء فيديو ستوري / ريلز',
  socialVideoDesc: 'صدّر فيديو مع حركة الموجات الصوتية.',
  createVideoBtn: 'إنشاء فيديو',

  studioPresetsTitle: 'إعدادات الاستوديو',
  presetPickerSubtitle: 'معالجة نقية خالية من الحقوق · زائر 2 · مجاني 5 · Pro الكل',
  presetPickerFooter: 'حساب Gmail المجاني يفتح 5، وPro يفتح جميع الإعدادات.',
  viewPlans: 'عرض الخطط',
  freeLoginLabel: 'دخول مجاني',

  accountTitle: 'حساب SRAIN ECHO',
  guestStudioUser: 'مستخدم زائر',
  signInUnlockMsg: 'سجّل الدخول لفتح 5 إعدادات مجانية',
  signOut: 'تسجيل الخروج',
  tabLogin: 'دخول',
  tabCreate: 'حساب جديد',
  tabOtp: 'OTP (2x)',
  autoConnect: 'اتصال تلقائي:',
  rememberedGmails: 'حسابات Gmail المحفوظة',
  connectBtn: 'اتصال',
  goBtn: 'دخول',
  createAccountBtn: 'إنشاء حساب مجاني',
  otpRemaining: 'مرات إعادة التعيين المتبقية:',
  generateOtp: 'إنشاء رمز OTP',
  verifyResetOtp: 'تحقق من OTP وغير كلمة المرور',
  placeholderGmailOrUser: 'Gmail أو اسم المستخدم',
  placeholderPassword: 'كلمة المرور',
  placeholderFullName: 'الاسم الكامل',
  placeholderGmail: 'عنوان Gmail',
  placeholderMobile: 'رقم الجوال (اختياري)',
  placeholderUsername: 'اسم المستخدم',
  placeholderOtpUser: 'Gmail أو اسم المستخدم أو الجوال',
  placeholderOtpCode: 'رمز OTP من 6 أرقام',
  placeholderNewPass: 'كلمة مرور جديدة (4 أحرف على الأقل)',

  toastSettingsReset: 'تمت إعادة ضبط الإعدادات',
  toastSavedRec: 'تم حفظ التسجيل',
  toastRenamed: 'تم تغيير الاسم',
  toastDeleted: 'تم حذف التسجيل',
  toastDownloaded: 'تم التنزيل:',
  toastDemoLoaded: 'الصوت التجريبي جاهز!',
  toastPhoneCopied: 'تم نسخ رقم الهاتف',
  toastEmailCopied: 'تم نسخ Gmail',
  toastCaptionCopied: 'تم نسخ الوصف',
  toastShared: 'تمت مشاركة الصوت',
  toastShareFallback: 'تم تنزيل الملف ونسخ الوصف — ارفعه على التواصل الاجتماعي',
  toastVideoSaved: 'الفيديو الاجتماعي جاهز:',
  toastStopRecForWelcome: 'أوقف التسجيل أولاً لفتح شاشة الترحيب',
};

const ROMAN: TranslationDict = {
  signIn: 'Login',
  menuRecordings: 'Recordings',
  menuPresets: 'Echo Presets',
  menuSettings: 'Settings',
  menuPlans: 'Subscription Plans',
  menuAbout: 'About & Contact',
  menuWelcome: 'Welcome Screen',
  menuAdmin: 'Admin Control Panel',
  reset: 'Reset',
  adminShort: 'Admin',

  readyStatus: 'Tayyar — Studio Audio Engine',
  recordingStatus: 'Recording chal rahi hai...',
  pausedStatus: 'Hold par hai — Continue karne ke liye dabayein',
  stoppedStatus: 'Rok diya gaya',
  savedStatus: 'Record ho gaya — Star ya Replay dabayein',
  noAudioStatus: 'Tayyar — Koi audio nahi mila',
  micUnavailableStatus: 'Mic uplabdh nahi — Permission check karein',
  demoReadyStatus: 'Demo tayyar — Suniye ya Download karein',
  stop: 'STOP',
  star: 'STAR',
  saved: 'SAVE HUA',
  replay: 'REPLAY',
  record: 'RECORD',
  stopRec: 'ROKEIN',
  hold: 'DABAYEIN',
  pauseRecLabel: 'Recording hold karein',
  resumeRecLabel: 'Recording continue karein',
  retry: 'Dobara koshish',

  quickPresets: 'QUICK STUDIO PRESETS',
  viewAllPresets: 'Sab dekhein',
  recordButton: 'Record button',
  holdToRecord: 'Daba kar rakhein, chhodne par rukega',
  tapToStart: 'Shuru aur band karne ke liye tap karein',
  uploadTitle: 'Apna Audio Upload kar ke Echo lagayein',
  uploadDesc: 'MP3, WAV, M4A ya OGG file jod kar Echo ya Voice effect lagayein.',
  uploadBtn: 'Audio Upload karein',
  voiceShaping: 'VOICE SHAPING (Patli ↔ Moti)',
  voiceThinThick: 'Awaaz: Patli ↔ Moti',
  voiceSize: 'Awaaz Size: Chhoti ↔ Badi/Bhari',
  soundEffects: 'SOUND EFFECTS',
  echoEffect: 'Echo effect',
  echoEffectDesc: 'Playback aur export mein saaf studio echo',
  echoVolume: 'Echo volume',
  echoVolumeDesc: 'Har echo ki awaaz (default 30%)',
  echoDelay: 'Echo delay',
  echoDelayDesc: 'Echo aane se pehle ka waqt (default 0.2s)',
  broadcastLeveler: 'Radio smooth auto-leveler',
  broadcastLevelerDesc: 'Tez aur dheemi awaaz ko barabar aur smooth banata hai',
  warmth: 'Studio warmth aur clarity',
  warmthDesc: 'Saaf EQ, presence aur smooth compressor',
  reverb: 'Studio reverb',
  reverbDesc: 'Halki hall ambience gehrai',
  noiseSuppression: 'Noise suppression & soft gate',
  noiseSuppressionDesc: 'Background shor aur his ko kam karein',
  lowCut: 'Low-cut filter (85 Hz)',
  lowCutDesc: 'Pankhe aur bhari goonj ko kam karein',
  ambientShift: 'Screen halka color shift',
  ambientShiftDesc: 'Background ka rang dheere-dheere halka badlega',
  liveMonitor: 'Live Mic Monitor',
  liveMonitorDesc: 'Sunne ke liye headphones lagayein',
  defaultExportFormat: 'Default Download Format',
  interfaceLanguage: 'Bhasha (Language)',
  mp3Option: 'MP3 (128kbps — Social Media Ready)',
  wavOption: 'WAV (16-bit Lossless Studio PCM)',

  recordingsTitle: 'Recordings aur Downloads',
  recordingsSubtitle: 'saved files · asli WAV ya MP3 mein download karein',
  loadDemo: 'Demo jodein',
  noRecordingsMsg: 'Abhi koi recording save nahi hai. Studio mein record karein ya demo load karein.',
  loadDemoSample: 'Demo Audio load karein',
  rename: 'Rename',
  renameTitle: 'Recording ka naam badlein',
  cancel: 'Cancel',
  save: 'Save',
  voicePresetLabel: 'Echo / Awaaz Preset chunein',
  playOriginal: 'Original sunein',
  playEcho: 'Echo sunein',
  previewDownloadShare: 'Preview, Download aur Social Share',
  done: 'Ho gaya',
  demoTag: 'Demo',
  savedTag: 'Saved',

  guestPlanTitle: 'Guest (Bina Login)',
  guestPlanDesc: 'Original aur Basic Clean Echo ke sath asli WAV aur MP3 download muft.',
  freePlanTitle: 'Free Gmail Account',
  freePlanDesc: 'Advanced Studio Echo, Studio Vocal aur Podcast Pro — kul 5 preset muft.',
  proPlanTitle: 'Pro Subscriber (Admin Activated)',
  proPlanDesc: 'Sabhi studio presets, Voice Converters aur Audio Upload suvidha.',
  durationsLine: 'Duration: 1 Mahina · 2 Mahine · 3 Mahine · 6 Mahine · 1 Saal · Lifetime',
  unlockedLabel: 'Unlocked',
  creatorSupport: 'CREATOR & SUPPORT',
  phoneLabel: 'Phone / WhatsApp:',
  whatsappBtn: 'WhatsApp',
  callBtn: 'Call',
  emailBtn: 'Email',
  copyPhone: 'Phone Copy',
  copyGmail: 'Gmail Copy',
  communityMetrics: 'COMMUNITY AANKDE (LOCAL)',
  adminPanelLink: 'Admin Panel',
  savedOnDevice: 'Is device par save recordings:',
  metricUsers: 'Users',
  metricGmail: 'Gmail',
  metricPro: 'Pro',
  metricLifetime: 'Lifetime',
  metricFree: 'Free',
  metricOtp: 'OTP Used',

  exportModalTitle: 'Download & Social Share Studio',
  originalClean: 'Original (Clean)',
  echoWithEffect: 'Echo / Effect ke sath',
  effectPresetLabel: 'Effect Preset',
  fileFormatLabel: 'File Format',
  previewBeforeDownload: 'Download se pehle sunein',
  renderingAudio: 'Audio tayyar ho raha hai...',
  echoTailAdded: 'Echo tail apne aap joda gaya hai taki awaaz na kate.',
  downloadBtn: 'Download karein',
  directLink: 'Seedha link',
  shareToSocial: 'Social Media par Share karein',
  copyCaption: 'Caption Copy',
  copied: 'Copy hua',
  sharePhoneMenu: 'Phone Share menu kholein (WhatsApp / Insta)',
  socialVideoTitle: 'Status / Reels ke liye Video banayein',
  socialVideoDesc: 'Waveform animation ke sath video export karein.',
  createVideoBtn: 'Video banayein',

  studioPresetsTitle: 'Studio Presets',
  presetPickerSubtitle: '100% copyright-free DSP · Guest 2 · Free 5 · Pro sabhi',
  presetPickerFooter: 'Free Gmail se 5, Pro se sabhi preset unlock hote hain.',
  viewPlans: 'Plans dekhein',
  freeLoginLabel: 'Free Login',

  accountTitle: 'SRAIN ECHO Account',
  guestStudioUser: 'Guest Studio User',
  signInUnlockMsg: '5 presets unlock karne ke liye sign in karein',
  signOut: 'Sign Out',
  tabLogin: 'Login',
  tabCreate: 'Naya Khata',
  tabOtp: 'OTP (2x)',
  autoConnect: 'Auto-Connect:',
  rememberedGmails: 'Saved Gmail Accounts (1-Tap Connect)',
  connectBtn: 'Connect',
  goBtn: 'Jayein',
  createAccountBtn: 'Free Account banayein',
  otpRemaining: 'Bache hue OTP resets:',
  generateOtp: 'OTP Code banayein',
  verifyResetOtp: 'OTP verify karein aur Password badlein',
  placeholderGmailOrUser: 'Gmail ya Username',
  placeholderPassword: 'Password',
  placeholderFullName: 'Poora naam',
  placeholderGmail: 'Gmail address',
  placeholderMobile: 'Mobile number (optional)',
  placeholderUsername: 'Username',
  placeholderOtpUser: 'Gmail, username ya mobile',
  placeholderOtpCode: '6-digit OTP code',
  placeholderNewPass: 'Naya password (min 4 letters)',

  toastSettingsReset: 'Settings reset ho gayin',
  toastSavedRec: 'Recording save ho gayi',
  toastRenamed: 'Naam badal diya gaya',
  toastDeleted: 'Recording delete ho gayi',
  toastDownloaded: 'Download ho gaya:',
  toastDemoLoaded: 'Demo audio tayyar hai!',
  toastPhoneCopied: 'Phone number copy hua',
  toastEmailCopied: 'Gmail copy hua',
  toastCaptionCopied: 'Caption copy hua',
  toastShared: 'Audio share ho gaya',
  toastShareFallback: 'File download aur caption copy hua — WhatsApp / Insta par upload karein',
  toastVideoSaved: 'Social video tayyar:',
  toastStopRecForWelcome: 'Welcome Screen kholne ke liye pehle recording rokein',
};

const DICTIONARIES: Record<AppLanguage, TranslationDict> = {
  en: EN,
  ar: AR,
  ne: NE,
  ur: UR,
  hi: HI,
  roman: ROMAN,
};

export function getTranslations(language: AppLanguage): TranslationDict {
  return DICTIONARIES[language] || EN;
}

export function getLanguageDir(language: AppLanguage): 'ltr' | 'rtl' {
  return language === 'ur' || language === 'ar' ? 'rtl' : 'ltr';
}

export function normalizeLanguage(raw: unknown): AppLanguage {
  if (raw === 'en' || raw === 'ar' || raw === 'ne' || raw === 'ur' || raw === 'hi' || raw === 'roman') {
    return raw;
  }
  return 'en';
}
