import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  type DriveFileItem,
  type GmailMessageSummary,
  WorkspaceAuthError,
  deleteDriveFile,
  downloadDriveFileBlob,
  listDriveFiles,
  listGmailMessages,
  sendGmailMessage,
  uploadFileToDrive,
} from '../lib/workspaceApi';
import { GoogleSignInButton } from './GoogleSignInButton';
import type { RecordingItem } from '../types';
import { formatBytes } from '../utils/audioExport';

type CloudTab = 'drive' | 'gmail' | 'sync';

interface CloudWorkspaceModalProps {
  open: boolean;
  firebaseUser: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  accent: string;
  recordings: RecordingItem[];
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onImportDriveBlob: (blob: Blob, filename: string, mimeType: string) => Promise<void>;
  onSyncSettingsUp: () => Promise<void>;
  onPullSettingsDown: () => Promise<void>;
  onSyncRecordingsIndex: () => Promise<void>;
  onSaveBackupToDrive: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onTokenExpired: () => void;
}

function isAudioOrMp4File(file: DriveFileItem): boolean {
  const mime = (file.mimeType || '').toLowerCase();
  const lower = (file.name || '').toLowerCase();
  return (
    mime.startsWith('audio/') ||
    mime === 'video/mp4' ||
    /\.(mp3|wav|m4a|ogg|webm|aac|flac|mp4)$/.test(lower)
  );
}

