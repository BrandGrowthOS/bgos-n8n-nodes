import type { IExecuteFunctions } from 'n8n-workflow';
import {
  createAssistant,
  updateAssistant,
  deleteAssistant,
  renameChat,
  deleteChat,
  saveChatHistory,
  sendMessageToBackend,
  deleteMessage,
  reportCallbackResult,
  getUploadUrl,
  uploadBinaryToS3,
  saveFileMeta,
  listPeers,
  peerStatus,
  sendToPeer,
  completePeerThread,
} from '../techWebhook';

function getApiOptions(nodeParams: { apiBaseUrl?: string; apiKey?: string }): { baseUrl: string; apiKey?: string } {
  const baseUrl = nodeParams.apiBaseUrl?.trim();
  if (!baseUrl) {
    throw new Error('BGOS API base URL is required. Add BGOS API credentials to the node.');
  }
  return { baseUrl, apiKey: nodeParams.apiKey };
}

type NodeParams = {
  operation: string;
  resource?: string;
  userId?: string;
  apiBaseUrl?: string;
  apiKey?: string;
  // Message
  assistantId?: string;
  chatId?: string;
  messageText?: string;
  fileId?: string;
  sender?: string;
  options?: string;
  deleteMessageId?: string;
  // Chat
  chatTitle?: string;
  messages?: string;
  // Assistant
  assistantName?: string;
  assistantSubtitle?: string;
  assistantAvatarUrl?: string;
  assistantWebhookUrl?: string;
  assistantCode?: string;
  // File
  binaryPropertyName?: string;
  uploadFileName?: string;
  // Callback
  messageId?: string;
  optionId?: string;
  callbackSuccess?: boolean;
  callbackError?: string;
  // Peer Agent (cross-channel a2a)
  callerAssistantId?: string;
  targetAssistantId?: string;
  parentMessageId?: string;
  peerMessageText?: string;
  waitForReply?: boolean;
  peerTimeoutSeconds?: number;
  peerTurnState?: string;
  peerAssistantId?: string;
  peerSummary?: string;
  [key: string]: unknown;
};

