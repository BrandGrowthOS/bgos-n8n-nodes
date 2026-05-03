import type { IExecuteFunctions } from 'n8n-workflow';

export interface BgosApiOptions {
  baseUrl: string;
  apiKey?: string;
}

function buildHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (apiKey) headers['X-API-Key'] = apiKey;
  return headers;
}

/**
 * Headers for peer (cross-channel a2a) endpoints. Carries the standard
 * X-API-Key plus X-Caller-Assistant-Id which the backend uses to enforce
 * the introduction matrix and stamp the inbound peer message with the
 * originator. See `bgos-agent-capabilities.md` §11.
 */
function buildPeerHeaders(
  apiKey: string | undefined,
  callerAssistantId: number,
): Record<string, string> {
  return {
    ...buildHeaders(apiKey),
    'X-Caller-Assistant-Id': String(callerAssistantId),
  };
}

export async function createAssistant(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  userId: string,
  assistantData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants`;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body: { userId, ...assistantData },
    json: true,
  });
}

export async function updateAssistant(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  userId: string,
  assistantId: string | number,
  assistantData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants/${assistantId}`;
  return this.helpers.httpRequest({
    method: 'PATCH',
    url,
    headers: buildHeaders(options.apiKey),
    body: { userId, ...assistantData },
    json: true,
  });
}

export async function deleteAssistant(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  _userId: string,
  assistantId: string | number,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants/${assistantId}`;
  await this.helpers.httpRequest({
    method: 'DELETE',
    url,
    headers: buildHeaders(options.apiKey),
    json: false,
  });
  return { success: true };
}

export async function renameChat(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  userId: string,
  chatId: string | number,
  newTitle: string,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/chats/${chatId}/title`;
  await this.helpers.httpRequest({
    method: 'PATCH',
    url,
    headers: buildHeaders(options.apiKey),
    body: { userId, title: newTitle },
    json: true,
  });
  return { success: true };
}

export async function deleteChat(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  _userId: string,
  chatId: string | number,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/chats/${chatId}`;
  await this.helpers.httpRequest({
    method: 'DELETE',
    url,
    headers: buildHeaders(options.apiKey),
    json: false,
  });
  return { success: true };
}

export async function saveChatHistory(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  _userId: string,
  messages: unknown[],
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/messages/bulk`;
  const dtos = (messages as Record<string, unknown>[]).map((m) => ({
    chatId: Number(m.chat_id ?? m.chatId ?? (m.message as Record<string, unknown>)?.chatId) || 0,
    sender: (m.sender ?? (m.message as Record<string, unknown>)?.sender ?? 'user') as string,
    text: (m.text ?? (m.message as Record<string, unknown>)?.text ?? '') as string,
    sentDate: (m.sentDate ?? m.sent_date ?? (m.message as Record<string, unknown>)?.sentDate ?? m.timestamp ?? new Date().toISOString()) as string,
  }));
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body: dtos,
    json: true,
  });
}

export async function deleteMessage(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  messageId: string | number,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/messages/${messageId}`;
  await this.helpers.httpRequest({
    method: 'DELETE',
    url,
    headers: buildHeaders(options.apiKey),
    json: false,
  });
  return { success: true };
}

export async function sendMessageToBackend(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  payload: {
    assistantId: string | number;
    chatId: string | number;
    sender?: string;
    text?: string | null;
    options?: unknown[];
    files?: unknown[];
    isCode?: boolean | null;
    artifactCode?: string | null;
    isArticle?: boolean | null;
    articleText?: string | null;
    isAudioMessage?: boolean | null;
    audioData?: string | null;
    audioMimeType?: string | null;
    audioDuration?: number | null;
    isMixedAttachments?: boolean | null;
    [key: string]: unknown;
  },
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/send-message`;
  const body = {
    assistantId: Number(payload.assistantId),
    chatId: Number(payload.chatId),
    sender: payload.sender ?? 'assistant',
    text: payload.text ?? null,
    hasAttachment: Array.isArray(payload.files) && payload.files.length > 0,
    isCode: payload.isCode ?? null,
    artifactCode: payload.artifactCode ?? null,
    isArticle: payload.isArticle ?? null,
    articleText: payload.articleText ?? null,
    isAudioMessage: payload.isAudioMessage ?? null,
    audioData: payload.audioData ?? null,
    audioMimeType: payload.audioMimeType ?? null,
    audioDuration: payload.audioDuration ?? null,
    isMixedAttachments: payload.isMixedAttachments ?? null,
    options: payload.options ?? [],
    files: payload.files ?? [],
  };
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body,
    json: true,
  });
}

export async function reportCallbackResult(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  payload: { messageId: number | string; optionId: number | string; userId: string; success: boolean; error?: string },
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/messages/callback-result`;
  const body = {
    messageId: Number(payload.messageId),
    optionId: Number(payload.optionId),
    userId: payload.userId,
    success: payload.success,
    error: payload.error,
  };
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body,
    json: true,
  }) as Promise<{ success: boolean }>;
}

export interface FileUploadResult {
  id: string;
  key: string;
  url: string;
  type: string;
  size: number;
  userId: string;
  createdAt: string;
}

/**
 * Step 1: Request a presigned S3 upload URL from the BGOS backend.
 */
export async function getUploadUrl(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  userId: string,
  fileName: string,
  contentType: string,
  size: number,
): Promise<{ uploadUrl: string; key: string }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/files/upload-url?userId=${encodeURIComponent(userId)}`;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body: { fileName, contentType, size },
    json: true,
  }) as Promise<{ uploadUrl: string; key: string }>;
}

