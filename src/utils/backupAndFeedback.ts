import JSZip from 'jszip';
import type {
  AppLanguage,
  AppSettings,
  BackupSnapshotMeta,
  BrandingConfig,
  FeedbackCategory,
  FeedbackMessage,
  GrantRecord,
  RecordingItem,
  UserRecord,
} from '../types';
import { APP_VERSION } from './pwaHelpers';
import { loadJson, saveJson } from './storage';

export const FEEDBACK_STORAGE_KEY = 'srain_echo_feedback_chat_v1';
export const BACKUP_SNAPSHOTS_KEY = 'srain_echo_backup_snapshots_v1';
export const MAX_BACKUP_SNAPSHOTS = 8;

export interface FullBackupData {
  app: string;
  version: string;
  exportedAt: string;
  settings: AppSettings;
  branding: BrandingConfig;
  users: UserRecord[];
  grants: Record<string, GrantRecord>;
  feedback: FeedbackMessage[];
  recordingsMeta: Array<{
    id: string;
    name: string;
    duration: number;
    createdAt: number;
    mimeType: string;
    sizeBytes: number;
    presetId?: string;
    isDemo?: boolean;
  }>;
}

export function getAutoFeedbackReply(
  language: AppLanguage,
  category: FeedbackCategory,
  rating: number,
): string {
  const starNote = rating >= 4 ? `${rating}/5` : '';
  switch (language) {
    case 'hi':
      return category === 'review' && starNote
        ? `बहुत-बहुत शुक्रिया! आपका ${starNote} स्टार रिव्यू और संदेश आधिकारिक तौर पर एडमिन और डेवलपर को भेज दिया गया है। इंशाअल्लाह इसे और बेहतर व अपडेट किया जाएगा।`
        : 'शुक्रिया! आपका संदेश आधिकारिक तौर पर एडमिन और डेवलपर को भेज दिया गया है। इंशाअल्लाह इसे जल्द जाँचकर अपडेट किया जाएगा।';
    case 'ur':
      return category === 'review' && starNote
        ? `بہت شکریہ! آپ کا ${starNote} اسٹار ریویو اور پیغام آفیشل طور پر ایڈمن اور ڈویلپر کو بھیج دیا گیا ہے۔ ان شاء اللہ اس ایپ کو مزید بہتر اور اپ ڈیٹ کیا جائے گا۔`
        : 'شکریہ! آپ کا پیغام آفیشل طور پر ایڈمن اور ڈویلپر کو بھیج دیا گیا ہے۔ ان شاء اللہ اسے جلد چیک کر کے اپ ڈیٹ کیا جائے گا۔';
    case 'ar':
      return category === 'review' && starNote
        ? `شكراً جزيلاً! تم إرسال تقييمك (${starNote} نجوم) ورسالتك رسمياً إلى المسؤول والمطوّر. إن شاء الله سيتم تحسين التطبيق وتحديثه باستمرار.`
        : 'شكراً لك! تم إرسال رسالتك رسمياً إلى المسؤول والمطوّر، وإن شاء الله ستتم مراجعتها وتحديث التطبيق قريباً.';
    case 'ne':
      return category === 'review' && starNote
        ? `धेरै धन्यवाद! तपाईँको ${starNote} स्टार रिभ्यू आधिकारिक रूपमा एडमिन र डेभलपरलाई पठाइएको छ। छिट्टै एपलाई अझ राम्रो र अपडेट गरिनेछ।`
        : 'धन्यवाद! तपाईँको सन्देश आधिकारिक रूपमा एडमिन र डेभलपरलाई पठाइएको छ। छिट्टै समीक्षा गरी अपडेट गरिनेछ।';
    case 'roman':
      return category === 'review' && starNote
        ? `Bahut shukriya! Aapka ${starNote} star review aur message official taur par Admin aur Developer ko bhej diya gaya hai. InshaAllah app ko aur behtar aur update kiya jayega.`
        : 'Shukriya! Aapka message official taur par Admin aur Developer ko bhej diya gaya hai. InshaAllah jald hi is par kaam karke app ko update kiya jayega.';
    case 'en':
    default:
      return category === 'review' && starNote
        ? `Thank you for your ${starNote} star review! Your message has been officially forwarded to the Admin and Developer, and will be reviewed for upcoming updates.`
        : 'Thank you! Your message has been officially forwarded to the Admin and Developer. It will be reviewed carefully for the next studio update.';
  }
}

