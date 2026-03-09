/**
 * HTTP calls to BGOS backend REST API (api/v1/assistants, chats, messages).
 */
import fetch from 'node-fetch';

export interface BgosApiOptions {
  baseUrl: string;
  apiKey?: string;
}

function buildHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return headers;
}

export async function createAssistant(
  options: BgosApiOptions,
  userId: string,
  assistantData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants`;
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify({ userId, ...assistantData }),
  });
  if (!response.ok) throw new Error(`Failed to create assistant: ${response.status} ${response.statusText} - ${await response.text()}`);
  return response.json();
}

export async function updateAssistant(
  options: BgosApiOptions,
  userId: string,
  assistantId: string | number,
  assistantData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants/${assistantId}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify({ userId, ...assistantData }),
  });
  if (!response.ok) throw new Error(`Failed to update assistant: ${response.status} ${response.statusText} - ${await response.text()}`);
  return response.json();
}

export async function deleteAssistant(
  options: BgosApiOptions,
  _userId: string,
  assistantId: string | number,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/assistants/${assistantId}`;
  const response = await fetch(url, { method: 'DELETE', headers: buildHeaders(options.apiKey) });
  if (!response.ok) throw new Error(`Failed to delete assistant: ${response.status} ${response.statusText} - ${await response.text()}`);
  return { success: true };
}

export async function renameChat(
  options: BgosApiOptions,
  userId: string,
  chatId: string | number,
  newTitle: string,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/chats/${chatId}/title`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify({ userId, title: newTitle }),
  });
  if (!response.ok) throw new Error(`Failed to rename chat: ${response.status} ${response.statusText} - ${await response.text()}`);
  return { success: true };
}

export async function deleteChat(
  options: BgosApiOptions,
  _userId: string,
  chatId: string | number,
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/chats/${chatId}`;
  const response = await fetch(url, { method: 'DELETE', headers: buildHeaders(options.apiKey) });
  if (!response.ok) throw new Error(`Failed to delete chat: ${response.status} ${response.statusText} - ${await response.text()}`);
  return { success: true };
}

export async function saveChatHistory(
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
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify(dtos),
  });
  if (!response.ok) throw new Error(`Failed to save chat history: ${response.status} ${response.statusText} - ${await response.text()}`);
  return response.json();
}

export async function sendMessageToBackend(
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
    assistantId: String(payload.assistantId),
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
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Failed to send message to BGOS backend: ${response.status} ${response.statusText} - ${await response.text()}`);
  return response.json();
}

export async function reportCallbackResult(
  options: BgosApiOptions,
  payload: { messageId: number | string; optionId: number | string; userId: string; success: boolean; error?: string },
): Promise<{ success: boolean }> {
  const url = `${options.baseUrl.replace(/\/$/, '')}/api/v1/messages/callback-result`;
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options.apiKey),
    body: JSON.stringify({
      messageId: Number(payload.messageId),
      optionId: Number(payload.optionId),
      userId: payload.userId,
      success: payload.success,
      error: payload.error,
    }),
  });
  if (!response.ok) throw new Error(`Failed to report callback result: ${response.status} ${response.statusText} - ${await response.text()}`);
  return response.json() as Promise<{ success: boolean }>;
}
