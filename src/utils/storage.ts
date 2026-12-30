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

export const GUEST_OWNER_KEY = 'guest';
export const LEGACY_DEVICE_OWNER_KEY = '__legacy_unowned__';

export function buildOwnerKey(params: {
  gmail?: string | null;
  firebaseUid?: string | null;
}): string {
  const email = (params.gmail || '').trim().toLowerCase();
  if (email) {
    const safeEmail = email.replace(/[^a-z0-9@._-]/g, '_');
    return `email:${safeEmail}`;
  }
  const uid = (params.firebaseUid || '').trim();
  if (uid) {
    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `uid:${safeUid}`;
  }
  return GUEST_OWNER_KEY;
}

export function normalizeOwnerKey(ownerKey?: string | null): string {
  const cleaned = (ownerKey || '').trim().toLowerCase();
  return cleaned.length > 0 ? cleaned : GUEST_OWNER_KEY;
}

export function getSettingsStorageKey(ownerKey?: string | null): string {
  return `${STORAGE_KEYS.settings}:${normalizeOwnerKey(ownerKey)}`;
}

export function getDemoSeedStorageKey(ownerKey?: string | null): string {
  return `srain_echo_seeded_demo_v2:${normalizeOwnerKey(ownerKey)}`;
}

export function getDraftRecordingId(ownerKey?: string | null): string {
  return `${DRAFT_RECORDING_ID}::${normalizeOwnerKey(ownerKey)}`;
}

export function isDraftRecordingId(id: string): boolean {
  return id === DRAFT_RECORDING_ID || id.startsWith(`${DRAFT_RECORDING_ID}::`);
}

export function loadSettings(ownerKey?: string | null): AppSettings {
  const normalized = normalizeOwnerKey(ownerKey);
  const key = getSettingsStorageKey(normalized);
  let saved = loadJson<Partial<AppSettings> | null>(key, null);
  // Preserve pre-update preferences for existing without-login (Guest) installs ONLY.
  // Signed-in Gmail accounts always start fresh or restore their own cloud settings.
  if (!saved && normalized === GUEST_OWNER_KEY) {
    saved = loadJson<Partial<AppSettings> | null>(STORAGE_KEYS.settings, null);
  }
  const safeSaved = saved ?? {};
  return {
    ...DEFAULT_SETTINGS,
    ...safeSaved,
    echoVolume: normalizeEchoStep(safeSaved.echoVolume, DEFAULT_SETTINGS.echoVolume),
    echoDelay: normalizeEchoStep(safeSaved.echoDelay, DEFAULT_SETTINGS.echoDelay),
    language: normalizeLanguage(safeSaved.language ?? DEFAULT_SETTINGS.language),
  };
}

export function saveSettings(settings: AppSettings, ownerKey?: string | null): void {
  saveJson(getSettingsStorageKey(ownerKey), settings);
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

function resolveStoredOwnerKey(rawOwnerKey?: string | null): string {
  const cleaned = (rawOwnerKey || '').trim().toLowerCase();
  // Pre-update recordings without an ownerKey stay safely accessible in Guest mode
  // (never deleted!), while staying strictly isolated from every signed-in Gmail account.
  return cleaned.length > 0 ? cleaned : GUEST_OWNER_KEY;
}

export function filterRecordingsByOwner<T extends { ownerKey?: string | null; id: string }>(
  items: T[],
  ownerKey?: string | null,
): T[] {
  const target = normalizeOwnerKey(ownerKey);
  return items.filter(
    (item) => !isDraftRecordingId(item.id) && resolveStoredOwnerKey(item.ownerKey) === target,
  );
}

export async function loadAllRecordings(ownerKey?: string | null): Promise<RecordingItem[]> {
  const targetOwner = normalizeOwnerKey(ownerKey);
  const db = await openRecordingsDb();
  if (!db) {
    return filterRecordingsByOwner(Array.from(memoryRecordings.values()), targetOwner).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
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
          if (isDraftRecordingId(item.id)) continue;
          const itemOwner = resolveStoredOwnerKey(item.ownerKey);
          if (itemOwner !== targetOwner) continue;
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
              ownerKey: itemOwner,
            };
            hydrated.push(rec);
            memoryRecordings.set(rec.id, rec);
          }
        }
        hydrated.sort((a, b) => b.createdAt - a.createdAt);
        resolve(hydrated);
      };
      req.onerror = () => {
        resolve(
          filterRecordingsByOwner(Array.from(memoryRecordings.values()), targetOwner).sort(
            (a, b) => b.createdAt - a.createdAt,
          ),
        );
      };
    } catch {
      resolve(
        filterRecordingsByOwner(Array.from(memoryRecordings.values()), targetOwner).sort(
          (a, b) => b.createdAt - a.createdAt,
        ),
      );
    }
  });
}