export function buildFeedbackEntry(params: {
  senderName: string;
  senderEmail?: string;
  category: FeedbackCategory;
  rating: number;
  text: string;
  language: AppLanguage;
  now?: number;
}): FeedbackMessage {
  const cleanText = params.text.trim();
  const safeRating = Math.max(1, Math.min(5, Math.round(params.rating || 5)));
  const ts = params.now ?? Date.now();
  return {
    id: `fb_${ts}_${Math.random().toString(36).slice(2, 6)}`,
    senderName: params.senderName.trim() || 'Studio User',
    senderEmail: params.senderEmail?.trim() || undefined,
    category: params.category,
    rating: safeRating,
    text: cleanText,
    language: params.language,
    autoReply: getAutoFeedbackReply(params.language, params.category, safeRating),
    resolved: false,
    createdAt: ts,
  };
}

export function loadFeedbackMessages(): FeedbackMessage[] {
  return loadJson<FeedbackMessage[]>(FEEDBACK_STORAGE_KEY, []);
}

export function saveFeedbackMessages(items: FeedbackMessage[]): void {
  saveJson(FEEDBACK_STORAGE_KEY, items.slice(0, 120));
}

export function buildBackupPayload(params: {
  settings: AppSettings;
  branding: BrandingConfig;
  users: UserRecord[];
  grants: Record<string, GrantRecord>;
  feedback: FeedbackMessage[];
  recordings: RecordingItem[];
  now?: number;
}): FullBackupData {
  return {
    app: 'SRAIN ECHO Studio',
    version: APP_VERSION,
    exportedAt: new Date(params.now ?? Date.now()).toISOString(),
    settings: params.settings,
    branding: params.branding,
    users: params.users,
    grants: params.grants,
    feedback: params.feedback,
    recordingsMeta: params.recordings.map((r) => ({
      id: r.id,
      name: r.name,
      duration: r.duration,
      createdAt: r.createdAt,
      mimeType: r.mimeType,
      sizeBytes: r.arrayBuffer?.byteLength || 0,
      presetId: r.presetId,
      isDemo: r.isDemo,
    })),
  };
}

export function parseAndValidateBackupJson(raw: string): FullBackupData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<FullBackupData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.settings || !parsed.branding || !Array.isArray(parsed.users)) {
      return null;
    }
    return {
      app: String(parsed.app || 'SRAIN ECHO Studio'),
      version: String(parsed.version || APP_VERSION),
      exportedAt: String(parsed.exportedAt || new Date().toISOString()),
      settings: parsed.settings as AppSettings,
      branding: parsed.branding as BrandingConfig,
      users: parsed.users as UserRecord[],
      grants: (parsed.grants && typeof parsed.grants === 'object' ? parsed.grants : {}) as Record<
        string,
        GrantRecord
      >,
      feedback: Array.isArray(parsed.feedback) ? (parsed.feedback as FeedbackMessage[]) : [],
      recordingsMeta: Array.isArray(parsed.recordingsMeta) ? parsed.recordingsMeta : [],
    };
  } catch {
    return null;
  }
}

export function loadBackupSnapshots(): BackupSnapshotMeta[] {
  return loadJson<BackupSnapshotMeta[]>(BACKUP_SNAPSHOTS_KEY, []);
}

export function createSnapshotMeta(
  payload: FullBackupData,
  label = 'Auto-save',
  now?: number,
): BackupSnapshotMeta {
  const ts = now ?? Date.now();
  return {
    id: `snap_${ts}_${Math.random().toString(36).slice(2, 5)}`,
    label,
    version: payload.version,
    createdAt: ts,
    userCount: payload.users.length,
    grantCount: Object.keys(payload.grants).length,
    feedbackCount: payload.feedback.length,
    recordingCount: payload.recordingsMeta.length,
    payloadJson: JSON.stringify(payload),
  };
}

export function appendBackupSnapshot(
  existing: BackupSnapshotMeta[],
  next: BackupSnapshotMeta,
): BackupSnapshotMeta[] {
  const list = [next, ...existing].slice(0, MAX_BACKUP_SNAPSHOTS);
  saveJson(BACKUP_SNAPSHOTS_KEY, list);
  return list;
}

export function buildDataBackupJsonBlob(payload: FullBackupData): {
  blob: Blob;
  filename: string;
} {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const dateTag = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `SRAIN_ECHO_Data_Backup_v${payload.version}_${dateTag}.json`,
  };
}

