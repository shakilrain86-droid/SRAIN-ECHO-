import type {
  AppSettings,
  BrandingConfig,
  GrantRecord,
  RecordingItem,
  SessionUser,
  UserRecord,
} from '../types';
import { DEFAULT_BRANDING, DEFAULT_FEATURE_FLAGS, DEFAULT_SETTINGS } from '../data/presets';
import { normalizeLanguage } from './i18n';

export const STORAGE_KEYS = {
  settings: 'srain_echo_settings_v6',
  branding: 'srain_echo_branding_v2',
  users: 'srain_echo_users_v2',
  grants: 'srain_echo_grants_v2',
  session: 'srain_echo_session_v2',
  lastGmail: 'srain_echo_last_gmail_v2',
  adminUser: 'srain_echo_admin_user_v2',
  adminHash: 'srain_echo_admin_hash_v2',
};

export const DEFAULT_ADMIN_USERNAME = 'admin';
// SHA-256 digest of initial owner password (never stored in plaintext)
export const DEFAULT_ADMIN_PASS_HASH =
  '2d8e297dbc05a88062382c95b335c0a272d28b849fd2d2e2211fa0f8dd3e129a';

export function loadAdminCredentials(): { username: string; passHash: string } {
  try {
    const savedUser = (localStorage.getItem(STORAGE_KEYS.adminUser) || '').trim();
    const savedHash = (localStorage.getItem(STORAGE_KEYS.adminHash) || '').trim();
    return {
      username: savedUser || DEFAULT_ADMIN_USERNAME,
      passHash: savedHash || DEFAULT_ADMIN_PASS_HASH,
    };
  } catch {
    return {
      username: DEFAULT_ADMIN_USERNAME,
      passHash: DEFAULT_ADMIN_PASS_HASH,
    };
  }
}

export function saveAdminCredentials(username: string, passHash: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.adminUser, username.trim());
    localStorage.setItem(STORAGE_KEYS.adminHash, passHash.trim());
  } catch {
    // Ignore storage quota errors
  }
}

const DB_NAME = 'SrainEchoDB_v2';
const REC_STORE = 'recordings';

const memoryRecordings = new Map<string, RecordingItem>();

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const VALID_ECHO_STEPS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

function normalizeEchoStep(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const rounded = Math.round(value * 10) / 10;
  return VALID_ECHO_STEPS.includes(rounded) ? rounded : fallback;
}

export function loadSettings(): AppSettings {
  const saved = loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    echoVolume: normalizeEchoStep(saved.echoVolume, DEFAULT_SETTINGS.echoVolume),
    echoDelay: normalizeEchoStep(saved.echoDelay, DEFAULT_SETTINGS.echoDelay),
    language: normalizeLanguage(saved.language ?? DEFAULT_SETTINGS.language),
  };
}

export function loadBranding(): BrandingConfig {
  const saved = loadJson<Partial<BrandingConfig>>(STORAGE_KEYS.branding, {});
  return {
    ...DEFAULT_BRANDING,
    ...saved,
    featureFlags: {
      ...DEFAULT_FEATURE_FLAGS,
      ...(saved.featureFlags ?? {}),
    },
  };
}

export function loadUsers(): UserRecord[] {
  return loadJson<UserRecord[]>(STORAGE_KEYS.users, [
    {
      name: 'Shakil Rain',
      gmail: 'shakilrain85@gmail.com',
      username: 'shakil',
      provider: 'gmail',
      plan: 'lifetime',
      echoAllowed: true,
      mp3Allowed: true,
      voiceChangersAllowed: true,
      otpResets: 0,
      createdAt: Date.now(),
    },
  ]);
}

export function loadGrants(): Record<string, GrantRecord> {
  return loadJson<Record<string, GrantRecord>>(STORAGE_KEYS.grants, {
    'shakilrain85@gmail.com': {
      plan: 'lifetime',
      echoAllowed: true,
      mp3Allowed: true,
      voiceChangersAllowed: true,
      updatedAt: Date.now(),
    },
  });
}

export function loadSession(): SessionUser | null {
  return loadJson<SessionUser | null>(STORAGE_KEYS.session, null);
}

export function getLastGmail(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.lastGmail) || '';
  } catch {
    return '';
  }
}

