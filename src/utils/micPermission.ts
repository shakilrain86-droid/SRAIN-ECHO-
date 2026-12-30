export type MicIssueReason =
  | 'denied'
  | 'busy'
  | 'not_found'
  | 'insecure'
  | 'unsupported'
  | 'in_app_browser'
  | 'iframe';

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unknown';

export interface MicErrorInfo {
  reason: MicIssueReason;
  rawName: string;
  rawMessage: string;
}

export function isInAppBrowser(userAgent?: string): boolean {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  if (!ua) return false;
  return /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|MicroMessenger|Snapchat|TikTok|BytedanceWebview|Musical_ly|Twitter|; wv\)|\bwv\b/i.test(
    ua,
  );
}

export function isRunningInIframe(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Classifies browser getUserMedia errors into actionable user-friendly categories
 * so the UI can show a helpful permission popup instead of a raw red error bar.
 */
export function classifyMicError(
  err: unknown,
  options?: {
    isSecureContext?: boolean;
    hasMediaDevices?: boolean;
    permissionState?: MicPermissionState;
    inAppBrowser?: boolean;
    inIframe?: boolean;
  },
): MicErrorInfo {
  const errObj = (err && typeof err === 'object' ? err : {}) as {
    name?: unknown;
    message?: unknown;
  };
  const rawName = typeof errObj.name === 'string' ? errObj.name : '';
  const rawMessage =
    typeof errObj.message === 'string'
      ? errObj.message
      : err instanceof Error
        ? err.message
        : String(err || '');

  const nameLower = rawName.toLowerCase();
  const msgLower = rawMessage.toLowerCase();

  if (
    options?.isSecureContext === false ||
    nameLower === 'securityerror' ||
    msgLower.includes('secure context') ||
    msgLower.includes('https')
  ) {
    if (options?.inIframe) {
      return { reason: 'iframe', rawName: rawName || 'SecurityError', rawMessage };
    }
    if (options?.inAppBrowser) {
      return { reason: 'in_app_browser', rawName: rawName || 'SecurityError', rawMessage };
    }
    return { reason: 'insecure', rawName, rawMessage };
  }

  if (options?.hasMediaDevices === false) {
    if (options?.inAppBrowser) {
      return { reason: 'in_app_browser', rawName, rawMessage };
    }
    return { reason: 'unsupported', rawName, rawMessage };
  }

  if (
    nameLower === 'notallowederror' ||
    nameLower === 'permissiondeniederror' ||
    msgLower.includes('permission denied') ||
    msgLower.includes('permission dismissed') ||
    msgLower.includes('not allowed')
  ) {
    if (options?.inIframe) {
      return { reason: 'iframe', rawName: rawName || 'NotAllowedError', rawMessage };
    }
    if (options?.inAppBrowser) {
      return { reason: 'in_app_browser', rawName: rawName || 'NotAllowedError', rawMessage };
    }
    return { reason: 'denied', rawName: rawName || 'NotAllowedError', rawMessage };
  }

  if (
    nameLower === 'notreadableerror' ||
    nameLower === 'aborterror' ||
    nameLower === 'trackstarterror' ||
    msgLower.includes('could not start audio source') ||
    msgLower.includes('device in use') ||
    msgLower.includes('busy')
  ) {
    return { reason: 'busy', rawName: rawName || 'NotReadableError', rawMessage };
  }

  if (
    nameLower === 'notfounderror' ||
    nameLower === 'devicesnotfounderror' ||
    msgLower.includes('requested device not found') ||
    msgLower.includes('no audio') ||
    msgLower.includes('no microphone')
  ) {
    return { reason: 'not_found', rawName: rawName || 'NotFoundError', rawMessage };
  }

  if (
    msgLower.includes('unavailable in this browser') ||
    msgLower.includes('not supported') ||
    msgLower.includes('mediadevices')
  ) {
    if (options?.inAppBrowser) {
      return { reason: 'in_app_browser', rawName, rawMessage };
    }
    return { reason: 'unsupported', rawName, rawMessage };
  }

  if (options?.inIframe) {
    return { reason: 'iframe', rawName, rawMessage };
  }
  if (options?.inAppBrowser) {
    return { reason: 'in_app_browser', rawName, rawMessage };
  }
  return { reason: 'denied', rawName, rawMessage };
}

/**
 * Retry getUserMedia with plain `{ audio: true }` on constraint mismatches AND on
 * NotReadableError/TrackStartError (Android + Bluetooth headsets often reject DSP flags).
 * Never double-prompt on permission denied or missing microphone.
 */
export function shouldRetrySimpleAudioConstraints(err: unknown): boolean {
  const errObj = (err && typeof err === 'object' ? err : {}) as { name?: unknown };
  const nameLower = typeof errObj.name === 'string' ? errObj.name.toLowerCase() : '';
  return (
    nameLower === 'overconstrainederror' ||
    nameLower === 'constraintnotsatisfiederror' ||
    nameLower === 'typeerror' ||
    nameLower === 'notreadableerror' ||
    nameLower === 'trackstarterror'
  );
}

export function formatMicDiagnostic(
  info: MicErrorInfo,
  permissionState: MicPermissionState,
): string {
  const stateLabel =
    permissionState === 'denied'
      ? 'Blocked'
      : permissionState === 'prompt'
        ? 'Prompt'
        : permissionState === 'granted'
          ? 'Allowed'
          : 'Unknown';
  const code = info.rawName || info.reason;
  return `${stateLabel} · ${code}`;
}

export async function queryMicPermissionState(): Promise<MicPermissionState> {
  try {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      return 'unknown';
    }
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    if (status.state === 'granted' || status.state === 'prompt' || status.state === 'denied') {
      return status.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}
