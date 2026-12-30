import type {
  AppSettings,
  ExportFormat,
  ExportMode,
  RecordingItem,
  RenderedExportResult,
  UserPermissions,
} from '../types';

export interface CachedExportEntry {
  key: string;
  recId: string;
  ownerKey?: string;
  blob: Blob;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  format: ExportFormat;
  mode: ExportMode;
  presetId: string;
  presetName: string;
  savedAt: number;
}

const CACHE_DB_NAME = 'SrainEchoRenderCache_v1';
const CACHE_STORE = 'exports';
const MAX_DECODED_BUFFERS = 4;
const MAX_RENDERED_BUFFERS = 8;

const decodedBufferCache = new Map<string, AudioBuffer>();
const renderedBufferCache = new Map<string, AudioBuffer>();
const memoryExportCache = new Map<string, CachedExportEntry>();

function touchLru<T>(map: Map<string, T>, key: string, value: T, maxSize: number): void {
  if (map.has(key)) {
    map.delete(key);
  }
  map.set(key, value);
  while (map.size > maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

export function buildAudioSettingsSignature(
  settings: AppSettings,
  perms: UserPermissions,
): string {
  return [
    perms.echoAllowed ? 1 : 0,
    settings.echoEnabled ? 1 : 0,
    Math.round((settings.echoVolume ?? 0) * 100),
    Math.round((settings.echoDelay ?? 0) * 100),
    settings.reverb ? 1 : 0,
    settings.warmth ? 1 : 0,
    settings.noiseSuppression ? 1 : 0,
    settings.lowCutFilter ? 1 : 0,
    settings.broadcastLeveler ? 1 : 0,
    Math.round((settings.voiceThickness ?? 0) * 10),
    Math.round((settings.voiceSize ?? 0) * 10),
  ].join('-');
}

function resolveCacheOwnerKey(
  rec: Pick<RecordingItem, 'ownerKey'>,
  ownerKey?: string | null,
): string {
  const cleaned = (ownerKey ?? rec.ownerKey ?? 'guest').trim().toLowerCase();
  return cleaned.length > 0 ? cleaned : 'guest';
}

export function buildDecodedCacheKey(
  rec: Pick<RecordingItem, 'id' | 'arrayBuffer' | 'ownerKey'>,
  ownerKey?: string | null,
): string {
  return `${resolveCacheOwnerKey(rec, ownerKey)}|${rec.id}:${rec.arrayBuffer.byteLength}`;
}

export function buildRenderCacheKey(
  rec: Pick<RecordingItem, 'id' | 'arrayBuffer' | 'ownerKey'>,
  presetId: string,
  mode: ExportMode,
  settings: AppSettings,
  perms: UserPermissions,
  ownerKey?: string | null,
): string {
  const effectiveMode: ExportMode =
    mode === 'original' || presetId === 'original' ? 'original' : 'effect';
  const base = `${resolveCacheOwnerKey(rec, ownerKey)}|${rec.id}:${rec.arrayBuffer.byteLength}`;
  if (effectiveMode === 'original') {
    return `${base}|original|dry`;
  }
  const sig = buildAudioSettingsSignature(settings, perms);
  return `${base}|effect|${presetId}|${sig}`;
}

export function buildExportCacheKey(renderKey: string, format: ExportFormat): string {
  return `${renderKey}|${format}`;
}

export function getCachedDecodedBuffer(key: string): AudioBuffer | null {
  const found = decodedBufferCache.get(key) ?? null;
  if (found) {
    touchLru(decodedBufferCache, key, found, MAX_DECODED_BUFFERS);
  }
  return found;
}

export function setCachedDecodedBuffer(key: string, buffer: AudioBuffer): void {
  touchLru(decodedBufferCache, key, buffer, MAX_DECODED_BUFFERS);
}

export function getCachedRenderedBuffer(key: string): AudioBuffer | null {
  const found = renderedBufferCache.get(key) ?? null;
  if (found) {
    touchLru(renderedBufferCache, key, found, MAX_RENDERED_BUFFERS);
  }
  return found;
}

export function setCachedRenderedBuffer(key: string, buffer: AudioBuffer): void {
  touchLru(renderedBufferCache, key, buffer, MAX_RENDERED_BUFFERS);
}

function openCacheDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(CACHE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CACHE_STORE)) {
          const store = db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
          store.createIndex('by_recId', 'recId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedExportEntry(key: string): Promise<CachedExportEntry | null> {
  const mem = memoryExportCache.get(key);
  if (mem) return mem;

  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readonly');
      const store = tx.objectStore(CACHE_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const entry = (req.result as CachedExportEntry | undefined) ?? null;
        if (entry && entry.blob && entry.blob.size > 0) {
          memoryExportCache.set(key, entry);
          resolve(entry);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putCachedExportEntry(
  key: string,
  recId: string,
  result: RenderedExportResult,
  ownerKey?: string | null,
): Promise<void> {
  const normalizedOwner = (ownerKey || 'guest').trim().toLowerCase() || 'guest';
  const entry: CachedExportEntry = {
    key,
    recId,
    ownerKey: normalizedOwner,
    blob: result.blob,
    filename: result.filename,
    mimeType: result.mimeType,
    sizeBytes: result.sizeBytes,
    durationSec: result.durationSec,
    format: result.format,
    mode: result.mode,
    presetId: result.presetId,
    presetName: result.presetName,
    savedAt: Date.now(),
  };
  memoryExportCache.set(key, entry);

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readwrite');
      const store = tx.objectStore(CACHE_STORE);
      store.put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listCachedExportKeys(ownerKey?: string | null): Promise<string[]> {
  const targetOwner = ownerKey ? ownerKey.trim().toLowerCase() : null;
  const ownerPrefix = targetOwner ? `${targetOwner}|` : null;
  const matchesOwner = (key: string) => !ownerPrefix || key.startsWith(ownerPrefix);

  const keySet = new Set<string>();
  for (const k of memoryExportCache.keys()) {
    if (matchesOwner(k)) keySet.add(k);
  }
  const db = await openCacheDb();
  if (!db) return Array.from(keySet);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readonly');
      const store = tx.objectStore(CACHE_STORE);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const dbKeys = (req.result as IDBValidKey[]) || [];
        for (const k of dbKeys) {
          if (typeof k === 'string' && matchesOwner(k)) keySet.add(k);
        }
        resolve(Array.from(keySet));
      };
      req.onerror = () => resolve(Array.from(keySet));
    } catch {
      resolve(Array.from(keySet));
    }
  });
}

export async function deleteCachedExportsForRecording(
  recId: string,
  ownerKey?: string | null,
): Promise<void> {
  const targetOwner = ownerKey ? ownerKey.trim().toLowerCase() : null;
  const needle = targetOwner ? `${targetOwner}|${recId}:` : `|${recId}:`;
  const legacyPrefix = `${recId}:`;
  const matchesKey = (k: string) =>
    k.startsWith(needle) || (!targetOwner && (k.includes(`|${recId}:`) || k.startsWith(legacyPrefix)));

  for (const k of Array.from(decodedBufferCache.keys())) {
    if (matchesKey(k)) decodedBufferCache.delete(k);
  }
  for (const k of Array.from(renderedBufferCache.keys())) {
    if (matchesKey(k)) renderedBufferCache.delete(k);
  }
  for (const [k, entry] of Array.from(memoryExportCache.entries())) {
    const ownerMatch = !targetOwner || (entry.ownerKey || '').toLowerCase() === targetOwner;
    if ((entry.recId === recId && ownerMatch) || matchesKey(k)) memoryExportCache.delete(k);
  }

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readwrite');
      const store = tx.objectStore(CACHE_STORE);
      const idx = store.index('by_recId');
      const req = idx.getAllKeys(IDBKeyRange.only(recId));
      req.onsuccess = () => {
        const keys = (req.result as IDBValidKey[]) || [];
        for (const k of keys) {
          if (typeof k === 'string' && matchesKey(k)) {
            store.delete(k);
          } else if (!targetOwner) {
            store.delete(k);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function clearMemoryRenderCaches(): void {
  decodedBufferCache.clear();
  renderedBufferCache.clear();
  memoryExportCache.clear();
}