export async function persistRecording(
  rec: RecordingItem,
  ownerKey?: string | null,
): Promise<RecordingItem> {
  const resolvedOwner = normalizeOwnerKey(ownerKey ?? rec.ownerKey);
  const ownedRec: RecordingItem = { ...rec, ownerKey: resolvedOwner };
  memoryRecordings.set(ownedRec.id, ownedRec);
  const db = await openRecordingsDb();
  if (!db) return ownedRec;
  try {
    const tx = db.transaction(REC_STORE, 'readwrite');
    tx.objectStore(REC_STORE).put({
      id: ownedRec.id,
      name: ownedRec.name,
      duration: ownedRec.duration,
      createdAt: ownedRec.createdAt,
      mimeType: ownedRec.mimeType,
      arrayBuffer: ownedRec.arrayBuffer,
      presetId: ownedRec.presetId,
      isDemo: ownedRec.isDemo,
      waveform: ownedRec.waveform,
      ownerKey: resolvedOwner,
    });
  } catch {
    // Keep in-memory fallback
  }
  return ownedRec;
}

export async function removeRecording(id: string, ownerKey?: string | null): Promise<void> {
  const targetOwner = ownerKey ? normalizeOwnerKey(ownerKey) : null;
  const cached = memoryRecordings.get(id);
  if (!targetOwner || !cached || resolveStoredOwnerKey(cached.ownerKey) === targetOwner) {
    memoryRecordings.delete(id);
  }
  const db = await openRecordingsDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(REC_STORE, 'readwrite');
      const store = tx.objectStore(REC_STORE);
      if (!targetOwner) {
        store.delete(id);
      } else {
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          const item = getReq.result as RecordingItem | undefined;
          if (item && resolveStoredOwnerKey(item.ownerKey) === targetOwner) {
            store.delete(id);
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export const DRAFT_RECORDING_ID = '__active_draft__';

export async function saveDraftRecording(
  rec: Omit<RecordingItem, 'id'>,
  ownerKey?: string | null,
): Promise<void> {
  const resolvedOwner = normalizeOwnerKey(ownerKey ?? rec.ownerKey);
  const draftId = getDraftRecordingId(resolvedOwner);
  const full: RecordingItem = { ...rec, id: draftId, ownerKey: resolvedOwner };
  memoryRecordings.set(draftId, full);
  const db = await openRecordingsDb();
  if (!db) return;
  try {
    const tx = db.transaction(REC_STORE, 'readwrite');
    tx.objectStore(REC_STORE).put({
      id: draftId,
      name: full.name,
      duration: full.duration,
      createdAt: full.createdAt,
      mimeType: full.mimeType,
      arrayBuffer: full.arrayBuffer,
      presetId: full.presetId,
      waveform: full.waveform,
      ownerKey: resolvedOwner,
    });
  } catch {
    // Ignore
  }
}

export async function loadDraftRecording(ownerKey?: string | null): Promise<RecordingItem | null> {
  const targetOwner = normalizeOwnerKey(ownerKey);
  const draftId = getDraftRecordingId(targetOwner);
  const db = await openRecordingsDb();
  if (!db) {
    return (
      memoryRecordings.get(draftId) ??
      (targetOwner === GUEST_OWNER_KEY ? memoryRecordings.get(DRAFT_RECORDING_ID) ?? null : null)
    );
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(REC_STORE, 'readonly');
      const store = tx.objectStore(REC_STORE);
      const req = store.get(draftId);
      req.onsuccess = () => {
        const item = req.result as RecordingItem | undefined;
        if (
          item &&
          item.arrayBuffer &&
          item.arrayBuffer.byteLength > 44 &&
          resolveStoredOwnerKey(item.ownerKey) === targetOwner
        ) {
          resolve(item);
          return;
        }
        // Preserve legacy un-namespaced interrupted draft for Guest users ONLY.
        if (targetOwner === GUEST_OWNER_KEY) {
          const legacyReq = store.get(DRAFT_RECORDING_ID);
          legacyReq.onsuccess = () => {
            const legacy = legacyReq.result as RecordingItem | undefined;
            if (legacy && legacy.arrayBuffer && legacy.arrayBuffer.byteLength > 44) {
              resolve({ ...legacy, ownerKey: GUEST_OWNER_KEY });
            } else {
              resolve(null);
            }
          };
          legacyReq.onerror = () => resolve(null);
          return;
        }
        resolve(null);
      };
      req.onerror = () => resolve(memoryRecordings.get(draftId) ?? null);
    } catch {
      resolve(memoryRecordings.get(draftId) ?? null);
    }
  });
}

export async function clearDraftRecording(ownerKey?: string | null): Promise<void> {
  const targetOwner = normalizeOwnerKey(ownerKey);
  await removeRecording(getDraftRecordingId(targetOwner), targetOwner);
  if (targetOwner === GUEST_OWNER_KEY) {
    await removeRecording(DRAFT_RECORDING_ID, GUEST_OWNER_KEY);
  }
}

export function clearMemoryRecordingsCache(): void {
  memoryRecordings.clear();
}
