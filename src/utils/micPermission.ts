export type MicIssueReason =
  | 'denied'
  | 'busy'
  | 'not_found'
  | 'insecure'
  | 'unsupported';

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unknown';

export interface MicErrorInfo {
  reason: MicIssueReason;
  rawName: string;
  rawMessage: string;
}

/**
 * Classifies browser getUserMedia errors into actionable user-friendly categories
 * so the UI can show a helpful permission popup instead of a raw red error bar.
 */
export function classifyMicError(
  err: unknown,
  options?: { isSecureContext?: boolean; hasMediaDevices?: boolean },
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

  if (options?.isSecureContext === false || nameLower === 'securityerror' || msgLower.includes('secure context') || msgLower.includes('https')) {
    return { reason: 'insecure', rawName, rawMessage };
  }

  if (options?.hasMediaDevices === false) {
    return { reason: 'unsupported', rawName, rawMessage };
  }

  if (
    nameLower === 'notallowederror' ||
    nameLower === 'permissiondeniederror' ||
    msgLower.includes('permission denied') ||
    msgLower.includes('permission dismissed') ||
    msgLower.includes('not allowed')
  ) {
    return { reason: 'denied', rawName, rawMessage };
  }

  if (
    nameLower === 'notreadableerror' ||
    nameLower === 'aborterror' ||
    nameLower === 'trackstarterror' ||
    msgLower.includes('could not start audio source') ||
    msgLower.includes('device in use') ||
    msgLower.includes('busy')
  ) {
    return { reason: 'busy', rawName, rawMessage };
  }

  if (
    nameLower === 'notfounderror' ||
    nameLower === 'devicesnotfounderror' ||
    msgLower.includes('requested device not found') ||
    msgLower.includes('no audio') ||
    msgLower.includes('no microphone')
  ) {
    return { reason: 'not_found', rawName, rawMessage };
  }

  if (
    msgLower.includes('unavailable in this browser') ||
    msgLower.includes('not supported') ||
    msgLower.includes('mediadevices')
  ) {
    return { reason: 'unsupported', rawName, rawMessage };
  }

  return { reason: 'denied', rawName, rawMessage };
}

/**
 * Only retry getUserMedia with simpler constraints when the failure is a
 * constraint mismatch—never double-prompt on permission denied, busy, or missing mic.
 */
export function shouldRetrySimpleAudioConstraints(err: unknown): boolean {
  const errObj = (err && typeof err === 'object' ? err : {}) as { name?: unknown };
  const nameLower = typeof errObj.name === 'string' ? errObj.name.toLowerCase() : '';
  return nameLower === 'overconstrainederror' || nameLower === 'typeerror';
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
