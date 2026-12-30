import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AppSettings,
  BrandingConfig,
  FeedbackMessage,
  PlanType,
} from '../types';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
] as const;

const app = initializeApp(firebaseConfig);
// CRITICAL: Pass explicit firestoreDatabaseId so we connect to the provisioned Enterprise database.
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testFirestoreConnection();

// Basic Firebase Google Sign-In (email, name, photo ONLY — no restricted Drive/Gmail scopes).
// This avoids triggering Google's sensitive-scope verification wall for everyday users.
const basicGoogleProvider = new GoogleAuthProvider();
basicGoogleProvider.setCustomParameters({ prompt: 'select_account' });

// Extended Google Workspace provider used ONLY when a user explicitly clicks
// "Connect Google Drive & Gmail" inside the Cloud Hub.
const workspaceGoogleProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  workspaceGoogleProvider.addScope(scope);
}
workspaceGoogleProvider.setCustomParameters({ prompt: 'select_account' });

let isSigningIn = false;
// In-memory access token cache (never stored in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export function initFirebaseAuth(
  onAuthChange?: (user: User | null, accessToken: string | null) => void,
) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      onAuthChange?.(null, null);
      return;
    }
    if (!cachedAccessToken && isSigningIn) {
      return;
    }
    onAuthChange?.(user, cachedAccessToken);
  });
}

export async function signInWithGooglePopup(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, basicGoogleProvider);
    // Do not treat basic login token as a Drive/Gmail Workspace token.
    cachedAccessToken = null;
    return { user: result.user, accessToken: null };
  } finally {
    isSigningIn = false;
  }
}

