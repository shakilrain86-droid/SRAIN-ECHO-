export type UserTier = 'guest' | 'free' | 'pro';
export type PlanType = 'free' | '1m' | '2m' | '3m' | '6m' | '1y' | 'lifetime';
export type PresetEqMode =
  | 'flat'
  | 'vocal'
  | 'warm'
  | 'bright'
  | 'radio'
  | 'male_deep'
  | 'male_crisp'
  | 'female_studio'
  | 'female_soft'
  | 'child_boy'
  | 'child_girl'
  | 'golden_hall';
export type ExportFormat = 'wav' | 'mp3';
export type ExportMode = 'original' | 'effect';
export type RecordMode = 'tap' | 'hold';
export type IconStyle = 'classic' | 'pill' | 'studio';
export type AppScreen = 'studio' | 'recordings' | 'settings' | 'plans' | 'about';
export type AppLanguage = 'en' | 'ar' | 'ne' | 'ur' | 'hi' | 'roman';

export interface PresetItem {
  id: string;
  name: string;
  group: string;
  tier: UserTier;
  pitch: number;
  echoMix: number;
  delay: number;
  feedback: number;
  reverb: number;
  eq: PresetEqMode;
  voiceThickness?: number; // -10 (thin) to +10 (thick)
  description?: string;
}

export interface PresetGroup {
  label: string;
  labelHi?: string;
  items: Omit<PresetItem, 'group'>[];
}

export interface FeatureFlags {
  echoEnabled: boolean;
  uploadEnabled: boolean;
  voiceChangersEnabled: boolean;
  guestDownloadEnabled: boolean;
  ambientShiftEnabled: boolean;
  showDeveloperCredit: boolean;
}

export interface AppSettings {
  recordMode: RecordMode;
  echoEnabled: boolean;
  echoVolume: number;
  echoDelay: number;
  warmth: boolean;
  reverb: boolean;
  noiseSuppression: boolean;
  lowCutFilter: boolean;
  broadcastLeveler: boolean;
  voiceThickness: number; // -10 (thin) .. 0 .. +10 (thick)
  voiceSize: number; // -6 (smaller/higher) .. 0 .. +6 (larger/deeper)
  ambientShift: boolean;
  monitorMic: boolean;
  exportFormat: ExportFormat;
  selectedPresetId: string;
  language: AppLanguage;
}

export interface BrandingConfig {
  title: string;
  banner: string;
  bannerEnabled: boolean;
  accent: string;
  iconStyle: IconStyle;
  featureFlags: FeatureFlags;
}

export interface UserRecord {
  name: string;
  gmail: string;
  username: string;
  mobile?: string;
  password?: string;
  provider: string;
  plan: PlanType;
  echoAllowed: boolean;
  mp3Allowed: boolean;
  voiceChangersAllowed?: boolean;
  otpResets: number;
  createdAt: number;
  photoUrl?: string;
}

export interface GrantRecord {
  plan: PlanType;
  echoAllowed?: boolean;
  mp3Allowed?: boolean;
  voiceChangersAllowed?: boolean;
  updatedAt: number;
}

export interface SessionUser {
  name: string;
  gmail: string;
  username: string;
  provider: string;
  photoUrl?: string;
}

export interface UserPermissions {
  echoAllowed: boolean;
  mp3Allowed: boolean;
  voiceChangersAllowed: boolean;
}

export interface RecordingItem {
  id: string;
  name: string;
  duration: number;
  createdAt: number;
  mimeType: string;
  arrayBuffer: ArrayBuffer;
  presetId?: string;
  isDemo?: boolean;
  waveform?: number[];
  ownerKey?: string;
}

export interface RenderedExportResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  format: ExportFormat;
  mode: ExportMode;
  presetId: string;
  presetName: string;
}

export type FeedbackCategory = 'suggestion' | 'bug' | 'feature' | 'review';

export interface FeedbackMessage {
  id: string;
  senderName: string;
  senderEmail?: string;
  category: FeedbackCategory;
  rating: number;
  text: string;
  language: AppLanguage;
  autoReply: string;
  adminReply?: string;
  adminRepliedAt?: number;
  resolved: boolean;
  createdAt: number;
  ownerKey?: string;
}

export interface BackupSnapshotMeta {
  id: string;
  label: string;
  version: string;
  createdAt: number;
  userCount: number;
  grantCount: number;
  feedbackCount: number;
  recordingCount: number;
  payloadJson: string;
}