export async function buildFullBackupZipBlob(params: {
  payload: FullBackupData;
  recordings: RecordingItem[];
  includeAudio: boolean;
}): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  const { payload, recordings, includeAudio } = params;

  zip.file(
    'backup-manifest.json',
    JSON.stringify(
      {
        app: payload.app,
        version: payload.version,
        exportedAt: payload.exportedAt,
        counts: {
          users: payload.users.length,
          grants: Object.keys(payload.grants).length,
          feedbackMessages: payload.feedback.length,
          recordings: payload.recordingsMeta.length,
          audioIncluded: includeAudio,
        },
      },
      null,
      2,
    ),
  );
  zip.file('settings.json', JSON.stringify(payload.settings, null, 2));
  zip.file('branding-and-flags.json', JSON.stringify(payload.branding, null, 2));
  zip.file('users-and-grants.json', JSON.stringify({ users: payload.users, grants: payload.grants }, null, 2));
  zip.file('feedback-chat-and-reviews.json', JSON.stringify(payload.feedback, null, 2));
  zip.file('recordings-index.json', JSON.stringify(payload.recordingsMeta, null, 2));
  // Full single-file restore copy inside the ZIP too
  zip.file('full-restore.json', JSON.stringify(payload, null, 2));

  // Live app configuration & update snapshot folder
  const appSnap = zip.folder('app-update-snapshot');
  if (appSnap) {
    appSnap.file(
      'app-config-summary.json',
      JSON.stringify(
        {
          app: payload.app,
          version: payload.version,
          generatedAt: payload.exportedAt,
          activeLanguage: payload.settings.language,
          defaultPresetId: payload.settings.selectedPresetId,
          echoVolume: payload.settings.echoVolume,
          echoDelay: payload.settings.echoDelay,
          featureFlags: payload.branding.featureFlags,
          brandingTitle: payload.branding.title,
          brandingAccent: payload.branding.accent,
        },
        null,
        2,
      ),
    );
    appSnap.file(
      'CHANGELOG.txt',
      [
        `SRAIN ECHO Studio — Live Snapshot v${payload.version}`,
        `Generated: ${payload.exportedAt}`,
        '',
        '- Official SRAIN ECHO PNG logo icons synced (PWA, favicon, Splash, Install dock)',
        '- Upload MP3 / Audio exposed in 3-dot menu & Recordings (no auto-play, default echo applied)',
        '- Highlighted ON/OFF active playback and Settings switch states',
        '- Split Account Modal: Gmail Profile Login + Admin Control Panel Login',
        '- Admin Control Panel: Users, email subscription breakdown, Refresh/Repair & dual Backup/ZIP downloads',
        '',
      ].join('\n'),
    );
  }

  zip.file(
    'RESTORE_NOTES.txt',
    [
      'SRAIN ECHO Studio — Complete App Data & Config Backup',
      `Version: v${payload.version}`,
      `Exported At: ${payload.exportedAt}`,
      `Users: ${payload.users.length}`,
      `Active Grants: ${Object.keys(payload.grants).length}`,
      `Feedback / Reviews: ${payload.feedback.length}`,
      `Recordings Indexed: ${payload.recordingsMeta.length}`,
      `Audio Files Included: ${includeAudio ? 'Yes (see recordings/ folder)' : 'No (metadata only)'}`,
      '',
      'To restore settings, branding, users, plans, and chat inbox:',
      'Open Admin Control Panel -> Backup ZIP -> Restore Backup and select full-restore.json (or this .zip file).',
      '',
    ].join('\n'),
  );

  if (includeAudio && recordings.length > 0) {
    const recFolder = zip.folder('recordings');
    if (recFolder) {
      for (const rec of recordings) {
        if (rec.arrayBuffer && rec.arrayBuffer.byteLength > 44) {
          const safe = (rec.name || rec.id).replace(/[^a-zA-Z0-9_-]+/g, '_');
          const ext = rec.mimeType?.includes('mpeg') ? 'mp3' : 'wav';
          recFolder.file(`${safe}_${rec.id}.${ext}`, rec.arrayBuffer);
        }
      }
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const dateTag = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `SRAIN_ECHO_Backup_v${payload.version}_${dateTag}.zip`,
  };
}

export async function extractBackupFromZipOrJsonFile(file: File): Promise<FullBackupData | null> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.zip')) {
    try {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const entry = zip.file('full-restore.json');
      if (!entry) return null;
      const text = await entry.async('text');
      return parseAndValidateBackupJson(text);
    } catch {
      return null;
    }
  }
  const text = await file.text();
  return parseAndValidateBackupJson(text);
}