export async function connectWorkspaceWithGooglePopup(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, workspaceGoogleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken ?? null;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getWorkspaceAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearWorkspaceAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutFirebase(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

function safeDocId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').slice(0, max);
}

export async function syncUserProfileToCloud(user: User): Promise<void> {
  const uid = safeDocId(user.uid);
  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const displayName = clampStr(
    (user.displayName || user.email?.split('@')[0] || 'Studio User').trim(),
    80,
  );
  const username = clampStr(
    safeDocId(user.email?.split('@')[0] || displayName, 'user'),
    60,
  );
  const photoUrl = user.photoURL ? clampStr(user.photoURL, 500) : undefined;

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        username,
        ...(photoUrl ? { photoUrl } : {}),
        plan: 'free' as PlanType,
        echoAllowed: true,
        mp3Allowed: true,
        voiceChangersAllowed: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        username,
        ...(photoUrl ? { photoUrl } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  if (user.email) {
    try {
      const privRef = doc(db, 'users', uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid,
          email: clampStr(user.email, 160),
          provider: 'google',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privRef, {
          provider: 'google',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

export async function syncUserSettingsToCloud(
  userId: string,
  settings: AppSettings,
): Promise<void> {
  const uid = safeDocId(userId);
  const path = `users/${uid}/settings/app`;
  const payload = {
    ownerId: uid,
    recordMode: settings.recordMode === 'hold' ? 'hold' : 'tap',
    echoEnabled: Boolean(settings.echoEnabled),
    echoVolume: Math.min(1, Math.max(0, Number(settings.echoVolume) || 0.3)),
    echoDelay: Math.min(1, Math.max(0, Number(settings.echoDelay) || 0.2)),
    warmth: Boolean(settings.warmth),
    reverb: Boolean(settings.reverb),
    noiseSuppression: Boolean(settings.noiseSuppression),
    lowCutFilter: Boolean(settings.lowCutFilter),
    broadcastLeveler: Boolean(settings.broadcastLeveler),
    voiceThickness: Math.min(10, Math.max(-10, Number(settings.voiceThickness) || 0)),
    voiceSize: Math.min(6, Math.max(-6, Number(settings.voiceSize) || 0)),
    ambientShift: Boolean(settings.ambientShift),
    monitorMic: Boolean(settings.monitorMic),
    exportFormat: settings.exportFormat === 'wav' ? 'wav' : 'mp3',
    selectedPresetId: safeDocId(settings.selectedPresetId || 'basic_echo', 'basic_echo').slice(0, 64),
    language: ['en', 'ar', 'ne', 'ur', 'hi', 'roman'].includes(settings.language)
      ? settings.language
      : 'en',
  };
  try {
    const ref = doc(db, 'users', uid, 'settings', 'app');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { ownerId: _omit, ...updatable } = payload;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserSettingsFromCloud(
  userId: string,
): Promise<Partial<AppSettings> | null> {
  const uid = safeDocId(userId);
  const path = `users/${uid}/settings/app`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'app'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      recordMode: data.recordMode === 'hold' ? 'hold' : 'tap',
      echoEnabled: Boolean(data.echoEnabled),
      echoVolume: Number(data.echoVolume),
      echoDelay: Number(data.echoDelay),
      warmth: Boolean(data.warmth),
      reverb: Boolean(data.reverb),
      noiseSuppression: Boolean(data.noiseSuppression),
      lowCutFilter: Boolean(data.lowCutFilter),
      broadcastLeveler: Boolean(data.broadcastLeveler),
      voiceThickness: Number(data.voiceThickness),
      voiceSize: Number(data.voiceSize),
      ambientShift: Boolean(data.ambientShift),
      monitorMic: Boolean(data.monitorMic),
      exportFormat: data.exportFormat === 'wav' ? 'wav' : 'mp3',
      selectedPresetId: typeof data.selectedPresetId === 'string' ? data.selectedPresetId : 'basic_echo',
      language: data.language,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface CloudRecordingMeta {
  id: string;
  name: string;
  duration: number;
  mimeType: string;
  presetId: string;
  driveFileId?: string;
}

export async function syncRecordingMetaToCloud(
  userId: string,
  meta: CloudRecordingMeta,
): Promise<void> {
  const uid = safeDocId(userId);
  const recId = safeDocId(meta.id, 'rec');
  const path = `users/${uid}/recordings/${recId}`;
  try {
    const ref = doc(db, 'users', uid, 'recordings', recId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        name: clampStr(meta.name.trim() || 'Recording', 140),
        duration: Math.min(86400, Math.max(0, Number(meta.duration) || 0)),
        mimeType: clampStr(meta.mimeType || 'audio/wav', 80),
        presetId: safeDocId(meta.presetId || 'basic_echo', 'basic_echo').slice(0, 64),
        ...(meta.driveFileId ? { driveFileId: clampStr(meta.driveFileId, 128) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(meta.name.trim() || 'Recording', 140),
        presetId: safeDocId(meta.presetId || 'basic_echo', 'basic_echo').slice(0, 64),
        ...(meta.driveFileId ? { driveFileId: clampStr(meta.driveFileId, 128) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRecordingMetaFromCloud(
  userId: string,
  recordingId: string,
): Promise<void> {
  const uid = safeDocId(userId);
  const recId = safeDocId(recordingId, 'rec');
  const path = `users/${uid}/recordings/${recId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'recordings', recId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserRecordingsMetaFromCloud(
  userId: string,
): Promise<CloudRecordingMeta[]> {
  const uid = safeDocId(userId);
  const path = `users/${uid}/recordings`;
  try {
    const q = query(
      collection(db, 'users', uid, 'recordings'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || d.id),
        duration: Number(data.duration || 0),
        mimeType: String(data.mimeType || 'audio/wav'),
        presetId: String(data.presetId || 'basic_echo'),
        driveFileId: typeof data.driveFileId === 'string' ? data.driveFileId : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitFeedbackToCloud(
  userId: string,
  entry: FeedbackMessage,
): Promise<void> {
  const uid = safeDocId(userId);
  const fbId = safeDocId(entry.id, `fb_${Date.now()}`);
  const path = `feedback/${fbId}`;
  try {
    await setDoc(doc(db, 'feedback', fbId), {
      ownerId: uid,
      senderName: clampStr(entry.senderName.trim() || 'User', 80),
      category: ['suggestion', 'bug', 'feature', 'review'].includes(entry.category)
        ? entry.category
        : 'suggestion',
      rating: Math.min(5, Math.max(1, Math.round(Number(entry.rating) || 5))),
      text: clampStr(entry.text.trim() || 'Feedback', 1500),
      language: ['en', 'ar', 'ne', 'ur', 'hi', 'roman'].includes(entry.language)
        ? entry.language
        : 'en',
      resolved: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserGrantFromCloud(
  email: string,
): Promise<{ plan: PlanType; echoAllowed: boolean; mp3Allowed: boolean; voiceChangersAllowed: boolean } | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const path = 'grants';
  try {
    const q = query(
      collection(db, 'grants'),
      where('email', '==', normalized),
      limit(5),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const data = snap.docs[0].data();
    return {
      plan: data.plan as PlanType,
      echoAllowed: Boolean(data.echoAllowed),
      mp3Allowed: Boolean(data.mp3Allowed),
      voiceChangersAllowed: Boolean(data.voiceChangersAllowed),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadBrandingFromCloud(): Promise<Partial<BrandingConfig> | null> {
  const path = 'config/branding';
  try {
    const snap = await getDoc(doc(db, 'config', 'branding'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      title: String(data.title || 'ECHO SRAIN'),
      banner: String(data.banner || ''),
      bannerEnabled: Boolean(data.bannerEnabled),
      accent: String(data.accent || '#4bb4c0'),
      iconStyle: data.iconStyle,
      featureFlags: {
        echoEnabled: Boolean(data.echoEnabled),
        uploadEnabled: Boolean(data.uploadEnabled),
        voiceChangersEnabled: Boolean(data.voiceChangersEnabled),
        guestDownloadEnabled: Boolean(data.guestDownloadEnabled),
        ambientShiftEnabled: Boolean(data.ambientShiftEnabled),
        showDeveloperCredit: Boolean(data.showDeveloperCredit),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBrandingToCloud(
  adminUid: string,
  branding: BrandingConfig,
): Promise<void> {
  const path = 'config/branding';
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(branding.accent) ? branding.accent : '#4bb4c0';
  try {
    await setDoc(doc(db, 'config', 'branding'), {
      title: clampStr(branding.title.trim() || 'ECHO SRAIN', 60),
      banner: clampStr(branding.banner || '', 240),
      bannerEnabled: Boolean(branding.bannerEnabled),
      accent: accentHex,
      iconStyle: ['classic', 'pill', 'studio'].includes(branding.iconStyle)
        ? branding.iconStyle
        : 'classic',
      echoEnabled: Boolean(branding.featureFlags.echoEnabled),
      uploadEnabled: Boolean(branding.featureFlags.uploadEnabled),
      voiceChangersEnabled: Boolean(branding.featureFlags.voiceChangersEnabled),
      guestDownloadEnabled: Boolean(branding.featureFlags.guestDownloadEnabled),
      ambientShiftEnabled: Boolean(branding.featureFlags.ambientShiftEnabled),
      showDeveloperCredit: Boolean(branding.featureFlags.showDeveloperCredit),
      updatedBy: safeDocId(adminUid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
