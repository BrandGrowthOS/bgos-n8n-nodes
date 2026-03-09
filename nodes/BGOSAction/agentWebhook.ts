import FormData from 'form-data';
import fetch from 'node-fetch';
import { rateLimitedRequest } from './rateLimiter';
import { StatusCodes } from 'http-status-codes';

export async function sendMessageToAgent(
  webhookUrl: string,
  userId: string,
  messageData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${webhookUrl}/${userId}`;
  const formData = new FormData();

  const msg = messageData.message as Record<string, unknown> | undefined;
  if (messageData.chat_id) formData.append('chatId', String(messageData.chat_id));
  if (msg?.chatId) formData.append('chatId', String(msg.chatId));
  formData.append('sender', (msg?.sender as string) ?? 'user');
  formData.append('sentDate', (msg?.sentDate as string) ?? new Date().toISOString());
  if (messageData.text) formData.append('text', String(messageData.text));
  if (msg?.text) formData.append('text', String(msg.text));
  formData.append('isAudio', String(msg?.isAudio ?? false));
  formData.append('hasAttachment', String(msg?.hasAttachment ?? false));
  formData.append('duration', String(msg?.duration ?? 0));
  formData.append('isMixedAttachments', String(msg?.isMixedAttachments ?? false));
  if (msg?.audioFileName) {
    formData.append('audioFileName', String(msg.audioFileName));
    if (msg.audioData) formData.append('audioData', String(msg.audioData));
    if (msg.audioMimeType) formData.append('audioMimeType', String(msg.audioMimeType));
  }
  if (msg?.files && Array.isArray(msg.files)) formData.append('files', JSON.stringify(msg.files));

  const response = await rateLimitedRequest(async () => {
    const res = await fetch(url, {
      method: 'POST',
      body: formData as unknown as import('node-fetch').RequestInit['body'],
      headers: { 'User-Agent': 'n8n-BGOS-Action/1.0' },
    });
    if (res.status === StatusCodes.TOO_MANY_REQUESTS) {
      const retryAfter = res.headers.get('retry-after');
      const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1000;
      throw Object.assign(new Error(`Rate limit exceeded. Retry after ${delay}ms`), { response: res, status: StatusCodes.TOO_MANY_REQUESTS });
    }
    return res;
  });

  if (!response.ok && response.status !== StatusCodes.TOO_MANY_REQUESTS) {
    throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`);
  }

  const contentType = response.headers.get('content-type');
  const isAudioResponse = contentType && (contentType.includes('audio/') || contentType.includes('application/octet-stream') || contentType.includes('binary'));

  if (isAudioResponse) {
    const arrayBuffer = await response.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');
    return { type: 'audio', data: base64Audio, contentType, audioFileName: `audio_response_${Date.now()}.mp3` };
  }

  const responseText = await response.text();
  if (!responseText) {
    return { id: '-1', chat_id: messageData.chat_id ?? msg?.chatId, sender: 'assistant', sent_date: new Date().toISOString(), text: 'Empty response from server', is_audio: false, has_attachment: false };
  }
  return JSON.parse(responseText) as unknown;
}
