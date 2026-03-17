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

/**
 * Push a real-time event to the BGOS frontend via the public /webhook/{eventType} endpoint.
 * No API key required — these endpoints are public. The user_id in the payload
 * determines which WebSocket client receives the event.
 */
export async function pushEventToFrontend(
  this: IExecuteFunctions,
  baseUrl: string,
  eventType: string,
  payload: Record<string, unknown>,
): Promise<unknown> {
  const url = `${baseUrl.replace(/\/$/, '')}/webhook/${eventType}`;
  return this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: payload,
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