export async function handleEventByType(
  this: IExecuteFunctions,
  eventType: string,
  eventData: Record<string, unknown>,
  nodeParams: NodeParams,
): Promise<unknown> {
  const operation = nodeParams.operation;
  const assistant = eventData.assistant as Record<string, unknown> | undefined;
  const chat = eventData.chat as Record<string, unknown> | undefined;
  const message = eventData.message as Record<string, unknown> | undefined;

  switch (operation) {

    // ── Message ──────────────────────────────────────────────────────────────

    case 'sendMessage': {
      const apiOptions = getApiOptions(nodeParams);

      const assistantId = nodeParams.assistantId || (eventData.assistantId ?? eventData.assistant_id ?? assistant?.id);
      const chatId = nodeParams.chatId || (eventData.chatId ?? eventData.chat_id ?? chat?.id ?? message?.chatId);
      if (!assistantId || !chatId) {
        throw new Error('Assistant ID and Chat ID are required for Send a Message. Set them in the node or make sure input data contains assistantId and chatId.');
      }

      const text = nodeParams.messageText?.trim() || (eventData.text ?? message?.text ?? null) as string | null;

      // Build files array from fileId if provided
      let files: unknown[] = [];
      const fileId = nodeParams.fileId?.trim();
      if (fileId) {
        files = [{ id: fileId }];
      } else if (Array.isArray(eventData.files)) {
        files = eventData.files;
      } else if (Array.isArray(eventData.messageFiles)) {
        files = eventData.messageFiles as unknown[];
      }

      // Parse interactive buttons
      let buttonOptions: unknown[] = [];
      if (nodeParams.options?.trim()) {
        try {
          const parsed = JSON.parse(nodeParams.options);
          buttonOptions = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          throw new Error('Failed to parse Interactive Buttons JSON. Make sure it is a valid JSON array.');
        }
      } else if (Array.isArray(eventData.options)) {
        buttonOptions = eventData.options;
      }

      return await sendMessageToBackend.call(this, apiOptions, {
        assistantId: assistantId as string | number,
        chatId: chatId as string | number,
        sender: nodeParams.sender || (eventData.sender ?? message?.sender ?? 'assistant') as string,
        text,
        options: buttonOptions,
        files,
        isCode: (eventData.isCode ?? message?.isCode ?? null) as boolean | null,
        artifactCode: (eventData.artifactCode ?? message?.artifactCode ?? null) as string | null,
        isArticle: (eventData.isArticle ?? message?.isArticle ?? null) as boolean | null,
        articleText: (eventData.articleText ?? message?.articleText ?? null) as string | null,
        isAudioMessage: (eventData.isAudioMessage ?? message?.isAudioMessage ?? null) as boolean | null,
        audioData: (eventData.audioData ?? message?.audioData ?? null) as string | null,
        audioMimeType: (eventData.audioMimeType ?? message?.audioMimeType ?? null) as string | null,
        audioDuration: (eventData.audioDuration ?? message?.audioDuration ?? null) as number | null,
        isMixedAttachments: files.length > 0 && text ? true : (eventData.isMixedAttachments ?? message?.isMixedAttachments ?? null) as boolean | null,
      });
    }

    case 'deleteMessage': {
      const apiOptions = getApiOptions(nodeParams);
      const messageId = nodeParams.deleteMessageId || (eventData.message_id ?? eventData.messageId ?? message?.id);
      if (!messageId) {
        throw new Error('Message ID is required for Delete a Message. Set the "Message ID" field or make sure input data contains message_id.');
      }
      return await deleteMessage.call(this, apiOptions, String(messageId));
    }

    // ── Chat ──────────────────────────────────────────────────────────────────

    case 'renameChat': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const chatId = nodeParams.chatId || (eventData.chat_id ?? chat?.id);
      const newName = nodeParams.chatTitle || (eventData.new_name ?? eventData.title ?? chat?.title);
      if (!chatId || !newName) {
        throw new Error('Chat ID and New Title are required for Set Title on a Chat.');
      }
      return await renameChat.call(this, getApiOptions(nodeParams), userId, String(chatId), String(newName));
    }

    case 'deleteChat': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const chatId = nodeParams.chatId || (eventData.chat_id ?? chat?.id);
      if (!chatId) throw new Error('Chat ID is required for Delete a Chat.');
      return await deleteChat.call(this, getApiOptions(nodeParams), userId, String(chatId));
    }

    case 'saveChatHistory': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');

      let messages: unknown[];
      const rawMessages = nodeParams.messages ? nodeParams.messages : (eventData.messages ?? null);

      if (typeof rawMessages === 'string' && rawMessages.trim()) {
        try {
          const parsed = JSON.parse(rawMessages);
          messages = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          throw new Error('Failed to parse Messages JSON. Make sure the "Messages (JSON)" field contains a valid JSON array.');
        }
      } else if (Array.isArray(rawMessages)) {
        messages = rawMessages;
      } else if (eventData.message) {
        messages = [eventData.message];
      } else {
        throw new Error('Messages data is required for Save Chat History.');
      }

      return await saveChatHistory.call(this, getApiOptions(nodeParams), userId, messages);
    }

    // ── Assistant ─────────────────────────────────────────────────────────────

    case 'createAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');

      const assistantData: Record<string, unknown> = {};
      if (assistant) {
        const { id: _id, userId: _u, ...rest } = assistant;
        Object.assign(assistantData, rest);
      }
      if (nodeParams.assistantName) assistantData.name = nodeParams.assistantName;
      if (nodeParams.assistantSubtitle) assistantData.subtitle = nodeParams.assistantSubtitle;
      if (nodeParams.assistantAvatarUrl) assistantData.avatarUrl = nodeParams.assistantAvatarUrl;
      if (nodeParams.assistantWebhookUrl) assistantData.webhookUrl = nodeParams.assistantWebhookUrl;
      if (nodeParams.assistantCode) assistantData.code = nodeParams.assistantCode;

      if (!assistantData.name) {
        throw new Error('Assistant name is required for Create an Assistant. Set the "Name" field.');
      }
      return await createAssistant.call(this, getApiOptions(nodeParams), userId, assistantData);
    }

    case 'updateAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const assistantId = nodeParams.assistantId || (eventData.assistant_id ?? assistant?.id);
      if (!assistantId) throw new Error('Assistant ID is required for Update an Assistant.');

      const assistantData: Record<string, unknown> = {};
      if (assistant) {
        const { id: _id, userId: _u, ...rest } = assistant;
        Object.assign(assistantData, rest);
      }
      if (nodeParams.assistantName) assistantData.name = nodeParams.assistantName;
      if (nodeParams.assistantSubtitle) assistantData.subtitle = nodeParams.assistantSubtitle;
      if (nodeParams.assistantAvatarUrl) assistantData.avatarUrl = nodeParams.assistantAvatarUrl;
      if (nodeParams.assistantWebhookUrl) assistantData.webhookUrl = nodeParams.assistantWebhookUrl;
      if (nodeParams.assistantCode) assistantData.code = nodeParams.assistantCode;

      return await updateAssistant.call(this, getApiOptions(nodeParams), userId, String(assistantId), assistantData);
    }

    case 'deleteAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const assistantId = nodeParams.assistantId || (eventData.assistant_id ?? assistant?.id);
      if (!assistantId) throw new Error('Assistant ID is required for Delete an Assistant.');
      return await deleteAssistant.call(this, getApiOptions(nodeParams), userId, String(assistantId));
    }

    // ── File ──────────────────────────────────────────────────────────────────

    case 'uploadFile': {
      const apiOptions = getApiOptions(nodeParams);
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required for Upload a File.');

      const binaryProp = (nodeParams.binaryPropertyName as string | undefined) ?? 'data';
      const items = this.getInputData();
      const currentItem = items[0];

      if (!currentItem?.binary?.[binaryProp]) {
        throw new Error(`No binary data found under property "${binaryProp}". Make sure the previous node outputs binary data.`);
      }

      const binaryData = currentItem.binary[binaryProp];
      const buffer = await this.helpers.getBinaryDataBuffer(0, binaryProp);
      const mimeType = binaryData.mimeType ?? 'application/octet-stream';
      const originalFileName = (nodeParams.uploadFileName as string | undefined)?.trim()
        || binaryData.fileName
        || `file_${Date.now()}`;

      const { uploadUrl, key } = await getUploadUrl.call(this, apiOptions, userId, originalFileName, mimeType, buffer.byteLength);
      await uploadBinaryToS3.call(this, uploadUrl, buffer, mimeType);
      const fileRecord = await saveFileMeta.call(this, apiOptions, userId, key, mimeType, buffer.byteLength);

      return { ...fileRecord, success: true };
    }

    // ── Callback ──────────────────────────────────────────────────────────────

    case 'answerCallback': {
      const apiOptions = getApiOptions(nodeParams);
      const messageId = nodeParams.messageId || (eventData.message_id ?? eventData.messageId);
      const optionId = nodeParams.optionId || (eventData.option_id ?? eventData.optionId);
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      const success = nodeParams.callbackSuccess !== false;
      const error = (nodeParams.callbackError ?? eventData.error) as string | undefined;

      if (!messageId || !optionId || !userId) {
        throw new Error('Message ID, Option ID and User ID are required for Answer a Callback. Use data from a button_clicked trigger event.');
      }
      return await reportCallbackResult.call(this, apiOptions, {
        messageId: String(messageId),
        optionId: String(optionId),
        userId,
        success,
        error,
      });
    }

    // ── Peer Agent (cross-channel a2a, see capabilities §11) ────────────────

    case 'listPeers': {
      const apiOptions = getApiOptions(nodeParams);
      const callerAssistantId = resolveCallerAssistantId(nodeParams, eventData);
      return await listPeers.call(this, apiOptions, callerAssistantId);
    }

    case 'peerStatus': {
      const apiOptions = getApiOptions(nodeParams);
      const callerAssistantId = resolveCallerAssistantId(nodeParams, eventData);
      const peerId = Number(
        nodeParams.peerAssistantId ||
          eventData.peer_assistant_id ||
          eventData.peerAssistantId ||
          0,
      );
      if (!peerId) {
        throw new Error(
          'Peer Assistant ID is required for Peer Status. Set the field or include peerAssistantId in input data.',
        );
      }
      return await peerStatus.call(this, apiOptions, callerAssistantId, peerId);
    }

    case 'sendToPeer': {
      const apiOptions = getApiOptions(nodeParams);
      const callerAssistantId = resolveCallerAssistantId(nodeParams, eventData);
      const targetAssistantId = Number(
        nodeParams.targetAssistantId ||
          eventData.target_assistant_id ||
          eventData.targetAssistantId ||
          0,
      );
      const parentMessageId = Number(
        nodeParams.parentMessageId ||
          eventData.parent_message_id ||
          eventData.parentMessageId ||
          0,
      );
      const text = (
        nodeParams.peerMessageText ||
        (eventData.text as string | undefined) ||
        ''
      ).toString();
      if (!targetAssistantId || !parentMessageId || !text) {
        throw new Error(
          'Send to Peer requires Target Assistant ID, Parent Message ID, and Text.',
        );
      }
      return await sendToPeer.call(this, apiOptions, {
        callerAssistantId,
        targetAssistantId,
        text,
        parentMessageId,
        waitForReply: nodeParams.waitForReply === true,
        timeoutSeconds: nodeParams.peerTimeoutSeconds,
        turnState: nodeParams.peerTurnState as
          | 'expecting_reply'
          | 'more_coming'
          | 'final'
          | undefined,
      });
    }

    case 'completePeerThread': {
      const apiOptions = getApiOptions(nodeParams);
      const callerAssistantId = resolveCallerAssistantId(nodeParams, eventData);
      const peerId = Number(
        nodeParams.peerAssistantId ||
          eventData.peer_assistant_id ||
          eventData.peerAssistantId ||
          0,
      );
      if (!peerId) {
        throw new Error(
          'Peer Assistant ID is required for Complete Peer Thread.',
        );
      }
      return await completePeerThread.call(this, apiOptions, {
        callerAssistantId,
        peerAssistantId: peerId,
        summary: nodeParams.peerSummary,
      });
    }

    default:
      throw new Error(`Unsupported operation: ${operation}`);
  }
}

/** Resolve the caller assistant id from node params or fall back to
 *  common input-data shapes. The peer endpoints REQUIRE this header. */
function resolveCallerAssistantId(
  nodeParams: NodeParams,
  eventData: Record<string, unknown>,
): number {
  const raw =
    nodeParams.callerAssistantId ||
    (eventData.caller_assistant_id as string | undefined) ||
    (eventData.callerAssistantId as string | undefined) ||
    (eventData.assistant_id as string | undefined) ||
    (eventData.assistantId as string | undefined) ||
    ((eventData.assistant as Record<string, unknown> | undefined)?.id as
      | string
      | number
      | undefined);
  const n = Number(raw);
  if (!n || Number.isNaN(n)) {
    throw new Error(
      'Caller Assistant ID is required for Peer Agent operations. Set the "Caller Assistant ID" field or include assistantId / caller_assistant_id in input data. The backend uses this to enforce the Agent Permissions matrix.',
    );
  }
  return n;
}
