/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppScreen,
  AppSettings,
  BackupSnapshotMeta,
  BrandingConfig,
  ExportFormat,
  FeedbackCategory,
  FeedbackMessage,
  GrantRecord,
  PlanType,
  PresetItem,
  RecordingItem,
  RenderedExportResult,
  SessionUser,
  UserPermissions,
  UserRecord,
  UserTier,
} from './types';
import type { User } from 'firebase/auth';
import {
  clearWorkspaceAccessToken,
  connectWorkspaceWithGooglePopup,
  deleteRecordingMetaFromCloud,
  initFirebaseAuth,
  loadBrandingFromCloud,
  loadUserGrantFromCloud,
  loadUserSettingsFromCloud,
  saveBrandingToCloud,
  signInWithGooglePopup,
  signOutFirebase,
  submitFeedbackToCloud,
  syncRecordingMetaToCloud,
  syncUserProfileToCloud,
  syncUserSettingsToCloud,
} from './lib/firebase';
import {
  WorkspaceAuthError,
  sendGmailMessage,
  uploadFileToDrive,
} from './lib/workspaceApi';
import { CloudWorkspaceModal } from './components/CloudWorkspaceModal';
import {
  ALL_PRESETS,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_SETTINGS,
  getPresetById,
} from './data/presets';
import {
  type AccessPlan,
  buildAutoTunedSettingsForPreset,
  countUnlockedPresetsForPlan,
  getMinimumPlanForPreset,
  getPlanMeta,
  isPresetUnlockedForPlan,
} from './utils/planAccess';
import {
  type DualRecorderSession,
  createDemoRecordingItem,
  decodeArrayBufferToAudioBuffer,
  extractWaveformFromAudioBuffer,
  getActivePlaybackVisualizerFrame,
  getOrRenderLiveBuffer,
  playAudioBufferLive,
  renderExportResult,
  seekActivePlayback,
  startDualRecorderSession,
  stopActiveAudio,
  triggerSafeDownload,
} from './utils/audioEngine';
import {
  clearMemoryRenderCaches,
  deleteCachedExportsForRecording,
} from './utils/renderCache';
import { buildTimestampedTakeName, formatDuration, sanitizeFilename } from './utils/audioExport';
import { getLanguageDir, getTranslations } from './utils/i18n';
import {
  GUEST_OWNER_KEY,
  STORAGE_KEYS,
  buildOwnerKey,
  clearDraftRecording,
  clearMemoryRecordingsCache,
  getDemoSeedStorageKey,
  getLastGmail,
  loadAllRecordings,
  loadBranding,
  loadDraftRecording,
  loadGrants,
  loadSession,
  loadSettings,
  loadUsers,
  persistRecording,
  removeRecording,
  saveDraftRecording,
  saveJson,
  saveSettings,
  setLastGmail,
} from './utils/storage';
import { Header } from './components/Header';
import { StudioView } from './components/StudioView';
import { RecordingsView } from './components/RecordingsView';
import { SettingsView } from './components/SettingsView';
import { AboutView, PlansView } from './components/PlansAndAboutViews';
import { ExportShareModal } from './components/ExportShareModal';
import { PresetPickerModal } from './components/PresetPickerModal';
import { AuthModal } from './components/AuthModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { FeedbackChatModal } from './components/FeedbackChatModal';
import { MicPermissionModal } from './components/MicPermissionModal';
import { SplashIntro } from './components/SplashIntro';
import {
  type MicIssueReason,
  classifyMicError,
  formatMicDiagnostic,
  isInAppBrowser,
  isRunningInIframe,
  queryMicPermissionState,
} from './utils/micPermission';
import {
  InstallGuideModal,
  OfflineBadge,
} from './components/PWAInstallUI';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import {
  APP_VERSION,
  INSTALL_AUTO_HIDE_MS,
  INSTALL_PROMPT_DELAY_MS,
  SPLASH_SEEN_VERSION_KEY,
  getPwaUiCopy,
  shouldShowAutoInstallPopup,
  shouldShowSplashOnBoot,
} from './utils/pwaHelpers';
import {
  type FullBackupData,
  appendBackupSnapshot,
  buildBackupPayload,
  buildDataBackupJsonBlob,
  buildFeedbackEntry,
  buildFullBackupZipBlob,
  createSnapshotMeta,
  loadBackupSnapshots,
  loadFeedbackMessages,
  saveFeedbackMessages,
} from './utils/backupAndFeedback';

