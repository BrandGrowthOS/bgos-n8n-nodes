import type { IExecuteFunctions } from 'n8n-workflow';

export async function sendMessageToAgent(
  this: IExecuteFunctions,
  webhookUrl: string,
  userId: string,
  messageData: Record<string, unknown>,
): Promise<unknown> {
  const url = `${webhookUrl}/${userId}`;
  const msg = messageData.message as Record<string, unknown> | undefined;
  const payload: Record<string, unknown> = {};

  const chatId = messageData.chat_id ?? msg?.chatId;
  if (chatId != null) payload.chatId = String(chatId);

  payload.sender = (msg?.sender as string) ?? 'user';
  payload.sentDate = (msg?.sentDate as string) ?? new Date().toISOString();

  const text = (messageData.text ?? msg?.text) as string | undefined;
  if (text != null) payload.text = text;

  payload.isAudio = Boolean(msg?.isAudio ?? false);
  payload.hasAttachment = Boolean(msg?.hasAttachment ?? false);
  payload.duration = Number(msg?.duration ?? 0);
  payload.isMixedAttachments = Boolean(msg?.isMixedAttachments ?? false);

  if (msg?.audioFileName) {
    payload.audioFileName = String(msg.audioFileName);
    if (msg.audioData) payload.audioData = String(msg.audioData);
    if (msg.audioMimeType) payload.audioMimeType = String(msg.audioMimeType);
  }

  if (msg?.files && Array.isArray(msg.files)) {
    payload.files = msg.files;
  }

  const response = await this.helpers.httpRequest({
    method: 'POST',
    url,
    headers: { 'User-Agent': 'n8n-BGOS-Action/1.0' },
    body: payload,
    json: true,
  });

  return response as unknown;
}