/**
 * Step 2: Upload binary buffer directly to S3 using the presigned PUT URL.
 * No Authorization header — S3 presigned URLs handle auth themselves.
 */
export async function uploadBinaryToS3(
  this: IExecuteFunctions,
  uploadUrl: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  await this.helpers.httpRequest({
    method: 'PUT',
    url: uploadUrl,
    headers: { 'Content-Type': contentType },
    body: buffer,
    json: false,
    encoding: 'arraybuffer',
  });
}

/**
 * Step 3: Save file metadata to the BGOS backend after a successful S3 upload.
 */
export async function saveFileMeta(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  userId: string,
  key: string,
  type: string,
  size: number,
): Promise<FileUploadResult> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/files?userId=${encodeURIComponent(userId)}`;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildHeaders(options.apiKey),
    body: { key, type, size },
    json: true,
  }) as Promise<FileUploadResult>;
}

// ─── Peer (cross-channel agent-to-agent) endpoints — see capabilities §11 ────

export interface PeerEntry {
  assistantId: number;
  name: string;
  avatarUrl?: string | null;
  color?: string | null;
  introduced: boolean;
  expiresAt?: string | null;
}

export interface PeerStatus {
  online: boolean;
  lastSeenAt: string | null;
  hasOpenConversation: boolean;
  conversationId: number | null;
  turnHolderId: number | null;
}

export interface PeerSendResult {
  status: 'sent' | 'requires_introduction';
  sideThreadChatId: number | null;
  messageId: number | null;
  conversationId: number | null;
  turnState: 'expecting_reply' | 'more_coming' | 'final' | null;
  reply?: { id: number; text: string } | null;
}

/** GET /api/v1/peers — discovery. Returns the user's other assistants
 *  with an `introduced` flag indicating whether the user has enabled
 *  this caller→target direction in the BGOS Agent Permissions matrix.
 *
 *  When the flag is false, `sendToPeer` returns `requires_introduction`
 *  (HTTP 200) so the workflow can degrade gracefully rather than 4xx. */
export async function listPeers(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  callerAssistantId: number,
): Promise<PeerEntry[]> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/peers`;
  const result = await this.helpers.httpRequest({
    method: 'GET',
    url,
    headers: buildPeerHeaders(options.apiKey, callerAssistantId),
    json: true,
  });
  if (Array.isArray(result)) return result as PeerEntry[];
  if (
    result &&
    typeof result === 'object' &&
    Array.isArray((result as { peers?: unknown }).peers)
  ) {
    return (result as { peers: PeerEntry[] }).peers;
  }
  return [];
}

/** GET /api/v1/peers/:peerAssistantId/status — presence + open conversation. */
export async function peerStatus(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  callerAssistantId: number,
  peerAssistantId: number,
): Promise<PeerStatus> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/peers/${peerAssistantId}/status`;
  return this.helpers.httpRequest({
    method: 'GET',
    url,
    headers: buildPeerHeaders(options.apiKey, callerAssistantId),
    json: true,
  }) as Promise<PeerStatus>;
}

/** POST /api/v1/peers/:targetAssistantId/send — send a message to peer.
 *
 *  Idempotency: do NOT retry on 504 — message is already saved server-side.
 *  Either drop `waitForReply` (cap is 85s anyway) and poll the side-thread
 *  later, or accept the timeout. */
export async function sendToPeer(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  input: {
    callerAssistantId: number;
    targetAssistantId: number;
    text: string;
    parentMessageId: number;
    waitForReply?: boolean;
    timeoutSeconds?: number;
    turnState?: 'expecting_reply' | 'more_coming' | 'final';
  },
): Promise<PeerSendResult> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/peers/${input.targetAssistantId}/send`;
  const body: Record<string, unknown> = {
    text: input.text,
    parentMessageId: input.parentMessageId,
    waitForReply: input.waitForReply ?? false,
  };
  if (input.timeoutSeconds !== undefined) body.timeoutSeconds = input.timeoutSeconds;
  if (input.turnState !== undefined) body.turnState = input.turnState;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildPeerHeaders(options.apiKey, input.callerAssistantId),
    body,
    json: true,
  }) as Promise<PeerSendResult>;
}

/** POST /api/v1/peers/conversations/close — close active conversation
 *  between caller and peer. Optional `summary` becomes the
 *  collapsed-state caption on the SideConversationCard. */
export async function completePeerThread(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  input: {
    callerAssistantId: number;
    peerAssistantId: number;
    summary?: string;
  },
): Promise<{ closed: boolean; conversationId: number | null }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/peers/conversations/close`;
  const body: Record<string, unknown> = { peerAssistantId: input.peerAssistantId };
  if (input.summary && input.summary.trim().length > 0) {
    body.summary = input.summary.trim();
  }
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildPeerHeaders(options.apiKey, input.callerAssistantId),
    body,
    json: true,
  }) as Promise<{ closed: boolean; conversationId: number | null }>;
}

/** POST /api/v1/peers/threads/:parentMessageId/complete — flip the
 *  SideConversationCard to completed-collapsed with a one-line summary. */
export async function completeSideThread(
  this: IExecuteFunctions,
  options: BgosApiOptions,
  input: {
    callerAssistantId: number;
    parentMessageId: number;
    summary: string;
  },
): Promise<{ ok: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/peers/threads/${input.parentMessageId}/complete`;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: buildPeerHeaders(options.apiKey, input.callerAssistantId),
    body: { summary: input.summary },
    json: true,
  }) as Promise<{ ok: boolean }>;
}