interface ToastState {
  message: string;
  tone: 'ok' | 'warn' | 'err';
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('studio');
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(() => loadSession());
  const [settings, setSettings] = useState<AppSettings>(() => {
    const initialSession = loadSession();
    return loadSettings(buildOwnerKey({ gmail: initialSession?.gmail }));
  });
  const [branding, setBranding] = useState<BrandingConfig>(() => loadBranding());
  const [users, setUsers] = useState<UserRecord[]>(() => loadUsers());
  const [grants, setGrants] = useState<Record<string, GrantRecord>>(() => loadGrants());
  const [lastGmailState, setLastGmailState] = useState<string>(() => getLastGmail());
  const [isAdmin, setIsAdmin] = useState(false);

  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [currentTake, setCurrentTake] = useState<RecordingItem | null>(null);
  const [takeSaved, setTakeSaved] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micError, setMicError] = useState('');
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [micIssueReason, setMicIssueReason] = useState<MicIssueReason>('denied');
  const [micDiagnostic, setMicDiagnostic] = useState('');
  const [micRetryCount, setMicRetryCount] = useState(0);
  const [micLastRetryId, setMicLastRetryId] = useState(0);
  const [isRetryingMic, setIsRetryingMic] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [feedbackMessages, setFeedbackMessages] = useState<FeedbackMessage[]>(() =>
    loadFeedbackMessages(),
  );
  const [backupSnapshots, setBackupSnapshots] = useState<BackupSnapshotMeta[]>(() =>
    loadBackupSnapshots(),
  );
  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    recording: RecordingItem | null;
    presetId: string;
  }>({ open: false, recording: null, presetId: 'basic_echo' });
  const [renameTarget, setRenameTarget] = useState<RecordingItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const [showSplash, setShowSplash] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const skipParam = params.get('nosplash') === '1';
      const seenVersion = window.localStorage.getItem(SPLASH_SEEN_VERSION_KEY);
      return shouldShowSplashOnBoot({
        seenVersion,
        currentVersion: APP_VERSION,
        skipParam,
      });
    } catch {
      return false;
    }
  });
  const [installDelayElapsed, setInstallDelayElapsed] = useState(false);
  const [installAutoHidden, setInstallAutoHidden] = useState(false);
  const [installPopupDismissed, setInstallPopupDismissed] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [adminPopoverOpen, setAdminPopoverOpen] = useState(false);
  const [recoverableDraft, setRecoverableDraft] = useState<RecordingItem | null>(null);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();

  const recorderRef = useRef<DualRecorderSession | null>(null);
  const timerRef = useRef<number | null>(null);
  const checkpointTimerRef = useRef<number | null>(null);
  const adminPopTimerRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef(0);
  const segmentStartMsRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const playRequestIdRef = useRef(0);
  const activeOwnerKeyRef = useRef<string>(GUEST_OWNER_KEY);
  const hydratedOwnerKeyRef = useRef<string | null>(null);
  const cloudSettingsHydratedUidRef = useRef<string | null>(null);
  const ownerLoadSeqRef = useRef(0);

  const activeOwnerKey = useMemo(
    () =>
      buildOwnerKey({
        gmail: sessionUser?.gmail || firebaseUser?.email,
        firebaseUid: firebaseUser?.uid,
      }),
    [sessionUser?.gmail, firebaseUser?.email, firebaseUser?.uid],
  );
  activeOwnerKeyRef.current = activeOwnerKey;

  const cancelAllPlayback = useCallback(() => {
    playRequestIdRef.current += 1;
    stopActiveAudio();
    if (typeof document !== 'undefined') {
      document.querySelectorAll('audio').forEach((el) => {
        try {
          if (!el.paused) el.pause();
        } catch {
          // Ignore
        }
      });
    }
    setPlayingKey(null);
  }, []);

  const handleNavigate = useCallback(
    (nextScreen: AppScreen) => {
      cancelAllPlayback();
      setScreen(nextScreen);
    },
    [cancelAllPlayback],
  );

  useEffect(() => {
    const onPageHide = () => {
      cancelAllPlayback();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      cancelAllPlayback();
    };
  }, [cancelAllPlayback]);

  const getAudioFrame = useCallback(() => {
    if (recorderRef.current) {
      return recorderRef.current.getVisualizerFrame();
    }
    return getActivePlaybackVisualizerFrame();
  }, []);

  const notify = useCallback((message: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const activePlan: AccessPlan = useMemo(() => {
    if (isAdmin) return 'lifetime';
    if (!sessionUser?.gmail) return 'guest';
    const key = sessionUser.gmail.toLowerCase();
    const grantPlan = grants[key]?.plan;
    if (grantPlan) return grantPlan;
    const userRec = users.find((u) => u.gmail.toLowerCase() === key);
    if (userRec?.plan) return userRec.plan;
    return 'free';
  }, [isAdmin, sessionUser, grants, users]);

  const tier: UserTier = useMemo(() => getPlanMeta(activePlan).tier, [activePlan]);

  const permissions: UserPermissions = useMemo(() => {
    const flags = branding.featureFlags;
    if (isAdmin) {
      return { echoAllowed: true, mp3Allowed: true, voiceChangersAllowed: true };
    }
    if (!sessionUser?.gmail) {
      return {
        echoAllowed: flags.echoEnabled,
        mp3Allowed: flags.guestDownloadEnabled,
        voiceChangersAllowed: flags.voiceChangersEnabled,
      };
    }
    const key = sessionUser.gmail.toLowerCase();
    const grant = grants[key];
    const userRec = users.find((u) => u.gmail.toLowerCase() === key);
    return {
      echoAllowed: flags.echoEnabled && (grant?.echoAllowed ?? userRec?.echoAllowed ?? true),
      mp3Allowed: grant?.mp3Allowed ?? userRec?.mp3Allowed ?? true,
      voiceChangersAllowed:
        flags.voiceChangersEnabled &&
        (grant?.voiceChangersAllowed ?? userRec?.voiceChangersAllowed ?? true),
    };
  }, [branding.featureFlags, isAdmin, sessionUser, grants, users]);

  const unlockedCount = useMemo(
    () => countUnlockedPresetsForPlan(activePlan, isAdmin),
    [activePlan, isAdmin],
  );

  const activePreset = useMemo(() => {
    const candidate = getPresetById(settings.selectedPresetId);
    if (isPresetUnlockedForPlan(candidate, activePlan, isAdmin)) return candidate;
    return getPresetById('basic_echo');
  }, [settings.selectedPresetId, activePlan, isAdmin]);

  // Apply custom accent variable and sync document language
  const t = getTranslations(settings.language);
  const langDir = getLanguageDir(settings.language);
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', branding.accent || '#4bb4c0');
  }, [branding.accent]);
  useEffect(() => {
    document.documentElement.lang = settings.language === 'roman' ? 'en' : settings.language;
  }, [settings.language]);

  useEffect(() => {
    const unsubscribe = initFirebaseAuth((user, token) => {
      setFirebaseUser(user);
      setWorkspaceToken(token);
      if (user?.email) {
        const email = user.email.toLowerCase();
        const displayName = user.displayName || email.split('@')[0];
        const nextSession: SessionUser = {
          name: displayName,
          gmail: email,
          username: email.split('@')[0],
          provider: 'google',
          photoUrl: user.photoURL || undefined,
        };
        setSessionUser(nextSession);
        setLastGmailState(email);
        setLastGmail(email);
        saveJson(STORAGE_KEYS.session, nextSession);
      }
    });
    return unsubscribe;
  }, []);

  // Load public branding from Firestore once on startup (fails silently when offline/unseeded)
  useEffect(() => {
    let active = true;
    loadBrandingFromCloud()
      .then((remote) => {
        if (!active || !remote) return;
        setBranding((prev) => {
          const merged: BrandingConfig = {
            ...prev,
            ...remote,
            featureFlags: {
              ...prev.featureFlags,
              ...(remote.featureFlags ?? {}),
            },
          };
          saveJson(STORAGE_KEYS.branding, merged);
          return merged;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Pull cloud-saved settings once per authenticated Google user so returning users
  // get their own saved setup while brand-new accounts stay on fresh defaults.
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || !firebaseUser.emailVerified) {
      cloudSettingsHydratedUidRef.current = null;
      return;
    }
    let active = true;
    loadUserSettingsFromCloud(uid)
      .then((remote) => {
        if (!active) return;
        cloudSettingsHydratedUidRef.current = uid;
        if (remote) {
          setSettings((prev) => {
            const next = { ...prev, ...remote };
            saveSettings(next, activeOwnerKeyRef.current);
            return next;
          });
        }
      })
      .catch(() => {
        if (active) cloudSettingsHydratedUidRef.current = uid;
      });
    return () => {
      active = false;
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  // Debounced cloud sync of settings for verified signed-in Google users
  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    if (cloudSettingsHydratedUidRef.current !== firebaseUser.uid) return;
    const targetOwner = activeOwnerKeyRef.current;
    const timer = window.setTimeout(() => {
      if (activeOwnerKeyRef.current !== targetOwner) return;
      void syncUserSettingsToCloud(firebaseUser.uid, settings).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [firebaseUser, settings]);

  // Strict per-account data isolation: whenever the active account changes (login,
  // switch Gmail, sign out to Guest), reset in-memory state/caches and load ONLY that
  // account's own recordings, draft, and settings.
  useEffect(() => {
    const isAccountSwitch =
      hydratedOwnerKeyRef.current !== null && hydratedOwnerKeyRef.current !== activeOwnerKey;
    hydratedOwnerKeyRef.current = activeOwnerKey;
    const loadSeq = ++ownerLoadSeqRef.current;

    if (isAccountSwitch) {
      cancelAllPlayback();
      clearMemoryRenderCaches();
      clearMemoryRecordingsCache();
      setRecordings([]);
      setCurrentTake(null);
      setTakeSaved(false);
      setRecoverableDraft(null);
      setRenameTarget(null);
      setRenameValue('');
      setExportModalState({ open: false, recording: null, presetId: 'basic_echo' });
      setDownloadingKey(null);
      setElapsedSec(0);
      setStatusMessage(null);
      setSettings(loadSettings(activeOwnerKey));
      setCacheVersion((v) => v + 1);
    }

    let mounted = true;
    loadAllRecordings(activeOwnerKey).then(async (items) => {
      if (!mounted || ownerLoadSeqRef.current !== loadSeq) return;
      if (items.length > 0) {
        setRecordings(items);
        return;
      }
      // Seed one sample clip ONLY on a brand-new Guest install.
      // Every newly signed-in Gmail account starts 100% fresh and empty.
      if (activeOwnerKey !== GUEST_OWNER_KEY) {
        setRecordings([]);
        return;
      }
      const demoKey = getDemoSeedStorageKey(activeOwnerKey);
      let alreadySeeded = false;
      try {
        alreadySeeded =
          localStorage.getItem(demoKey) === '1' ||
          localStorage.getItem('srain_echo_seeded_demo_v1') === '1';
      } catch {
        alreadySeeded = false;
      }
      if (!alreadySeeded) {
        const demo = await createDemoRecordingItem();
        if (!mounted || ownerLoadSeqRef.current !== loadSeq) return;
        const ownedDemo = await persistRecording(demo, activeOwnerKey);
        try {
          localStorage.setItem(demoKey, '1');
        } catch {
          // Ignore
        }
        if (mounted && ownerLoadSeqRef.current === loadSeq) {
          setRecordings([ownedDemo]);
        }
      } else {
        setRecordings([]);
      }
    });
    loadDraftRecording(activeOwnerKey).then((draft) => {
      if (mounted && ownerLoadSeqRef.current === loadSeq) {
        setRecoverableDraft(draft);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeOwnerKey, cancelAllPlayback]);

  // Sync live monitor setting while recording
  useEffect(() => {
    recorderRef.current?.setMonitor(settings.monitorMic);
  }, [settings.monitorMic]);

  // Keep Service Worker updates completely silent (no "New version available" banner).
  // If a recording is active, safely checkpoint it in the background; otherwise activate quietly.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;
    const handleWorkerWaiting = (worker: ServiceWorker) => {
      if (!active) return;
      const session = recorderRef.current;
      if (session) {
        const snap = session.getSnapshot();
        if (snap) {
          void saveDraftRecording(
            {
              name: buildTimestampedTakeName(Date.now()),
              duration: snap.duration,
              createdAt: Date.now(),
              mimeType: snap.mimeType,
              arrayBuffer: snap.arrayBuffer,
              presetId: settings.selectedPresetId,
              waveform: snap.waveform,
            },
            activeOwnerKeyRef.current,
          );
        }
        return;
      }
      worker.postMessage({ type: 'SKIP_WAITING' });
    };

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg || !active) return;
      if (reg.waiting) handleWorkerWaiting(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            handleWorkerWaiting(installing);
          }
        });
      });
    }).catch(() => {});

    return () => {
      active = false;
    };
  }, [settings.selectedPresetId]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next, activeOwnerKeyRef.current);
      return next;
    });
  }, []);

  const handleSelectPresetAutoTune = useCallback(
    (preset: PresetItem) => {
      setSettings((prev) => {
        const patch = buildAutoTunedSettingsForPreset(preset, prev);
        const next = { ...prev, ...patch };
        saveSettings(next, activeOwnerKeyRef.current);
        return next;
      });
      setStatusMessage(`Ready — ${preset.name}`);
      notify(`Auto-tuned: ${preset.name}`, 'ok');
    },
    [notify],
  );

  const resetSettings = useCallback(() => {
    setSettings((prev) => {
      const next: AppSettings = { ...DEFAULT_SETTINGS, language: prev.language };
      saveSettings(next, activeOwnerKeyRef.current);
      return next;
    });
    notify(getTranslations(settings.language).toastSettingsReset, 'ok');
  }, [notify, settings.language]);

  // Show the bottom-left arrow-connected Install App dock once, 2s after entering Studio,
  // and auto-hide it after 1 minute so the Studio screen stays clean.
  useEffect(() => {
    if (showSplash || installPopupDismissed || installAutoHidden || installDelayElapsed) return;
    const timer = window.setTimeout(() => {
      setInstallDelayElapsed(true);
    }, INSTALL_PROMPT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [showSplash, installPopupDismissed, installAutoHidden, installDelayElapsed]);

  useEffect(() => {
    if (!installDelayElapsed || installPopupDismissed || installAutoHidden || showSplash) return;
    const hideTimer = window.setTimeout(() => {
      setInstallAutoHidden(true);
    }, INSTALL_AUTO_HIDE_MS);
    return () => window.clearTimeout(hideTimer);
  }, [installDelayElapsed, installPopupDismissed, installAutoHidden, showSplash]);

  const handleTriggerDirectInstall = useCallback(async (): Promise<boolean> => {
    if (pwa.isInstallable) {
      const outcome = await pwa.install();
      if (outcome === 'accepted') {
        setInstallPopupDismissed(true);
        notify(getPwaUiCopy(settings.language).installedToast, 'ok');
        return true;
      }
    }
    return false;
  }, [notify, pwa, settings.language]);

  const handleInstallAction = useCallback(async () => {
    const installed = await handleTriggerDirectInstall();
    if (installed) return;
    setInstallPopupDismissed(true);
    setInstallGuideOpen(true);
  }, [handleTriggerDirectInstall]);

  // allowWhenInstalled lets already-installed WebAPK users also see the one-time 2s->60s dock
  // to install on Windows PC or another phone, as explicitly requested.
  const autoInstallOpen = shouldShowAutoInstallPopup({
    isInstalled: pwa.isInstalled,
    dismissed: installPopupDismissed,
    splashVisible: showSplash,
    delayElapsed: installDelayElapsed,
    autoHidden: installAutoHidden,
    allowWhenInstalled: true,
  });

  const stopAll = useCallback(() => {
    cancelAllPlayback();
    if (recorderRef.current) {
      void (async () => {
        const session = recorderRef.current;
        recorderRef.current = null;
        if (!session) return;
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        if (checkpointTimerRef.current) window.clearInterval(checkpointTimerRef.current);
        checkpointTimerRef.current = null;
        accumulatedMsRef.current = 0;
        segmentStartMsRef.current = 0;
        setIsPaused(false);
        setIsRecording(false);
        const result = await session.stop();
        const owner = activeOwnerKeyRef.current;
        void clearDraftRecording(owner);
        setRecoverableDraft(null);
        if (result.arrayBuffer.byteLength > 44) {
          const nowTs = Date.now();
          const take: RecordingItem = {
            id: `rec_${nowTs}`,
            name: buildTimestampedTakeName(nowTs),
            duration: result.duration,
            createdAt: nowTs,
            mimeType: result.mimeType,
            arrayBuffer: result.arrayBuffer,
            presetId: activePreset.id,
            waveform: result.waveform,
            ownerKey: owner,
          };
          setCurrentTake(take);
          setTakeSaved(false);
          setElapsedSec(result.duration);
          setStatusMessage(`${t.savedStatus} (${formatDuration(result.duration)})`);
        } else {
          setStatusMessage(t.noAudioStatus);
        }
      })();
    } else {
      setStatusMessage(t.stoppedStatus);
    }
  }, [activePreset.id, cancelAllPlayback, t.noAudioStatus, t.savedStatus, t.stoppedStatus]);

  const handleStartRecord = useCallback(async (fromModal = false) => {
    if (isRecording) return;
    cancelAllPlayback();
    setMicError('');
    setIsRetryingMic(true);
    try {
      const session = await startDualRecorderSession({
        noiseSuppression: settings.noiseSuppression,
        monitorMic: settings.monitorMic,
      });
      setMicModalOpen(false);
      setMicRetryCount(0);
      setMicDiagnostic('');
      recorderRef.current = session;
      accumulatedMsRef.current = 0;
      segmentStartMsRef.current = Date.now();
      setIsPaused(false);
      setIsRecording(true);
      setElapsedSec(0);
      setStatusMessage(t.recordingStatus);

      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => {
        if (!recorderRef.current || recorderRef.current.isPaused()) return;
        const totalMs = accumulatedMsRef.current + (Date.now() - segmentStartMsRef.current);
        setElapsedSec(totalMs / 1000);
      }, 150);

      if (checkpointTimerRef.current) window.clearInterval(checkpointTimerRef.current);
      checkpointTimerRef.current = window.setInterval(() => {
        const s = recorderRef.current;
        if (!s || s.isPaused()) return;
        const snap = s.getSnapshot();
        if (snap) {
          void saveDraftRecording(
            {
              name: buildTimestampedTakeName(Date.now()),
              duration: snap.duration,
              createdAt: Date.now(),
              mimeType: snap.mimeType,
              arrayBuffer: snap.arrayBuffer,
              presetId: activePreset.id,
              waveform: snap.waveform,
            },
            activeOwnerKeyRef.current,
          );
        }
      }, 10_000);
    } catch (err) {
      const permState = await queryMicPermissionState();
      const info = classifyMicError(err, {
        isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : true,
        hasMediaDevices:
          typeof navigator !== 'undefined' &&
          Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
        permissionState: permState,
        inAppBrowser: isInAppBrowser(),
        inIframe: isRunningInIframe(),
      });
      setMicError('');
      setMicIssueReason(info.reason);
      setMicDiagnostic(formatMicDiagnostic(info, permState));
      if (fromModal) {
        setMicRetryCount((prev) => prev + 1);
        setMicLastRetryId(Date.now());
      } else {
        setMicRetryCount(0);
      }
      setMicModalOpen(true);
      setStatusMessage(t.readyStatus);
    } finally {
      setIsRetryingMic(false);
    }
  }, [activePreset.id, cancelAllPlayback, isRecording, settings.monitorMic, settings.noiseSuppression, t.readyStatus, t.recordingStatus]);

  // Keep mic permission popup in sync if the user grants permission in browser/OS settings.
  useEffect(() => {
    if (!micModalOpen) return;
    let active = true;
    let permStatus: PermissionStatus | null = null;
    const onPermChange = () => {
      if (active && permStatus?.state === 'granted') {
        setMicModalOpen(false);
        setMicError('');
      }
    };
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((status) => {
        if (!active) return;
        permStatus = status;
        if (status.state === 'granted') {
          setMicModalOpen(false);
          setMicError('');
        }
        status.addEventListener?.('change', onPermChange);
      })
      .catch(() => {});
    return () => {
      active = false;
      permStatus?.removeEventListener?.('change', onPermChange);
    };
  }, [micModalOpen]);

  const handleTogglePauseRecord = useCallback(() => {
    const session = recorderRef.current;
    if (!isRecording || !session) return;
    if (session.isPaused()) {
      session.resume();
      segmentStartMsRef.current = Date.now();
      setIsPaused(false);
      setStatusMessage(t.recordingStatus);
    } else {
      accumulatedMsRef.current += Math.max(0, Date.now() - segmentStartMsRef.current);
      session.pause();
      setIsPaused(true);
      setElapsedSec(accumulatedMsRef.current / 1000);
      setStatusMessage(t.pausedStatus);
    }
  }, [isRecording, t.pausedStatus, t.recordingStatus]);

  const handleFinishSplash = useCallback(() => {
    try {
      window.localStorage.setItem(SPLASH_SEEN_VERSION_KEY, APP_VERSION);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    setShowSplash(false);
  }, []);

  const handleOpenWelcome = useCallback(() => {
    if (isRecording) {
      notify(t.toastStopRecForWelcome, 'warn');
      return;
    }
    cancelAllPlayback();
    setShowSplash(true);
  }, [cancelAllPlayback, isRecording, notify, t.toastStopRecForWelcome]);

  const handleStarTake = useCallback(async () => {
    if (!currentTake) return;
    const owner = activeOwnerKeyRef.current;
    const saved = await persistRecording(currentTake, owner);
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      void syncRecordingMetaToCloud(firebaseUser.uid, {
        id: saved.id,
        name: saved.name,
        duration: saved.duration,
        mimeType: saved.mimeType,
        presetId: saved.presetId || 'basic_echo',
      }).catch(() => {});
    }
    setRecordings((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
    setCurrentTake(saved);
    setTakeSaved(true);
    notify(t.toastSavedRec, 'ok');
  }, [currentTake, firebaseUser, notify, t.toastSavedRec]);

  const handleSeekPlayback = useCallback((offsetSec: number) => {
    seekActivePlayback(offsetSec);
  }, []);

  const handlePlayRecording = useCallback(
    async (
      rec: RecordingItem,
      preset: PresetItem,
      mode: 'original' | 'effect',
      startOffsetSec = 0,
    ) => {
      if (mode === 'effect' && !isPresetUnlockedForPlan(preset, activePlan, isAdmin)) {
        const minPlan = getMinimumPlanForPreset(preset.id);
        notify(`${preset.name} requires ${getPlanMeta(minPlan).label} plan`, 'warn');
        handleNavigate('plans');
        return;
      }
      cancelAllPlayback();
      const reqId = ++playRequestIdRef.current;
      try {
        const key = `${rec.id}_${mode}`;
        setPlayingKey(key);
        setStatusMessage(
          mode === 'original' ? `Playing Original — ${rec.name}` : `Playing ${preset.name}`,
        );
        const { buffer: rendered, fromCache } = await getOrRenderLiveBuffer(
          rec,
          preset,
          settings,
          permissions,
          mode,
        );
        if (playRequestIdRef.current !== reqId) return;
        if (!fromCache) {
          setCacheVersion((v) => v + 1);
        }
        const started = playAudioBufferLive(
          rendered,
          () => {
            if (playRequestIdRef.current !== reqId) return;
            setPlayingKey((prev) => (prev === key ? null : prev));
            setStatusMessage('Ready');
          },
          startOffsetSec,
        );
        if (!started) {
          throw new Error('Could not start audio playback.');
        }
      } catch (err) {
        if (playRequestIdRef.current !== reqId) return;
        setPlayingKey(null);
        notify(err instanceof Error ? err.message : 'Playback failed', 'err');
      }
    },
    [activePlan, cancelAllPlayback, handleNavigate, isAdmin, notify, permissions, settings],
  );

  const handleReplayTake = useCallback(() => {
    if (!currentTake) return;
    const mode = activePreset.id === 'original' ? 'original' : 'effect';
    void handlePlayRecording(currentTake, activePreset, mode);
  }, [activePreset, currentTake, handlePlayRecording]);

  const handleDownloadRecording = useCallback(
    async (
      rec: RecordingItem,
      preset: PresetItem,
      format: ExportFormat,
      mode: 'original' | 'effect',
    ): Promise<boolean> => {
      if (mode === 'effect' && !isPresetUnlockedForPlan(preset, activePlan, isAdmin)) {
        notify(`${preset.name} is locked — choose an unlocked preset`, 'warn');
        return false;
      }
      if (!isAdmin && !sessionUser && !branding.featureFlags.guestDownloadEnabled) {
        notify('Guest downloads are currently disabled. Please sign in.', 'warn');
        setAuthModalOpen(true);
        return false;
      }
      const key = `${rec.id}_${mode}_${format}`;
      setDownloadingKey(key);
      try {
        const result = await renderExportResult(
          rec,
          preset,
          settings,
          permissions,
          format,
          mode,
        );
        triggerSafeDownload(result.blob, result.filename);
        URL.revokeObjectURL(result.url);
        setCacheVersion((v) => v + 1);
        notify(`${t.toastDownloaded} ${result.filename}`, 'ok');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Export failed', 'err');
        return false;
      } finally {
        setDownloadingKey(null);
      }
    },
    [activePlan, branding.featureFlags.guestDownloadEnabled, isAdmin, notify, permissions, sessionUser, settings, t.toastDownloaded],
  );

  const handleLoadDemo = useCallback(async () => {
    const owner = activeOwnerKeyRef.current;
    const demo = await createDemoRecordingItem();
    const owned = await persistRecording(demo, owner);
    setRecordings((prev) => [owned, ...prev.filter((r) => r.id !== owned.id)]);
    setCurrentTake(owned);
    setTakeSaved(true);
    setElapsedSec(owned.duration);
    setStatusMessage(t.demoReadyStatus);
    notify(t.toastDemoLoaded, 'ok');
  }, [notify, t.demoReadyStatus, t.toastDemoLoaded]);

  const handleImportFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!isAdmin && !branding.featureFlags.uploadEnabled) {
        notify('Audio upload is currently disabled by Admin.', 'warn');
        return;
      }
      if (file.size === 0) {
        notify('Selected audio file is empty. Please choose another file.', 'err');
        return;
      }
      const lowerName = file.name.toLowerCase();
      const inferredMime =
        file.type ||
        (lowerName.endsWith('.wav')
          ? 'audio/wav'
          : lowerName.endsWith('.m4a')
            ? 'audio/mp4'
            : lowerName.endsWith('.mp4')
              ? 'video/mp4'
              : lowerName.endsWith('.ogg')
                ? 'audio/ogg'
                : lowerName.endsWith('.webm')
                  ? 'audio/webm'
                  : lowerName.endsWith('.flac')
                    ? 'audio/flac'
                    : 'audio/mpeg');
      try {
        cancelAllPlayback();
        const owner = activeOwnerKeyRef.current;
        const arrBuf = await file.arrayBuffer();
        const decoded = await decodeArrayBufferToAudioBuffer(arrBuf, inferredMime, true);
        const waveform = extractWaveformFromAudioBuffer(decoded, 48);
        const rec: RecordingItem = {
          id: `imp_${Date.now()}`,
          name: sanitizeFilename(file.name.replace(/\.[^/.]+$/, '')) || 'Imported_Audio',
          duration: Math.max(0.5, decoded.duration),
          createdAt: Date.now(),
          mimeType: inferredMime,
          arrayBuffer: arrBuf,
          presetId: activePreset.id === 'original' ? 'basic_echo' : activePreset.id,
          waveform,
          ownerKey: owner,
        };
        const owned = await persistRecording(rec, owner);
        if (firebaseUser?.uid && firebaseUser.emailVerified) {
          void syncRecordingMetaToCloud(firebaseUser.uid, {
            id: owned.id,
            name: owned.name,
            duration: owned.duration,
            mimeType: owned.mimeType,
            presetId: owned.presetId || 'basic_echo',
          }).catch(() => {});
        }
        // Guarantee complete silence after upload: never auto-play on import.
        cancelAllPlayback();
        if (activeOwnerKeyRef.current === owner) {
          setRecordings((prev) => [owned, ...prev]);
          setScreen('recordings');
        }
        notify(`Imported ${file.name} — tap Play to listen or download.`, 'ok');
      } catch {
        notify('Could not read audio from that file. Try MP3, WAV, M4A, OGG, or MP4 with audio.', 'err');
      }
    },
    [activePreset.id, branding.featureFlags.uploadEnabled, cancelAllPlayback, firebaseUser, isAdmin, notify],
  );

  const handleDeleteRecording = useCallback(
    async (id: string) => {
      const owner = activeOwnerKeyRef.current;
      if (playingKey?.startsWith(`${id}_`)) {
        cancelAllPlayback();
      }
      await removeRecording(id, owner);
      void deleteCachedExportsForRecording(id, owner);
      setCacheVersion((v) => v + 1);
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void deleteRecordingMetaFromCloud(firebaseUser.uid, id).catch(() => {});
      }
      setRecordings((prev) => prev.filter((r) => r.id !== id));
      if (currentTake?.id === id) {
        setCurrentTake(null);
        setTakeSaved(false);
      }
      notify(t.toastDeleted, 'warn');
    },
    [cancelAllPlayback, currentTake?.id, firebaseUser, notify, playingKey, t.toastDeleted],
  );

  const handleConfirmRename = useCallback(async () => {
    if (!renameTarget) return;
    const nextName = renameValue.trim();
    if (!nextName) return;
    const owner = activeOwnerKeyRef.current;
    const updated: RecordingItem = { ...renameTarget, name: nextName, ownerKey: owner };
    const saved = await persistRecording(updated, owner);
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      void syncRecordingMetaToCloud(firebaseUser.uid, {
        id: saved.id,
        name: saved.name,
        duration: saved.duration,
        mimeType: saved.mimeType,
        presetId: saved.presetId || 'basic_echo',
      }).catch(() => {});
    }
    setRecordings((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
    setRenameTarget(null);
    setRenameValue('');
    notify(t.toastRenamed, 'ok');
  }, [firebaseUser, notify, renameTarget, renameValue, t.toastRenamed]);

  const handleCopy = useCallback(
    (text: string, label: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      notify(label, 'ok');
    },
    [notify],
  );

  const persistUsers = useCallback((nextUsers: UserRecord[]) => {
    setUsers(nextUsers);
    saveJson(STORAGE_KEYS.users, nextUsers);
  }, []);

  const persistGrants = useCallback((nextGrants: Record<string, GrantRecord>) => {
    setGrants(nextGrants);
    saveJson(STORAGE_KEYS.grants, nextGrants);
  }, []);

  const handleConnectGmail = useCallback(
    (rawEmail: string, displayName = '', provider = 'gmail') => {
      const email = rawEmail.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        notify('Enter a valid Gmail address', 'warn');
        return;
      }
      if (firebaseUser?.email && firebaseUser.email.toLowerCase() !== email) {
        void signOutFirebase().catch(() => {});
        setFirebaseUser(null);
        setWorkspaceToken(null);
      }
      if (sessionUser?.gmail && sessionUser.gmail.toLowerCase() !== email) {
        setIsAdmin(false);
        setAdminPopoverOpen(false);
      }
      let existing = users.find((u) => u.gmail.toLowerCase() === email);
      if (!existing) {
        const handle = email.split('@')[0];
        existing = {
          name: displayName.trim() || handle,
          gmail: email,
          username: handle,
          provider,
          plan: grants[email]?.plan || 'free',
          echoAllowed: grants[email]?.echoAllowed ?? true,
          mp3Allowed: grants[email]?.mp3Allowed ?? true,
          otpResets: 0,
          createdAt: Date.now(),
        };
        persistUsers([...users, existing]);
      }
      const nextSession: SessionUser = {
        name: existing.name,
        gmail: existing.gmail,
        username: existing.username,
        provider: existing.provider,
        photoUrl: existing.photoUrl,
      };
      setSessionUser(nextSession);
      setLastGmailState(existing.gmail);
      setLastGmail(existing.gmail);
      saveJson(STORAGE_KEYS.session, nextSession);
      setAuthModalOpen(false);
      notify(`Signed in as ${existing.gmail}`, 'ok');
    },
    [firebaseUser?.email, grants, notify, persistUsers, sessionUser?.gmail, users],
  );

  const handleLogin = useCallback(
    (ident: string, password: string): boolean => {
      const q = ident.trim().toLowerCase();
      const user = users.find(
        (u) =>
          u.gmail.toLowerCase() === q ||
          (u.username || '').toLowerCase() === q,
      );
      if (!user || (user.password && user.password !== password)) {
        notify('Invalid credentials', 'err');
        return false;
      }
      if (firebaseUser?.email && firebaseUser.email.toLowerCase() !== user.gmail.toLowerCase()) {
        void signOutFirebase().catch(() => {});
        setFirebaseUser(null);
        setWorkspaceToken(null);
      }
      if (sessionUser?.gmail && sessionUser.gmail.toLowerCase() !== user.gmail.toLowerCase()) {
        setIsAdmin(false);
        setAdminPopoverOpen(false);
      }
      const nextSession: SessionUser = {
        name: user.name,
        gmail: user.gmail,
        username: user.username,
        provider: user.provider,
        photoUrl: user.photoUrl,
      };
      setSessionUser(nextSession);
      setLastGmailState(user.gmail);
      setLastGmail(user.gmail);
      saveJson(STORAGE_KEYS.session, nextSession);
      notify(`Signed in as ${user.gmail}`, 'ok');
      return true;
    },
    [firebaseUser?.email, notify, sessionUser?.gmail, users],
  );

  const handleRegister = useCallback(
    (payload: {
      name: string;
      gmail: string;
      mobile: string;
      username: string;
      password: string;
    }): boolean => {
      const gmail = payload.gmail.trim().toLowerCase();
      if (!gmail.includes('@') || payload.password.length < 4) {
        notify('Provide a valid Gmail and password (4+ chars)', 'warn');
        return false;
      }
      if (firebaseUser?.email && firebaseUser.email.toLowerCase() !== gmail) {
        void signOutFirebase().catch(() => {});
        setFirebaseUser(null);
        setWorkspaceToken(null);
      }
      if (sessionUser?.gmail && sessionUser.gmail.toLowerCase() !== gmail) {
        setIsAdmin(false);
        setAdminPopoverOpen(false);
      }
      const newUser: UserRecord = {
        name: payload.name.trim() || gmail.split('@')[0],
        gmail,
        mobile: payload.mobile.trim(),
        username: payload.username.trim() || gmail.split('@')[0],
        password: payload.password,
        provider: 'local',
        plan: grants[gmail]?.plan || 'free',
        echoAllowed: true,
        mp3Allowed: true,
        otpResets: 0,
        createdAt: Date.now(),
      };
      persistUsers([...users.filter((u) => u.gmail.toLowerCase() !== gmail), newUser]);
      const nextSession: SessionUser = {
        name: newUser.name,
        gmail: newUser.gmail,
        username: newUser.username,
        provider: newUser.provider,
      };
      setSessionUser(nextSession);
      setLastGmailState(gmail);
      setLastGmail(gmail);
      saveJson(STORAGE_KEYS.session, nextSession);
      notify(`Account created (${gmail}) — 5/${ALL_PRESETS.length} presets unlocked`, 'ok');
      return true;
    },
    [firebaseUser?.email, grants, notify, persistUsers, sessionUser?.gmail, users],
  );

  const handleConsumeOtpReset = useCallback(
    (gmail: string, newPassword: string): boolean => {
      const user = users.find((u) => u.gmail.toLowerCase() === gmail.toLowerCase());
      if (!user || (user.otpResets || 0) >= 2) return false;
      const nextUsers = users.map((u) =>
        u.gmail.toLowerCase() === gmail.toLowerCase()
          ? { ...u, password: newPassword, otpResets: (u.otpResets || 0) + 1 }
          : u,
      );
      persistUsers(nextUsers);
      notify('Password updated via OTP', 'ok');
      return true;
    },
    [notify, persistUsers, users],
  );

  const handleSignOut = useCallback(() => {
    cancelAllPlayback();
    void signOutFirebase().catch(() => {});
    setFirebaseUser(null);
    setWorkspaceToken(null);
    setSessionUser(null);
    setLastGmailState('');
    setLastGmail('');
    setIsAdmin(false);
    setAdminPopoverOpen(false);
    saveJson(STORAGE_KEYS.session, null);
    notify(`Signed out to Guest (2/${ALL_PRESETS.length} presets)`, 'warn');
  }, [cancelAllPlayback, notify]);

  const finalizeGoogleSignIn = useCallback(
    async (user: User, accessToken: string | null) => {
      setFirebaseUser(user);
      setWorkspaceToken(accessToken);
      const email = (user.email || '').trim().toLowerCase();
      if (!email) return;
      const displayName = user.displayName || email.split('@')[0];
      const existing = users.find((u) => u.gmail.toLowerCase() === email);
      let resolvedPlan: PlanType = existing?.plan || grants[email]?.plan || 'free';
      try {
        await syncUserProfileToCloud(user);
        const remoteGrant = await loadUserGrantFromCloud(email);
        if (remoteGrant) {
          resolvedPlan = remoteGrant.plan;
          persistGrants({
            ...grants,
            [email]: {
              plan: remoteGrant.plan,
              echoAllowed: remoteGrant.echoAllowed,
              mp3Allowed: remoteGrant.mp3Allowed,
              voiceChangersAllowed: remoteGrant.voiceChangersAllowed,
              updatedAt: Date.now(),
            },
          });
        }
      } catch {
        // Keep working smoothly with local state if cloud lookup fails temporarily
      }
      if (!existing) {
        persistUsers([
          ...users,
          {
            name: displayName,
            gmail: email,
            username: email.split('@')[0],
            provider: 'google',
            plan: resolvedPlan,
            echoAllowed: true,
            mp3Allowed: true,
            voiceChangersAllowed: true,
            otpResets: 0,
            createdAt: Date.now(),
            photoUrl: user.photoURL || undefined,
          },
        ]);
      }
      const nextSession: SessionUser = {
        name: displayName,
        gmail: email,
        username: email.split('@')[0],
        provider: 'google',
        photoUrl: user.photoURL || undefined,
      };
      if (sessionUser?.gmail && sessionUser.gmail.toLowerCase() !== email) {
        setIsAdmin(false);
        setAdminPopoverOpen(false);
      }
      setSessionUser(nextSession);
      setLastGmailState(email);
      setLastGmail(email);
      saveJson(STORAGE_KEYS.session, nextSession);
      setAuthModalOpen(false);
      notify(`Connected with Google as ${email}`, 'ok');
    },
    [grants, notify, persistGrants, persistUsers, sessionUser?.gmail, users],
  );

  const formatGoogleAuthError = useCallback((err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err || '');
    const lower = msg.toLowerCase();
    if (lower.includes('access_denied') || lower.includes('verification') || lower.includes('tester')) {
      return 'Google OAuth app is still in Testing mode — use Gmail Login below for instant access, or publish OAuth Consent Screen in Google Cloud Console.';
    }
    if (lower.includes('popup-blocked') || lower.includes('popup')) {
      return 'Sign-in popup was blocked. Allow pop-ups or use Gmail Login below.';
    }
    if (lower.includes('unauthorized-domain')) {
      return 'This domain is not yet authorized in Firebase Auth. Use Gmail Login below or add the domain in Firebase Console.';
    }
    return msg || 'Google sign-in was cancelled. You can also sign in with your Gmail below.';
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setIsGoogleSigningIn(true);
    try {
      const result = await signInWithGooglePopup();
      await finalizeGoogleSignIn(result.user, null);
    } catch (err) {
      notify(formatGoogleAuthError(err), 'warn');
    } finally {
      setIsGoogleSigningIn(false);
    }
  }, [finalizeGoogleSignIn, formatGoogleAuthError, notify]);

  const handleConnectWorkspaceGoogle = useCallback(async () => {
    setIsGoogleSigningIn(true);
    try {
      const result = await connectWorkspaceWithGooglePopup();
      await finalizeGoogleSignIn(result.user, result.accessToken);
    } catch (err) {
      notify(formatGoogleAuthError(err), 'warn');
    } finally {
      setIsGoogleSigningIn(false);
    }
  }, [finalizeGoogleSignIn, formatGoogleAuthError, notify]);

  const handleImportDriveBlob = useCallback(
    async (blob: Blob, filename: string, mimeType: string) => {
      try {
        cancelAllPlayback();
        const owner = activeOwnerKeyRef.current;
        const arrBuf = await blob.arrayBuffer();
        const lowerName = filename.toLowerCase();
        const inferredMime =
          mimeType && mimeType !== 'application/octet-stream'
            ? mimeType
            : lowerName.endsWith('.wav')
              ? 'audio/wav'
              : lowerName.endsWith('.mp4')
                ? 'video/mp4'
                : lowerName.endsWith('.m4a')
                  ? 'audio/mp4'
                  : lowerName.endsWith('.ogg')
                    ? 'audio/ogg'
                    : 'audio/mpeg';
        const decoded = await decodeArrayBufferToAudioBuffer(arrBuf, inferredMime, true);
        const waveform = extractWaveformFromAudioBuffer(decoded, 48);
        const rec: RecordingItem = {
          id: `imp_${Date.now()}`,
          name: sanitizeFilename(filename.replace(/\.[^/.]+$/, '')) || 'Drive_Audio',
          duration: Math.max(0.5, decoded.duration),
          createdAt: Date.now(),
          mimeType: inferredMime,
          arrayBuffer: arrBuf,
          presetId: activePreset.id === 'original' ? 'basic_echo' : activePreset.id,
          waveform,
          ownerKey: owner,
        };
        const owned = await persistRecording(rec, owner);
        if (firebaseUser?.uid && firebaseUser.emailVerified) {
          void syncRecordingMetaToCloud(firebaseUser.uid, {
            id: owned.id,
            name: owned.name,
            duration: owned.duration,
            mimeType: owned.mimeType,
            presetId: owned.presetId || 'basic_echo',
          }).catch(() => {});
        }
        cancelAllPlayback();
        if (activeOwnerKeyRef.current === owner) {
          setRecordings((prev) => [owned, ...prev]);
          setCloudModalOpen(false);
          setScreen('recordings');
        }
        notify(`Imported "${filename}" from Drive — tap Play to listen.`, 'ok');
      } catch {
        notify('Could not read audio from that Google Drive file.', 'err');
      }
    },
    [activePreset.id, cancelAllPlayback, firebaseUser, notify],
  );

  const handleTokenExpired = useCallback(() => {
    clearWorkspaceAccessToken();
    setWorkspaceToken(null);
    notify('Google session expired. Please sign in with Google again.', 'warn');
  }, [notify]);

  const handleUpdateUserPhoto = useCallback(
    (photoUrl: string | undefined) => {
      if (!sessionUser?.gmail) return;
      const key = sessionUser.gmail.toLowerCase();
      const nextSession: SessionUser = { ...sessionUser, photoUrl };
      setSessionUser(nextSession);
      saveJson(STORAGE_KEYS.session, nextSession);
      persistUsers(
        users.map((u) =>
          u.gmail.toLowerCase() === key ? { ...u, photoUrl } : u,
        ),
      );
      notify(photoUrl ? 'Profile photo updated' : 'Profile photo removed', 'ok');
    },
    [notify, persistUsers, sessionUser, users],
  );

  const handleRecoverDraft = useCallback(async () => {
    if (!recoverableDraft) return;
    const owner = activeOwnerKeyRef.current;
    const savedId = `rec_${Date.now()}`;
    const recovered: RecordingItem = {
      ...recoverableDraft,
      id: savedId,
      name: buildTimestampedTakeName(recoverableDraft.createdAt || Date.now()),
      ownerKey: owner,
    };
    const saved = await persistRecording(recovered, owner);
    await clearDraftRecording(owner);
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      void syncRecordingMetaToCloud(firebaseUser.uid, {
        id: saved.id,
        name: saved.name,
        duration: saved.duration,
        mimeType: saved.mimeType,
        presetId: saved.presetId || 'basic_echo',
      }).catch(() => {});
    }
    setRecordings((prev) => [saved, ...prev]);
    setCurrentTake(saved);
    setTakeSaved(true);
    setRecoverableDraft(null);
    notify('Recovered interrupted recording!', 'ok');
  }, [firebaseUser, notify, recoverableDraft]);

  const handleDiscardDraft = useCallback(async () => {
    await clearDraftRecording(activeOwnerKeyRef.current);
    setRecoverableDraft(null);
  }, []);

  const handleGrantPlan = useCallback(
    (rawEmail: string, plan: PlanType) => {
      const email = rawEmail.trim().toLowerCase();
      if (!email.includes('@')) {
        notify('Enter a valid Gmail address', 'warn');
        return;
      }
      const nextGrants: Record<string, GrantRecord> = {
        ...grants,
        [email]: {
          plan,
          echoAllowed: grants[email]?.echoAllowed ?? true,
          mp3Allowed: grants[email]?.mp3Allowed ?? true,
          updatedAt: Date.now(),
        },
      };
      persistGrants(nextGrants);

      const exists = users.some((u) => u.gmail.toLowerCase() === email);
      if (!exists) {
        persistUsers([
          ...users,
          {
            name: email.split('@')[0],
            gmail: email,
            username: email.split('@')[0],
            provider: 'admin_grant',
            plan,
            echoAllowed: true,
            mp3Allowed: true,
            otpResets: 0,
            createdAt: Date.now(),
          },
        ]);
      } else {
        persistUsers(
          users.map((u) =>
            u.gmail.toLowerCase() === email ? { ...u, plan } : u,
          ),
        );
      }
      notify(`Updated ${email} to ${plan.toUpperCase()}`, 'ok');
    },
    [grants, notify, persistGrants, persistUsers, users],
  );

  const handleToggleUserPerm = useCallback(
    (email: string, key: 'echoAllowed' | 'mp3Allowed' | 'voiceChangersAllowed') => {
      const existing = grants[email];
      const user = users.find((u) => u.gmail.toLowerCase() === email);
      const currentVal = existing?.[key] ?? user?.[key] ?? true;
      const nextVal = !currentVal;
      persistGrants({
        ...grants,
        [email]: {
          plan: existing?.plan || user?.plan || 'free',
          echoAllowed: key === 'echoAllowed' ? nextVal : existing?.echoAllowed ?? user?.echoAllowed ?? true,
          mp3Allowed: key === 'mp3Allowed' ? nextVal : existing?.mp3Allowed ?? user?.mp3Allowed ?? true,
          voiceChangersAllowed:
            key === 'voiceChangersAllowed'
              ? nextVal
              : existing?.voiceChangersAllowed ?? user?.voiceChangersAllowed ?? true,
          updatedAt: Date.now(),
        },
      });
      persistUsers(
        users.map((u) =>
          u.gmail.toLowerCase() === email ? { ...u, [key]: nextVal } : u,
        ),
      );
      notify(`Updated permission for ${email}`, 'ok');
    },
    [grants, notify, persistGrants, persistUsers, users],
  );

  const handleRevokeGrant = useCallback(
    (email: string) => {
      const key = email.trim().toLowerCase();
      const nextGrants = { ...grants };
      delete nextGrants[key];
      persistGrants(nextGrants);
      persistUsers(
        users.map((u) => (u.gmail.toLowerCase() === key ? { ...u, plan: 'free' } : u)),
      );
      notify(`Revoked grant for ${key}`, 'warn');
    },
    [grants, notify, persistGrants, persistUsers, users],
  );

  const handleRefreshAdminData = useCallback(() => {
    const freshUsers = loadUsers();
    const freshGrants = loadGrants();
    let reconciledCount = 0;
    const syncedUsers = freshUsers.map((u) => {
      const key = u.gmail.toLowerCase();
      const grant = freshGrants[key];
      if (grant && u.plan !== grant.plan) {
        reconciledCount += 1;
        return { ...u, plan: grant.plan };
      }
      return u;
    });
    persistUsers(syncedUsers);
    setGrants(freshGrants);
    setFeedbackMessages(loadFeedbackMessages());
    setBackupSnapshots(loadBackupSnapshots());
    void loadAllRecordings(activeOwnerKeyRef.current).then((items) => {
      setRecordings(items);
      notify(
        reconciledCount > 0
          ? `Refreshed & synced ${reconciledCount} plan(s) (${items.length} recs)`
          : `Refreshed: ${syncedUsers.length} users · ${Object.keys(freshGrants).length} grants · ${items.length} recs`,
        'ok',
      );
    });
  }, [notify, persistUsers]);

  const handleRepairStudioDefaults = useCallback(() => {
    setSettings((prev) => {
      const repaired: AppSettings = { ...DEFAULT_SETTINGS, language: prev.language };
      saveSettings(repaired, activeOwnerKeyRef.current);
      return repaired;
    });
    setBranding((prev) => {
      const repaired: BrandingConfig = {
        ...prev,
        featureFlags: { ...DEFAULT_FEATURE_FLAGS },
      };
      saveJson(STORAGE_KEYS.branding, repaired);
      return repaired;
    });
    notify('Studio audio & switch defaults repaired safely (data preserved)', 'ok');
  }, [notify]);

  const handleLockedPreset = useCallback(
    (preset: PresetItem) => {
      const minPlan = getMinimumPlanForPreset(preset.id);
      const meta = getPlanMeta(minPlan);
      notify(`${preset.name} requires ${meta.label} (${meta.percentage}%)`, 'warn');
      setPresetModalOpen(true);
    },
    [notify],
  );

  // Feedback, Star Reviews & Support Chat handlers
  const handleSubmitFeedback = useCallback(
    (params: {
      senderName: string;
      senderEmail?: string;
      category: FeedbackCategory;
      rating: number;
      text: string;
    }) => {
      const entry: FeedbackMessage = {
        ...buildFeedbackEntry({
          ...params,
          language: settings.language,
        }),
        ownerKey: activeOwnerKeyRef.current,
      };
      setFeedbackMessages((prev) => {
        const next = [entry, ...prev];
        saveFeedbackMessages(next);
        return next;
      });
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void submitFeedbackToCloud(firebaseUser.uid, entry).catch(() => {});
      }
      notify('Sent to Admin! Official reply added.', 'ok');
    },
    [firebaseUser, notify, settings.language],
  );

  const handleAdminReplyFeedback = useCallback(
    (id: string, replyText: string) => {
      const clean = replyText.trim();
      if (!clean) return;
      setFeedbackMessages((prev) => {
        const next = prev.map((m) =>
          m.id === id ? { ...m, adminReply: clean, adminRepliedAt: Date.now() } : m,
        );
        saveFeedbackMessages(next);
        return next;
      });
      notify('Admin reply saved & shown in chat', 'ok');
    },
    [notify],
  );

  const handleToggleResolveFeedback = useCallback((id: string) => {
    setFeedbackMessages((prev) => {
      const next = prev.map((m) =>
        m.id === id ? { ...m, resolved: !m.resolved } : m,
      );
      saveFeedbackMessages(next);
      return next;
    });
  }, []);

  const handleDeleteFeedback = useCallback(
    (id: string) => {
      setFeedbackMessages((prev) => {
        const next = prev.filter((m) => m.id !== id);
        saveFeedbackMessages(next);
        return next;
      });
      notify('Message removed', 'warn');
    },
    [notify],
  );

  // Backup ZIP & Auto-Snapshot handlers
  const buildCurrentBackup = useCallback(
    (): FullBackupData =>
      buildBackupPayload({
        settings,
        branding,
        users,
        grants,
        feedback: feedbackMessages,
        recordings,
      }),
    [branding, feedbackMessages, grants, recordings, settings, users],
  );

  const handleSaveSnapshotNow = useCallback(() => {
    const snap = createSnapshotMeta(buildCurrentBackup(), 'Manual snapshot');
    setBackupSnapshots((prev) => appendBackupSnapshot(prev, snap));
    notify('Backup snapshot saved safely', 'ok');
  }, [buildCurrentBackup, notify]);

  const handleDownloadBackupJson = useCallback(() => {
    const payload = buildCurrentBackup();
    const { blob, filename } = buildDataBackupJsonBlob(payload);
    triggerSafeDownload(blob, filename);
    const snap = createSnapshotMeta(payload, 'JSON Backup');
    setBackupSnapshots((prev) => appendBackupSnapshot(prev, snap));
    notify(`Downloaded ${filename}`, 'ok');
  }, [buildCurrentBackup, notify]);

  const handleSaveBackupToDrive = useCallback(async () => {
    if (!workspaceToken) {
      setCloudModalOpen(true);
      notify('Sign in with Google to save backups to Google Drive.', 'warn');
      return;
    }
    try {
      const payload = buildCurrentBackup();
      const { blob, filename } = buildDataBackupJsonBlob(payload);
      await uploadFileToDrive(workspaceToken, {
        blob,
        filename,
        mimeType: 'application/json',
        useAppFolder: true,
      });
      notify(`Saved ${filename} to Google Drive`, 'ok');
    } catch (err) {
      if (err instanceof WorkspaceAuthError) handleTokenExpired();
      notify(err instanceof Error ? err.message : 'Google Drive backup failed', 'err');
    }
  }, [buildCurrentBackup, handleTokenExpired, notify, workspaceToken]);

  const handleSaveExportToDrive = useCallback(
    async (result: RenderedExportResult) => {
      if (!workspaceToken) {
        setCloudModalOpen(true);
        notify('Sign in with Google to save audio to Google Drive.', 'warn');
        return;
      }
      try {
        const created = await uploadFileToDrive(workspaceToken, {
          blob: result.blob,
          filename: result.filename,
          mimeType: result.mimeType,
          useAppFolder: true,
        });
        if (firebaseUser?.uid && firebaseUser.emailVerified && exportModalState.recording) {
          void syncRecordingMetaToCloud(firebaseUser.uid, {
            id: exportModalState.recording.id,
            name: exportModalState.recording.name,
            duration: exportModalState.recording.duration,
            mimeType: exportModalState.recording.mimeType,
            presetId: result.presetId,
            driveFileId: created.id,
          }).catch(() => {});
        }
        notify(`Saved "${result.filename}" to Google Drive`, 'ok');
      } catch (err) {
        if (err instanceof WorkspaceAuthError) handleTokenExpired();
        notify(err instanceof Error ? err.message : 'Drive upload failed', 'err');
      }
    },
    [exportModalState.recording, firebaseUser, handleTokenExpired, notify, workspaceToken],
  );

  const handleSendExportViaGmail = useCallback(
    async (result: RenderedExportResult, recipientEmail: string, caption: string) => {
      if (!workspaceToken) {
        setCloudModalOpen(true);
        notify('Sign in with Google to send recordings via Gmail.', 'warn');
        return;
      }
      try {
        await sendGmailMessage(workspaceToken, {
          to: recipientEmail,
          subject: `SRAIN ECHO: ${result.filename}`,
          body: `${caption}\n\nSent from SRAIN ECHO Voice Recorder & Echo Studio.`,
          attachment: {
            blob: result.blob,
            filename: result.filename,
            mimeType: result.mimeType,
          },
        });
        notify(`Sent "${result.filename}" via Gmail to ${recipientEmail}`, 'ok');
      } catch (err) {
        if (err instanceof WorkspaceAuthError) handleTokenExpired();
        notify(err instanceof Error ? err.message : 'Gmail send failed', 'err');
      }
    },
    [handleTokenExpired, notify, workspaceToken],
  );

  const handleQuickShareRecording = useCallback(
    async (
      rec: RecordingItem,
      preset: PresetItem,
      format: ExportFormat,
      channel: 'whatsapp' | 'gmail' | 'drive',
      recipientEmail?: string,
    ): Promise<boolean> => {
      const mode = preset.id === 'original' ? 'original' : 'effect';
      if (mode === 'effect' && !isPresetUnlockedForPlan(preset, activePlan, isAdmin)) {
        notify(`${preset.name} is locked — choose an unlocked preset`, 'warn');
        return false;
      }
      if ((channel === 'drive' || channel === 'gmail') && !workspaceToken) {
        setCloudModalOpen(true);
        notify(
          channel === 'drive'
            ? 'Sign in with Google to save audio to Google Drive.'
            : 'Sign in with Google to send audio via Gmail.',
          'warn',
        );
        return false;
      }
      try {
        const result = await renderExportResult(
          rec,
          preset,
          settings,
          permissions,
          format,
          mode,
        );
        setCacheVersion((v) => v + 1);
        if (channel === 'drive') {
          const created = await uploadFileToDrive(workspaceToken!, {
            blob: result.blob,
            filename: result.filename,
            mimeType: result.mimeType,
            useAppFolder: true,
          });
          if (firebaseUser?.uid && firebaseUser.emailVerified) {
            void syncRecordingMetaToCloud(firebaseUser.uid, {
              id: rec.id,
              name: rec.name,
              duration: rec.duration,
              mimeType: rec.mimeType,
              presetId: result.presetId,
              driveFileId: created.id,
            }).catch(() => {});
          }
          URL.revokeObjectURL(result.url);
          notify(`Saved "${result.filename}" to Google Drive`, 'ok');
          return true;
        }
        if (channel === 'gmail') {
          if (!recipientEmail || !recipientEmail.includes('@')) {
            URL.revokeObjectURL(result.url);
            notify('Enter a valid Gmail recipient address.', 'warn');
            return false;
          }
          await sendGmailMessage(workspaceToken!, {
            to: recipientEmail,
            subject: `SRAIN ECHO: ${result.filename}`,
            body: `Sharing "${rec.name}" (${preset.name}).\n\nSent from SRAIN ECHO Voice Recorder & Echo Studio.`,
            attachment: {
              blob: result.blob,
              filename: result.filename,
              mimeType: result.mimeType,
            },
          });
          URL.revokeObjectURL(result.url);
          notify(`Sent "${result.filename}" via Gmail to ${recipientEmail}`, 'ok');
          return true;
        }
        // WhatsApp: prefer native mobile file sharing; fall back to saving the audio file safely
        const file = new File([result.blob], result.filename, { type: result.mimeType });
        const nav = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
          await nav.share({
            files: [file],
            title: rec.name,
            text: `${rec.name} (${preset.name}) — SRAIN ECHO`,
          });
          URL.revokeObjectURL(result.url);
          notify(`Ready to share "${result.filename}" on WhatsApp`, 'ok');
          return true;
        }
        triggerSafeDownload(result.blob, result.filename);
        URL.revokeObjectURL(result.url);
        notify(`Saved "${result.filename}" — attach it in WhatsApp`, 'ok');
        return true;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return false;
        }
        if (err instanceof WorkspaceAuthError) handleTokenExpired();
        notify(err instanceof Error ? err.message : 'Share failed', 'err');
        return false;
      }
    },
    [activePlan, firebaseUser, handleTokenExpired, isAdmin, notify, permissions, settings, workspaceToken],
  );

  const handleSyncSettingsUp = useCallback(async () => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    await syncUserSettingsToCloud(firebaseUser.uid, settings);
    notify('Settings saved to cloud', 'ok');
  }, [firebaseUser, notify, settings]);

  const handlePullSettingsDown = useCallback(async () => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    const remote = await loadUserSettingsFromCloud(firebaseUser.uid);
    if (!remote) {
      notify('No cloud settings saved yet.', 'warn');
      return;
    }
    setSettings((prev) => {
      const next = { ...prev, ...remote };
      saveSettings(next, activeOwnerKeyRef.current);
      return next;
    });
    notify('Cloud settings restored', 'ok');
  }, [firebaseUser, notify]);

  const handleSyncRecordingsIndex = useCallback(async () => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    for (const rec of recordings.slice(0, 25)) {
      await syncRecordingMetaToCloud(firebaseUser.uid, {
        id: rec.id,
        name: rec.name,
        duration: rec.duration,
        mimeType: rec.mimeType,
        presetId: rec.presetId || 'basic_echo',
      });
    }
    notify(`Synced ${Math.min(25, recordings.length)} recording entries to cloud`, 'ok');
  }, [firebaseUser, notify, recordings]);

  const handleDownloadBackupZip = useCallback(
    async (includeAudio: boolean) => {
      try {
        const payload = buildCurrentBackup();
        const { blob, filename } = await buildFullBackupZipBlob({
          payload,
          recordings,
          includeAudio,
        });
        triggerSafeDownload(blob, filename);
        const snap = createSnapshotMeta(payload, includeAudio ? 'ZIP Backup (+audio)' : 'ZIP Backup');
        setBackupSnapshots((prev) => appendBackupSnapshot(prev, snap));
        notify(`Downloaded ${filename}`, 'ok');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'ZIP backup failed', 'err');
      }
    },
    [buildCurrentBackup, notify, recordings],
  );

  const handleDownloadSnapshotJson = useCallback(
    (snap: BackupSnapshotMeta) => {
      const blob = new Blob([snap.payloadJson], { type: 'application/json' });
      const dateTag = new Date(snap.createdAt).toISOString().slice(0, 10);
      triggerSafeDownload(blob, `SRAIN_ECHO_Snapshot_v${snap.version}_${dateTag}.json`);
      notify('Snapshot JSON downloaded', 'ok');
    },
    [notify],
  );

  const handleRestoreBackupData = useCallback(
    (payload: FullBackupData) => {
      setSettings(payload.settings);
      saveSettings(payload.settings, activeOwnerKeyRef.current);
      setBranding(payload.branding);
      saveJson(STORAGE_KEYS.branding, payload.branding);
      persistUsers(payload.users);
      persistGrants(payload.grants);
      setFeedbackMessages(payload.feedback);
      saveFeedbackMessages(payload.feedback);
      const snap = createSnapshotMeta(payload, 'Restored backup');
      setBackupSnapshots((prev) => appendBackupSnapshot(prev, snap));
      notify(`Restored backup v${payload.version} (${payload.users.length} users)`, 'ok');
    },
    [notify, persistGrants, persistUsers],
  );

  // Automatic local snapshot on data mutations (debounced 2s, skipped on initial mount)
  const autoSnapInitRef = useRef(false);
  useEffect(() => {
    if (!autoSnapInitRef.current) {
      autoSnapInitRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      const payload = buildBackupPayload({
        settings,
        branding,
        users,
        grants,
        feedback: feedbackMessages,
        recordings,
      });
      const snap = createSnapshotMeta(payload, 'Auto-save');
      setBackupSnapshots((prev) => appendBackupSnapshot(prev, snap));
    }, 2000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branding, feedbackMessages, grants, settings, users]);

  const visibleFeedbackMessages = useMemo(() => {
    if (isAdmin) return feedbackMessages;
    const activeEmail = (sessionUser?.gmail || firebaseUser?.email || '').trim().toLowerCase();
    return feedbackMessages.filter((msg) => {
      if (msg.ownerKey) return msg.ownerKey === activeOwnerKey;
      if (activeEmail && msg.senderEmail) {
        return msg.senderEmail.trim().toLowerCase() === activeEmail;
      }
      return false;
    });
  }, [activeOwnerKey, feedbackMessages, firebaseUser?.email, isAdmin, sessionUser?.gmail]);

  const ambientOn = settings.ambientShift && branding.featureFlags.ambientShiftEnabled;
  const uploadEnabled = isAdmin || branding.featureFlags.uploadEnabled;

  return (
    <div dir={langDir} className="min-h-screen relative text-[#f4f5f7] flex flex-col">
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 pointer-events-none srain-ambient-layer ${
          ambientOn ? 'srain-ambient-active' : ''
        }`}
      />
      <input
        ref={importInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac,.flac,.mp4,video/mp4"
        className="hidden"
        onChange={handleImportFile}
      />

      <Header
        screen={screen}
        onNavigate={handleNavigate}
        branding={branding}
        sessionUser={sessionUser}
        tier={tier}
        isAdmin={isAdmin}
        recordingCount={recordings.length}
        language={settings.language}
        onOpenPresets={() => {
          cancelAllPlayback();
          setPresetModalOpen(true);
        }}
        onOpenAuth={() => {
          cancelAllPlayback();
          setAuthModalOpen(true);
        }}
        onOpenAdmin={() => {
          cancelAllPlayback();
          setAdminModalOpen(true);
        }}
        onResetSettings={resetSettings}
        isAppInstalled={pwa.isInstalled}
        onInstallApp={handleInstallAction}
        isRecording={isRecording}
        isPaused={isPaused}
        onTogglePauseRecord={handleTogglePauseRecord}
        onOpenWelcome={handleOpenWelcome}
        activePlan={activePlan}
        adminPopoverOpen={adminPopoverOpen}
        onToggleAdminPopover={() => setAdminPopoverOpen((prev) => !prev)}
        onCloseAdminPopover={() => setAdminPopoverOpen(false)}
        onLockAdmin={() => {
          setIsAdmin(false);
          setAdminPopoverOpen(false);
          notify('Admin locked', 'warn');
        }}
        onOpenChat={() => {
          cancelAllPlayback();
          setChatModalOpen(true);
        }}
        feedbackCount={visibleFeedbackMessages.length}
        onImportClick={() => {
          cancelAllPlayback();
          importInputRef.current?.click();
        }}
        uploadEnabled={uploadEnabled}
        onOpenCloud={() => {
          cancelAllPlayback();
          setCloudModalOpen(true);
        }}
        cloudConnected={Boolean(firebaseUser && workspaceToken)}
      />

      <OfflineBadge isOnline={isOnline} language={settings.language} />

      {/* Interrupted Recording Recovery Banner */}
      {recoverableDraft && !isRecording && (
        <div
          role="status"
          className="bg-cyan-500/15 border-b border-cyan-400/40 px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-xs text-cyan-50"
        >
          <span className="font-semibold">
            Interrupted recording found ({formatDuration(recoverableDraft.duration)})
          </span>
          <button
            type="button"
            onClick={() => void handleRecoverDraft()}
            className="px-3 py-1 rounded-lg bg-cyan-400 text-[#071520] font-extrabold text-[11px]"
          >
            Recover Take
          </button>
          <button
            type="button"
            onClick={() => void handleDiscardDraft()}
            className="px-2 py-1 rounded-lg bg-white/[0.1] text-cyan-100 text-[11px] font-semibold"
          >
            Discard
          </button>
        </div>
      )}

      <main className="flex-1">
        {screen === 'studio' && (
          <StudioView
            language={settings.language}
            settings={settings}
            accent={branding.accent}
            iconStyle={branding.iconStyle}
            showDeveloperCredit={Boolean(branding.featureFlags.showDeveloperCredit)}
            isRecording={isRecording}
            isPaused={isPaused}
            isPlaying={playingKey !== null}
            elapsedSec={elapsedSec}
            getAudioFrame={getAudioFrame}
            statusMessage={statusMessage ?? t.readyStatus}
            micError={micError}
            hasUnsavedTake={currentTake !== null}
            takeSaved={takeSaved}
            onStartRecord={handleStartRecord}
            onStopRecord={stopAll}
            onStopAll={stopAll}
            onStarTake={handleStarTake}
            onReplayTake={handleReplayTake}
            onOpenAbout={() => handleNavigate('about')}
            showInstallDock={autoInstallOpen}
            onInstallApp={handleInstallAction}
            onDismissInstallDock={() => setInstallPopupDismissed(true)}
          />
        )}

        {screen === 'recordings' && (
          <RecordingsView
            language={settings.language}
            recordings={recordings}
            settings={settings}
            perms={permissions}
            accent={branding.accent}
            tier={tier}
            activePlan={activePlan}
            isAdmin={isAdmin}
            defaultPresetId={activePreset.id}
            playingKey={playingKey}
            downloadingKey={downloadingKey}
            cacheVersion={cacheVersion}
            ownerKey={activeOwnerKey}
            cloudConnected={Boolean(workspaceToken)}
            defaultShareEmail={firebaseUser?.email || sessionUser?.gmail || ''}
            onPlay={handlePlayRecording}
            onSeek={handleSeekPlayback}
            onStop={stopAll}
            onDownload={handleDownloadRecording}
            onQuickShare={handleQuickShareRecording}
            onOpenExportModal={(rec, presetId) => {
              cancelAllPlayback();
              setExportModalState({ open: true, recording: rec, presetId });
            }}
            onRename={(rec) => {
              setRenameTarget(rec);
              setRenameValue(rec.name);
            }}
            onDelete={handleDeleteRecording}
            onLoadDemo={handleLoadDemo}
            onLockedPreset={handleLockedPreset}
            onImportClick={() => {
              cancelAllPlayback();
              importInputRef.current?.click();
            }}
            uploadEnabled={uploadEnabled}
          />
        )}

        {screen === 'settings' && (
          <SettingsView
            settings={settings}
            tier={tier}
            activePlan={activePlan}
            isAdmin={isAdmin}
            accent={branding.accent}
            uploadEnabled={uploadEnabled}
            onUpdate={updateSettings}
            onSelectPreset={handleSelectPresetAutoTune}
            onOpenPresetPicker={() => setPresetModalOpen(true)}
            onImportClick={() => {
              cancelAllPlayback();
              importInputRef.current?.click();
            }}
            onLockedPreset={handleLockedPreset}
            onResetSettings={resetSettings}
          />
        )}

        {screen === 'plans' && (
          <PlansView language={settings.language} accent={branding.accent} />
        )}

        {screen === 'about' && (
          <AboutView
            language={settings.language}
            accent={branding.accent}
            users={users}
            grants={grants}
            recordingsCount={recordings.length}
            feedbackCount={feedbackMessages.length}
            onCopy={handleCopy}
            onOpenAdmin={() => {
              cancelAllPlayback();
              setAdminModalOpen(true);
            }}
            onOpenPlans={() => handleNavigate('plans')}
            onOpenChat={() => {
              cancelAllPlayback();
              setChatModalOpen(true);
            }}
          />
        )}
      </main>

      {/* Modals */}
      <ExportShareModal
        open={exportModalState.open}
        recording={exportModalState.recording}
        initialPresetId={exportModalState.presetId}
        settings={settings}
        perms={permissions}
        tier={tier}
        activePlan={activePlan}
        isAdmin={isAdmin}
        accent={branding.accent}
        language={settings.language}
        onClose={() =>
          setExportModalState((prev) => ({ ...prev, open: false }))
        }
        onNotify={notify}
        onLockedPreset={handleLockedPreset}
        onSaveToDrive={handleSaveExportToDrive}
        onSendViaGmail={handleSendExportViaGmail}
      />

      <PresetPickerModal
        open={presetModalOpen}
        selectedId={activePreset.id}
        tier={tier}
        activePlan={activePlan}
        isAdmin={isAdmin}
        voiceChangersEnabled={branding.featureFlags.voiceChangersEnabled}
        accent={branding.accent}
        language={settings.language}
        onClose={() => setPresetModalOpen(false)}
        onSelect={handleSelectPresetAutoTune}
        onOpenPlans={() => handleNavigate('plans')}
      />

      <AuthModal
        open={authModalOpen}
        sessionUser={sessionUser}
        tier={tier}
        activePlan={activePlan}
        unlockedCount={unlockedCount}
        totalPresetCount={ALL_PRESETS.length}
        users={users}
        lastGmail={lastGmailState}
        accent={branding.accent}
        language={settings.language}
        onClose={() => setAuthModalOpen(false)}
        onSignOut={handleSignOut}
        onConnectGmail={handleConnectGmail}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onConsumeOtpReset={handleConsumeOtpReset}
        onUpdatePhoto={handleUpdateUserPhoto}
        isAdmin={isAdmin}
        onOpenAdmin={() => setAdminModalOpen(true)}
        onGoogleSignIn={handleGoogleSignIn}
        isGoogleSigningIn={isGoogleSigningIn}
        onOpenCloud={() => {
          cancelAllPlayback();
          setCloudModalOpen(true);
        }}
        onNotify={notify}
      />

      <AdminPanelModal
        open={adminModalOpen}
        isAdmin={isAdmin}
        language={settings.language}
        branding={branding}
        users={users}
        grants={grants}
        recordingsCount={recordings.length}
        feedbackMessages={feedbackMessages}
        backupSnapshots={backupSnapshots}
        onClose={() => setAdminModalOpen(false)}
        onUnlock={() => {
          setIsAdmin(true);
          setAdminPopoverOpen(true);
          if (adminPopTimerRef.current) window.clearTimeout(adminPopTimerRef.current);
          adminPopTimerRef.current = window.setTimeout(() => {
            setAdminPopoverOpen(false);
          }, 4500);
        }}
        onLock={() => {
          setIsAdmin(false);
          setAdminPopoverOpen(false);
          notify('Control Panel locked', 'warn');
        }}
        onChangeLanguage={(lang) => updateSettings({ language: lang })}
        onSaveBranding={(next) => {
          setBranding(next);
          saveJson(STORAGE_KEYS.branding, next);
          if (firebaseUser?.uid && firebaseUser.emailVerified) {
            void saveBrandingToCloud(firebaseUser.uid, next).catch(() => {});
          }
          notify('Branding updated', 'ok');
        }}
        onGrantPlan={handleGrantPlan}
        onToggleUserPerm={handleToggleUserPerm}
        onResetOtp={(email) => {
          persistUsers(
            users.map((u) =>
              u.gmail.toLowerCase() === email ? { ...u, otpResets: 0 } : u,
            ),
          );
          notify(`Reset OTP counter for ${email}`, 'ok');
        }}
        onRemoveUser={(email) => {
          persistUsers(users.filter((u) => u.gmail.toLowerCase() !== email));
          notify(`Removed ${email}`, 'warn');
        }}
        onRevokeGrant={handleRevokeGrant}
        onRefreshData={handleRefreshAdminData}
        onRepairDefaults={handleRepairStudioDefaults}
        onReplyFeedback={handleAdminReplyFeedback}
        onToggleResolveFeedback={handleToggleResolveFeedback}
        onDeleteFeedback={handleDeleteFeedback}
        onSaveSnapshotNow={handleSaveSnapshotNow}
        onDownloadBackupJson={handleDownloadBackupJson}
        onDownloadBackupZip={handleDownloadBackupZip}
        onSaveBackupToDrive={handleSaveBackupToDrive}
        onDownloadSnapshotJson={handleDownloadSnapshotJson}
        onRestoreBackupData={handleRestoreBackupData}
        onNotify={notify}
      />

      <CloudWorkspaceModal
        open={cloudModalOpen}
        firebaseUser={firebaseUser}
        accessToken={workspaceToken}
        isSigningIn={isGoogleSigningIn}
        accent={branding.accent}
        recordings={recordings}
        onClose={() => setCloudModalOpen(false)}
        onGoogleSignIn={handleConnectWorkspaceGoogle}
        onSignOut={async () => {
          handleSignOut();
        }}
        onImportDriveBlob={handleImportDriveBlob}
        onSyncSettingsUp={handleSyncSettingsUp}
        onPullSettingsDown={handlePullSettingsDown}
        onSyncRecordingsIndex={handleSyncRecordingsIndex}
        onSaveBackupToDrive={handleSaveBackupToDrive}
        onNotify={notify}
        onTokenExpired={handleTokenExpired}
      />

      <FeedbackChatModal
        open={chatModalOpen}
        language={settings.language}
        accent={branding.accent}
        sessionUser={sessionUser}
        messages={visibleFeedbackMessages}
        onClose={() => setChatModalOpen(false)}
        onSubmit={handleSubmitFeedback}
      />

      {/* Rename Recording Dialog */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rename-title"
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#202327] border border-white/[0.12] p-5 space-y-4 shadow-2xl">
            <h2 id="rename-title" className="text-base font-bold text-[#f4f5f7]">
              {t.renameTitle}
            </h2>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleConfirmRename();
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#17191c] border border-white/[0.12] px-3 text-sm text-[#f4f5f7]"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="min-h-[40px] rounded-xl bg-white/[0.08] text-xs font-semibold text-[#f4f5f7]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmRename}
                className="min-h-[40px] rounded-xl text-xs font-bold text-[#101316]"
                style={{ backgroundColor: branding.accent }}
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification (top-center below header so it never covers modals or bottom actions) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-3 left-1/2 -translate-x-1/2 z-[95] px-4 py-2 rounded-full text-xs font-bold shadow-2xl max-w-[calc(100vw-24px)] sm:max-w-[420px] truncate pointer-events-none transition-all ${
            toast.tone === 'err'
              ? 'bg-red-700 text-red-50'
              : toast.tone === 'warn'
                ? 'bg-amber-600 text-amber-50'
                : 'bg-emerald-500 text-[#071f14]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Cross-Platform Install Instructions Modal (Mobile & Windows PC) */}
      <InstallGuideModal
        open={installGuideOpen}
        language={settings.language}
        platform={pwa.platform}
        accent={branding.accent}
        isInstalled={pwa.isInstalled}
        isInstallable={pwa.isInstallable}
        onTriggerInstall={handleTriggerDirectInstall}
        onNotify={notify}
        onClose={() => setInstallGuideOpen(false)}
      />

      {/* Friendly 6-Language Microphone Permission Popup */}
      <MicPermissionModal
        open={micModalOpen}
        reason={micIssueReason}
        language={settings.language}
        accent={branding.accent}
        diagnostic={micDiagnostic}
        retryCount={micRetryCount}
        lastRetryId={micLastRetryId}
        isRetrying={isRetryingMic}
        canImportAudio={uploadEnabled}
        onAllowAndRecord={() => void handleStartRecord(true)}
        onReloadApp={() => window.location.reload()}
        onCopyLink={() => handleCopy(window.location.href, 'App link copied — open in Chrome')}
        onImportAudioFallback={() => {
          cancelAllPlayback();
          importInputRef.current?.click();
        }}
        onClose={() => {
          setMicModalOpen(false);
          setMicError('');
          setMicRetryCount(0);
        }}
      />

      {/* Full-Screen Animated Welcome Splash (60s auto-close, NO visible countdown timer) */}
      {showSplash && (
        <SplashIntro
          language={settings.language}
          onChangeLanguage={(lang) => updateSettings({ language: lang })}
          onFinish={handleFinishSplash}
        />
      )}
    </div>
  );
}