export const CloudWorkspaceModal: React.FC<CloudWorkspaceModalProps> = ({
  open,
  firebaseUser,
  accessToken,
  isSigningIn,
  accent,
  recordings,
  onClose,
  onGoogleSignIn,
  onSignOut,
  onImportDriveBlob,
  onSyncSettingsUp,
  onPullSettingsDown,
  onSyncRecordingsIndex,
  onSaveBackupToDrive,
  onNotify,
  onTokenExpired,
}) => {
  const [tab, setTab] = useState<CloudTab>('drive');
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState('');
  const [driveSearch, setDriveSearch] = useState('');
  const [driveBusyId, setDriveBusyId] = useState<string | null>(null);
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState<DriveFileItem | null>(null);

  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [gmailSearch, setGmailSearch] = useState('');
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('SRAIN ECHO Studio Update');
  const [mailBody, setMailBody] = useState('');
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingMail, setSendingMail] = useState(false);

  const [syncBusy, setSyncBusy] = useState<string | null>(null);

  const loadDrive = useCallback(
    async (queryText = driveSearch) => {
      if (!accessToken) return;
      setDriveLoading(true);
      setDriveError('');
      try {
        const items = await listDriveFiles(accessToken, {
          searchQuery: queryText,
          pageSize: 25,
        });
        setDriveFiles(items);
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          onTokenExpired();
        }
        setDriveError(err instanceof Error ? err.message : 'Could not load Google Drive files.');
      } finally {
        setDriveLoading(false);
      }
    },
    [accessToken, driveSearch, onTokenExpired],
  );

  const loadGmail = useCallback(
    async (queryText = gmailSearch) => {
      if (!accessToken) return;
      setGmailLoading(true);
      setGmailError('');
      try {
        const items = await listGmailMessages(accessToken, {
          searchQuery: queryText,
          maxResults: 10,
        });
        setMessages(items);
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          onTokenExpired();
        }
        setGmailError(err instanceof Error ? err.message : 'Could not load Gmail messages.');
      } finally {
        setGmailLoading(false);
      }
    },
    [accessToken, gmailSearch, onTokenExpired],
  );

  useEffect(() => {
    setDriveFiles([]);
    setDriveError('');
    setDriveSearch('');
    setDriveBusyId(null);
    setConfirmDeleteFile(null);
    setMessages([]);
    setGmailError('');
    setGmailSearch('');
    setMailTo('');
    setMailBody('');
    setConfirmSendOpen(false);
  }, [firebaseUser?.uid, accessToken]);

  useEffect(() => {
    if (!open || !accessToken) return;
    if (tab === 'drive') {
      void loadDrive(driveSearch);
    } else if (tab === 'gmail') {
      void loadGmail(gmailSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, accessToken]);

  if (!open) return null;

  const needsGoogleAuth = !firebaseUser || !accessToken;

  const handleUploadLatestRecording = async () => {
    if (!accessToken) return;
    const latest = recordings[0];
    if (!latest) {
      onNotify('No local recording available to upload yet.', 'warn');
      return;
    }
    setUploadingDrive(true);
    try {
      const ext = latest.mimeType.includes('wav')
        ? 'wav'
        : latest.mimeType.includes('mp4')
          ? 'mp4'
          : 'mp3';
      const blob = new Blob([latest.arrayBuffer], { type: latest.mimeType });
      const created = await uploadFileToDrive(accessToken, {
        blob,
        filename: `${latest.name}.${ext}`,
        mimeType: latest.mimeType,
        useAppFolder: true,
      });
      onNotify(`Saved "${created.name}" to Google Drive`, 'ok');
      await loadDrive(driveSearch);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) onTokenExpired();
      onNotify(err instanceof Error ? err.message : 'Drive upload failed', 'err');
    } finally {
      setUploadingDrive(false);
    }
  };

  const handleImportFile = async (file: DriveFileItem) => {
    if (!accessToken) return;
    setDriveBusyId(file.id);
    try {
      const blob = await downloadDriveFileBlob(accessToken, file.id);
      await onImportDriveBlob(blob, file.name, file.mimeType);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) onTokenExpired();
      onNotify(err instanceof Error ? err.message : 'Could not import Drive file', 'err');
    } finally {
      setDriveBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!accessToken || !confirmDeleteFile) return;
    const target = confirmDeleteFile;
    setDriveBusyId(target.id);
    setConfirmDeleteFile(null);
    try {
      await deleteDriveFile(accessToken, target.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== target.id));
      onNotify(`Deleted "${target.name}" from Google Drive`, 'warn');
    } catch (err) {
      if (err instanceof WorkspaceAuthError) onTokenExpired();
      onNotify(err instanceof Error ? err.message : 'Could not delete Drive file', 'err');
    } finally {
      setDriveBusyId(null);
    }
  };

  const handleConfirmSendMail = async () => {
    if (!accessToken) return;
    setSendingMail(true);
    setConfirmSendOpen(false);
    try {
      await sendGmailMessage(accessToken, {
        to: mailTo,
        subject: mailSubject,
        body: mailBody,
      });
      onNotify(`Email sent to ${mailTo.trim()}`, 'ok');
      setMailBody('');
      await loadGmail(gmailSearch);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) onTokenExpired();
      onNotify(err instanceof Error ? err.message : 'Failed to send email', 'err');
    } finally {
      setSendingMail(false);
    }
  };

  const runSyncAction = async (key: string, fn: () => Promise<void>) => {
    setSyncBusy(key);
    try {
      await fn();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cloud sync failed', 'err');
    } finally {
      setSyncBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-hub-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-[#1f2226] border border-white/[0.12] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              <Cloud className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 id="cloud-hub-title" className="text-base font-extrabold text-[#f4f5f7] truncate">
                Drive, Gmail &amp; Cloud
              </h2>
              <p className="text-[11px] text-[#a1a7b3] truncate">
                {firebaseUser?.email
                  ? `Connected: ${firebaseUser.email}`
                  : 'Sign in to unlock live cloud tools'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] hover:text-[#f4f5f7]"
            aria-label="Close cloud hub"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {needsGoogleAuth ? (
            <div className="rounded-2xl bg-[#16181c] border border-white/[0.08] p-6 text-center space-y-4">
              <div
                className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: `${accent}1e`, color: accent }}
              >
                <Cloud className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-[#f4f5f7]">
                  Connect Your Google Account
                </h3>
                <p className="text-xs text-[#a1a7b3] leading-relaxed max-w-sm mx-auto">
                  With your permission, signing in connects live access to your{' '}
                  <strong className="text-[#f4f5f7]">Google Drive</strong> (save, browse, and
                  import recordings or backups),{' '}
                  <strong className="text-[#f4f5f7]">Gmail</strong> (view recent mail and send
                  recordings or updates), and{' '}
                  <strong className="text-[#f4f5f7]">Cloud Sync</strong> across devices.
                </p>
              </div>
              <div className="max-w-xs mx-auto">
                <GoogleSignInButton
                  onClick={() => void onGoogleSignIn()}
                  disabled={isSigningIn}
                  label={
                    isSigningIn
                      ? 'Connecting...'
                      : firebaseUser
                        ? 'Connect Drive & Gmail'
                        : 'Sign in with Google'
                  }
                />
              </div>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#15171a] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTab('drive')}
                  className={`min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tab === 'drive' ? 'text-[#101316]' : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
                  }`}
                  style={tab === 'drive' ? { backgroundColor: accent } : undefined}
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Drive</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('gmail')}
                  className={`min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tab === 'gmail' ? 'text-[#101316]' : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
                  }`}
                  style={tab === 'gmail' ? { backgroundColor: accent } : undefined}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Gmail</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('sync')}
                  className={`min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tab === 'sync' ? 'text-[#101316]' : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
                  }`}
                  style={tab === 'sync' ? { backgroundColor: accent } : undefined}
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Cloud Sync</span>
                </button>
              </div>

              {/* GOOGLE DRIVE TAB */}
              {tab === 'drive' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <div className="flex-1 min-w-[160px] flex items-center gap-2 rounded-xl bg-[#15171a] border border-white/[0.1] px-3 min-h-[40px]">
                      <Search className="w-3.5 h-3.5 text-[#a1a7b3] shrink-0" />
                      <input
                        type="text"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void loadDrive(driveSearch);
                        }}
                        placeholder="Search Google Drive..."
                        className="flex-1 bg-transparent text-xs text-[#f4f5f7] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadDrive(driveSearch)}
                      className="min-h-[40px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-[#f4f5f7] inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingDrive || recordings.length === 0}
                      onClick={() => void handleUploadLatestRecording()}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-extrabold text-[#101316] inline-flex items-center gap-1.5 disabled:opacity-50"
                      style={{ backgroundColor: accent }}
                    >
                      {uploadingDrive ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>Upload Latest</span>
                    </button>
                  </div>

                  {driveError && (
                    <div className="rounded-xl bg-red-500/15 border border-red-400/35 px-3 py-2 text-xs text-red-200 flex items-center justify-between gap-2">
                      <span>{driveError}</span>
                      <button
                        type="button"
                        onClick={() => void loadDrive(driveSearch)}
                        className="px-2.5 py-1 rounded-lg bg-red-400/20 text-red-100 font-bold shrink-0"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {driveLoading ? (
                    <div className="space-y-2">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="h-14 rounded-xl bg-white/[0.05] animate-pulse" />
                      ))}
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="rounded-2xl bg-[#15171a] border border-white/[0.06] p-6 text-center space-y-1">
                      <FolderOpen className="w-7 h-7 mx-auto text-[#64748b]" />
                      <p className="text-xs font-semibold text-[#e2e8f0]">No matching files in Google Drive</p>
                      <p className="text-[11px] text-[#94a3b8]">
                        Upload your latest recording or save a backup to create the SRAIN ECHO folder.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {driveFiles.map((file) => {
                        const busy = driveBusyId === file.id;
                        const importable = isAudioOrMp4File(file);
                        return (
                          <div
                            key={file.id}
                            className="rounded-xl bg-[#15171a] border border-white/[0.07] p-3 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#f4f5f7] truncate">
                                {file.name}
                              </div>
                              <div className="text-[11px] text-[#94a3b8] truncate">
                                {file.size ? formatBytes(Number(file.size)) : 'Folder / Doc'}
                                {file.modifiedTime
                                  ? ` · ${new Date(file.modifiedTime).toLocaleDateString()}`
                                  : ''}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {importable && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleImportFile(file)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                                >
                                  {busy ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Download className="w-3 h-3" />
                                  )}
                                  <span>Import</span>
                                </button>
                              )}
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-[#e2e8f0]"
                                  aria-label={`Open ${file.name} in Google Drive`}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteFile(file)}
                                className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 disabled:opacity-50"
                                aria-label={`Delete ${file.name} from Google Drive`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* GMAIL TAB */}
              {tab === 'gmail' && (
                <div className="space-y-4">
                  {/* Compose & Send */}
                  <div className="rounded-2xl bg-[#15171a] border border-white/[0.08] p-3.5 space-y-2.5">
                    <div className="text-xs font-extrabold text-[#f4f5f7]">
                      Send Email via Gmail
                    </div>
                    <input
                      type="email"
                      dir="ltr"
                      value={mailTo}
                      onChange={(e) => setMailTo(e.target.value)}
                      placeholder="Recipient Gmail address"
                      className="w-full min-h-[38px] rounded-lg bg-[#202327] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                    />
                    <input
                      type="text"
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      placeholder="Subject"
                      className="w-full min-h-[38px] rounded-lg bg-[#202327] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                    />
                    <textarea
                      rows={3}
                      value={mailBody}
                      onChange={(e) => setMailBody(e.target.value)}
                      placeholder="Write your message..."
                      className="w-full rounded-lg bg-[#202327] border border-white/[0.12] px-3 py-2 text-xs text-[#f4f5f7]"
                    />
                    <button
                      type="button"
                      disabled={sendingMail || !mailTo.trim() || !mailBody.trim()}
                      onClick={() => setConfirmSendOpen(true)}
                      className="w-full min-h-[40px] rounded-xl text-xs font-extrabold text-[#101316] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      style={{ backgroundColor: accent }}
                    >
                      {sendingMail ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Review &amp; Send Email</span>
                    </button>
                  </div>

                  {/* Recent Messages */}
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="flex-1 flex items-center gap-2 rounded-xl bg-[#15171a] border border-white/[0.1] px-3 min-h-[38px]">
                        <Search className="w-3.5 h-3.5 text-[#a1a7b3]" />
                        <input
                          type="text"
                          value={gmailSearch}
                          onChange={(e) => setGmailSearch(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void loadGmail(gmailSearch);
                          }}
                          placeholder="Search Gmail messages..."
                          className="flex-1 bg-transparent text-xs text-[#f4f5f7] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadGmail(gmailSearch)}
                        className="min-h-[38px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-[#f4f5f7]"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${gmailLoading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>

                    {gmailError && (
                      <div className="rounded-xl bg-red-500/15 border border-red-400/35 px-3 py-2 text-xs text-red-200 flex items-center justify-between gap-2">
                        <span>{gmailError}</span>
                        <button
                          type="button"
                          onClick={() => void loadGmail(gmailSearch)}
                          className="px-2.5 py-1 rounded-lg bg-red-400/20 font-bold shrink-0"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {gmailLoading ? (
                      <div className="space-y-2">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="h-14 rounded-xl bg-white/[0.05] animate-pulse" />
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="rounded-xl bg-[#15171a] border border-white/[0.06] p-5 text-center text-xs text-[#94a3b8]">
                        No matching Gmail messages found.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {messages.map((msg) => (
                          <div
                            key={msg.id}
                            className="rounded-xl bg-[#15171a] border border-white/[0.07] p-3 space-y-1"
                          >
                            <div className="text-xs font-bold text-[#f4f5f7] truncate">
                              {msg.subject}
                            </div>
                            <div className="text-[10px] text-[#94a3b8] truncate">
                              From: {msg.from}
                            </div>
                            {msg.snippet && (
                              <div className="text-[11px] text-[#cbd5e1] line-clamp-2">
                                {msg.snippet}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CLOUD SYNC TAB */}
              {tab === 'sync' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-[#15171a] border border-emerald-400/25 p-4 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-emerald-200">
                        Cloud Account Connected
                      </div>
                      <div className="text-[11px] text-[#cbd5e1] truncate">
                        {firebaseUser.displayName || firebaseUser.email} · {firebaseUser.email}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={() => void runSyncAction('settingsUp', onSyncSettingsUp)}
                      className="min-h-[42px] px-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-bold text-[#f4f5f7] disabled:opacity-50"
                    >
                      {syncBusy === 'settingsUp' ? 'Syncing...' : 'Save Settings to Cloud'}
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={() => void runSyncAction('settingsDown', onPullSettingsDown)}
                      className="min-h-[42px] px-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-bold text-[#f4f5f7] disabled:opacity-50"
                    >
                      {syncBusy === 'settingsDown' ? 'Loading...' : 'Restore Cloud Settings'}
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={() => void runSyncAction('recs', onSyncRecordingsIndex)}
                      className="min-h-[42px] px-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-bold text-[#f4f5f7] disabled:opacity-50"
                    >
                      {syncBusy === 'recs' ? 'Syncing...' : `Sync Index (${recordings.length} recs)`}
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={() => void runSyncAction('driveBackup', onSaveBackupToDrive)}
                      className="min-h-[42px] px-3 rounded-xl text-xs font-extrabold text-[#101316] disabled:opacity-50"
                      style={{ backgroundColor: accent }}
                    >
                      {syncBusy === 'driveBackup' ? 'Uploading...' : 'Backup JSON to Drive'}
                    </button>
                  </div>

                  <div className="pt-2 border-t border-white/[0.08] flex justify-end">
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-xs font-bold text-red-200"
                    >
                      Disconnect Google Account
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Dialog: Delete Drive File */}
      {confirmDeleteFile && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#202327] border border-red-400/35 p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-extrabold text-[#f4f5f7]">
              Delete file from Google Drive?
            </h3>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">
              This will permanently remove <strong>{confirmDeleteFile.name}</strong> from your
              Google Drive. This action cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteFile(null)}
                className="min-h-[40px] rounded-xl bg-white/[0.1] text-xs font-bold text-[#f4f5f7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="min-h-[40px] rounded-xl bg-red-600 hover:bg-red-500 text-xs font-extrabold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog: Send Gmail Message */}
      {confirmSendOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#202327] border border-white/[0.15] p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-extrabold text-[#f4f5f7]">
              Send this email via Gmail?
            </h3>
            <div className="rounded-xl bg-[#15171a] p-3 text-xs text-[#cbd5e1] space-y-1">
              <div><strong className="text-[#f4f5f7]">To:</strong> {mailTo.trim()}</div>
              <div><strong className="text-[#f4f5f7]">Subject:</strong> {mailSubject.trim()}</div>
              <div className="line-clamp-3 pt-1 text-[11px]">{mailBody}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="min-h-[40px] rounded-xl bg-white/[0.1] text-xs font-bold text-[#f4f5f7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSendMail()}
                className="min-h-[40px] rounded-xl text-xs font-extrabold text-[#101316]"
                style={{ backgroundColor: accent }}
              >
                Confirm &amp; Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