export function setLastGmail(email: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.lastGmail, email);
  } catch {
    // Ignore
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function openRecordingsDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(REC_STORE)) {
          db.createObjectStore(REC_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadAllRecordings(): Promise<RecordingItem[]> {
  const db = await openRecordingsDb();
  if (!db) {
    return Array.from(memoryRecordings.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(REC_STORE, 'readonly');
      const req = tx.objectStore(REC_STORE).getAll();
      req.onsuccess = async () => {
        const rawItems = (req.result || []) as Array<
          RecordingItem & { blob?: Blob }
        >;
        const hydrated: RecordingItem[] = [];
        for (const item of rawItems) {
          if (item.id === DRAFT_RECORDING_ID) continue;
          let arrayBuffer = item.arrayBuffer;
          if (!(arrayBuffer instanceof ArrayBuffer) && item.blob) {
            try {
              arrayBuffer = await item.blob.arrayBuffer();
            } catch {
              continue;
            }
          }
          if (arrayBuffer && arrayBuffer.byteLength > 0) {
            const rec: RecordingItem = {
              id: item.id,
              name: item.name,
              duration: item.duration,
              createdAt: item.createdAt,
              mimeType: item.mimeType || 'audio/wav',
              arrayBuffer,
              presetId: item.presetId,
              isDemo: item.isDemo,
              waveform: item.waveform,
            };
            hydrated.push(rec);
            memoryRecordings.set(rec.id, rec);
          }
        }
        hydrated.sort((a, b) => b.createdAt - a.createdAt);
        resolve(hydrated);
      };
      req.onerror = () => {
        resolve(Array.from(memoryRecordings.values()).sort((a, b) => b.createdAt - a.createdAt));
      };
    } catch {
      resolve(Array.from(memoryRecordings.values()).sort((a, b) => b.createdAt - a.createdAt));
    }
  });
}

export async function persistRecording(rec: RecordingItem): Promise<void> {
  memoryRecordings.set(rec.id, rec);
  const db = await openRecordingsDb();
  if (!db) return;
  try {
    const tx = db.transaction(REC_STORE, 'readwrite');
    tx.objectStore(REC_STORE).put({
      id: rec.id,
      name: rec.name,
      duration: rec.duration,
      createdAt: rec.createdAt,
      mimeType: rec.mimeType,
      arrayBuffer: rec.arrayBuffer,
      presetId: rec.presetId,
      isDemo: rec.isDemo,
      waveform: rec.waveform,
    });
  } catch {
    // Keep in-memory fallback
  }
}

export async function removeRecording(id: string): Promise<void> {
  memoryRecordings.delete(id);
  const db = await openRecordingsDb();
  if (!db) return;
  try {
    const tx = db.transaction(REC_STORE, 'readwrite');
    tx.objectStore(REC_STORE).delete(id);
  } catch {
    // Ignore
  }
}

export const DRAFT_RECORDING_ID = '__active_draft__';

export async function saveDraftRecording(rec: Omit<RecordingItem, 'id'>): Promise<void> {
  const full: RecordingItem = { ...rec, id: DRAFT_RECORDING_ID };
  memoryRecordings.set(DRAFT_RECORDING_ID, full);
  const db = await openRecordingsDb();
  if (!db) return;
  try {
    const tx = db.transaction(REC_STORE, 'readwrite');
    tx.objectStore(REC_STORE).put({
      id: DRAFT_RECORDING_ID,
      name: full.name,
      duration: full.duration,
      createdAt: full.createdAt,
      mimeType: full.mimeType,
      arrayBuffer: full.arrayBuffer,
      presetId: full.presetId,
      waveform: full.waveform,
    });
  } catch {
    // Ignore
  }
}

export async function loadDraftRecording(): Promise<RecordingItem | null> {
  const db = await openRecordingsDb();
  if (!db) {
    return memoryRecordings.get(DRAFT_RECORDING_ID) ?? null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(REC_STORE, 'readonly');
      const req = tx.objectStore(REC_STORE).get(DRAFT_RECORDING_ID);
      req.onsuccess = () => {
        const item = req.result as RecordingItem | undefined;
        if (item && item.arrayBuffer && item.arrayBuffer.byteLength > 44) {
          resolve(item);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(memoryRecordings.get(DRAFT_RECORDING_ID) ?? null);
    } catch {
      resolve(memoryRecordings.get(DRAFT_RECORDING_ID) ?? null);
    }
  });
}

export async function clearDraftRecording(): Promise<void> {
  await removeRecording(DRAFT_RECORDING_ID);
}
