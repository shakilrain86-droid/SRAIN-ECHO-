export class WorkspaceAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.status = status;
  }
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const APP_FOLDER_NAME = 'SRAIN ECHO';

async function checkResponse(res: Response, serviceName: string): Promise<void> {
  if (res.status === 401) {
    throw new WorkspaceAuthError(
      `Your ${serviceName} session expired. Please sign in with Google again.`,
      401,
    );
  }
  if (!res.ok) {
    let detail = `${serviceName} request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      if (data?.error?.message) detail = data.error.message;
    } catch {
      // Keep status message
    }
    throw new Error(detail);
  }
}

export async function ensureSrainEchoFolder(accessToken: string): Promise<string> {
  const q = encodeURIComponent(
    `name='${APP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const searchRes = await fetch(`${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=5`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await checkResponse(searchRes, 'Google Drive');
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await fetch(`${DRIVE_API}/files?fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  await checkResponse(createRes, 'Google Drive');
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function uploadFileToDrive(
  accessToken: string,
  params: {
    blob: Blob;
    filename: string;
    mimeType?: string;
    useAppFolder?: boolean;
  },
): Promise<DriveFileItem> {
  const folderId = params.useAppFolder === false ? null : await ensureSrainEchoFolder(accessToken);
  const metadata: Record<string, unknown> = {
    name: params.filename,
    ...(folderId ? { parents: [folderId] } : {}),
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' }),
  );
  form.append(
    'file',
    new Blob([params.blob], { type: params.mimeType || params.blob.type || 'application/octet-stream' }),
  );

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    },
  );
  await checkResponse(res, 'Google Drive');
  return (await res.json()) as DriveFileItem;
}

export async function listDriveFiles(
  accessToken: string,
  options?: { searchQuery?: string; pageSize?: number },
): Promise<DriveFileItem[]> {
  const clauses = ['trashed=false'];
  const qRaw = options?.searchQuery?.trim();
  if (qRaw) {
    const escaped = qRaw.replace(/'/g, "\\'");
    clauses.push(`name contains '${escaped}'`);
  }
  const pageSize = Math.min(50, Math.max(5, options?.pageSize ?? 25));
  const queryParam = encodeURIComponent(clauses.join(' and '));
  const url = `${DRIVE_API}/files?q=${queryParam}&orderBy=modifiedTime%20desc&pageSize=${pageSize}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await checkResponse(res, 'Google Drive');
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files ?? [];
}

export async function downloadDriveFileBlob(
  accessToken: string,
  fileId: string,
): Promise<Blob> {
  const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await checkResponse(res, 'Google Drive');
  return res.blob();
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string,
): Promise<void> {
  const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await checkResponse(res, 'Google Drive');
}

function getHeader(
  headers: Array<{ name: string; value: string }> | undefined,
  name: string,
): string {
  const found = headers?.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return found?.value ?? '';
}

export async function listGmailMessages(
  accessToken: string,
  options?: { searchQuery?: string; maxResults?: number },
): Promise<GmailMessageSummary[]> {
  const maxResults = Math.min(20, Math.max(1, options?.maxResults ?? 10));
  const qPart = options?.searchQuery?.trim()
    ? `&q=${encodeURIComponent(options.searchQuery.trim())}`
    : '';
  const listRes = await fetch(
    `${GMAIL_API}/messages?maxResults=${maxResults}${qPart}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  await checkResponse(listRes, 'Gmail');
  const listData = (await listRes.json()) as {
    messages?: Array<{ id: string; threadId: string }>;
  };
  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (msg) => {
      const dRes = await fetch(
        `${GMAIL_API}/messages/${encodeURIComponent(msg.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!dRes.ok) return null;
      const d = (await dRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      };
      return {
        id: d.id,
        threadId: d.threadId,
        subject: getHeader(d.payload?.headers, 'Subject') || '(No Subject)',
        from: getHeader(d.payload?.headers, 'From') || 'Unknown',
        to: getHeader(d.payload?.headers, 'To') || '',
        date: getHeader(d.payload?.headers, 'Date') || '',
        snippet: d.snippet ?? '',
      } as GmailMessageSummary;
    }),
  );

  return details.filter((item): item is GmailMessageSummary => item !== null);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesToBase64Lines(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  const b64 = btoa(binary);
  return b64.match(/.{1,76}/g)?.join('\r\n') ?? b64;
}

export async function sendGmailMessage(
  accessToken: string,
  params: {
    to: string;
    subject: string;
    body: string;
    attachment?: {
      blob: Blob;
      filename: string;
      mimeType: string;
    };
  },
): Promise<{ id: string }> {
  const safeTo = params.to.replace(/[\r\n]/g, '').trim();
  const safeSubject = params.subject.replace(/[\r\n]/g, ' ').trim();
  if (!safeTo || !safeTo.includes('@')) {
    throw new Error('Please enter a valid recipient email address.');
  }

  let mimeRaw = '';
  if (params.attachment) {
    const boundary = `srain_echo_${Date.now()}`;
    const attBytes = new Uint8Array(await params.attachment.blob.arrayBuffer());
    const attBase64 = bytesToBase64Lines(attBytes);
    const safeFilename = params.attachment.filename.replace(/["\r\n]/g, '_');
    mimeRaw = [
      `To: ${safeTo}`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 7bit',
      '',
      params.body,
      '',
      `--${boundary}`,
      `Content-Type: ${params.attachment.mimeType || 'application/octet-stream'}; name="${safeFilename}"`,
      `Content-Disposition: attachment; filename="${safeFilename}"`,
      'Content-Transfer-Encoding: base64',
      '',
      attBase64,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    mimeRaw = [
      `To: ${safeTo}`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      params.body,
    ].join('\r\n');
  }

  const encoded = bytesToBase64Url(new TextEncoder().encode(mimeRaw));
  const res = await fetch(`${GMAIL_API}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encoded }),
  });
  await checkResponse(res, 'Gmail');
  return (await res.json()) as { id: string };
}
