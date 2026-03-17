import type { IExecuteFunctions } from 'n8n-workflow';
import { EventType } from '../EventTypes';
import { sendMessageToAgent } from '../agentWebhook';
import {
  createAssistant,
  updateAssistant,
  deleteAssistant,
  renameChat,
  deleteChat,
  saveChatHistory,
  sendMessageToBackend,
  reportCallbackResult,
  pushEventToFrontend,
} from '../techWebhook';

function getApiOptions(nodeParams: { apiBaseUrl?: string; apiKey?: string }): { baseUrl: string; apiKey?: string } {
  const baseUrl = nodeParams.apiBaseUrl?.trim();
  if (!baseUrl) {
    throw new Error('BGOS API base URL is required for this operation. Add BGOS API credentials to the node.');
  }
  return { baseUrl, apiKey: nodeParams.apiKey };
}

type NodeParams = {
  operation: string;
  webhookUrl?: string;
  userId?: string;
  apiBaseUrl?: string;
  apiKey?: string;
  callbackSuccess?: boolean;
  callbackError?: string;
  pushEventType?: string;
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
    case 'pushEventToFrontend': {
      const baseUrl = nodeParams.apiBaseUrl?.trim();
      if (!baseUrl) throw new Error('BGOS API base URL is required. Add BGOS API credentials to the node.');
      // Use explicit pushEventType param, fall back to event_type from input data
      const resolvedEventType = (nodeParams.pushEventType as string | undefined)?.trim() || eventType;
      if (!resolvedEventType) throw new Error('Event type is required for pushEventToFrontend operation.');
      // Forward the entire event payload to /webhook/{eventType}
      return await pushEventToFrontend.call(this, baseUrl, resolvedEventType, eventData);
    }

    case 'sendMessage': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required. We take it from the node parameters or from the event');
      if (eventType !== EventType.MESSAGE && eventType !== EventType.EDITED_MESSAGE && eventType !== EventType.VOICE_MESSAGE && eventType !== EventType.REPLY_MESSAGE) {
        throw new Error(`Operation 'sendMessage' can only be used with message events. Current event type: ${eventType}`);
      }
      const webhookUrl = (nodeParams.webhookUrl ?? assistant?.webhookUrl ?? assistant?.webhook) as string | undefined;
      if (!webhookUrl) throw new Error('Webhook URL is required.');
      return await sendMessageToAgent.call(this, webhookUrl, userId, eventData);
    }

    case 'reportCallbackResult': {
      const apiOptions = getApiOptions(nodeParams);
      const messageId = eventData.message_id ?? eventData.messageId;
      const optionId = eventData.option_id ?? eventData.optionId;
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      const success = nodeParams.callbackSuccess !== false;
      const error = (nodeParams.callbackError ?? eventData.error) as string | undefined;
      if (!messageId || !optionId || !userId) throw new Error('message_id, option_id and user_id are required for reportCallbackResult. Use data from button_clicked event.');
      return await reportCallbackResult.call(this, apiOptions, {
        messageId: String(messageId),
        optionId: String(optionId),
        userId,
        success,
        error,
      });
    }

    case 'sendMessageBackend':
    case 'sendVoiceMessageBackend':
    case 'sendFileMessageBackend':
    case 'sendCodeArtifactBackend':
    case 'sendArticleBackend': {
      const apiOptions = getApiOptions(nodeParams);
      const assistantId = eventData.assistantId ?? eventData.assistant_id ?? assistant?.id;
      const chatId = eventData.chatId ?? eventData.chat_id ?? chat?.id ?? message?.chatId;
      const text = eventData.text ?? message?.text ?? null;
      if (!assistantId || !chatId) throw new Error('assistantId and chatId are required for send-message operations.');
      return await sendMessageToBackend.call(this, apiOptions, {
        assistantId: assistantId as string | number,
        chatId: chatId as string | number,
        sender: (eventData.sender ?? message?.sender ?? 'assistant') as string,
        text: text as string | null,
        options: (eventData.options ?? eventData.messageOptions ?? []) as unknown[],
        files: (eventData.files ?? eventData.messageFiles ?? []) as unknown[],
        isCode: (eventData.isCode ?? message?.isCode ?? null) as boolean | null,
        artifactCode: (eventData.artifactCode ?? message?.artifactCode ?? null) as string | null,
        isArticle: (eventData.isArticle ?? message?.isArticle ?? null) as boolean | null,
        articleText: (eventData.articleText ?? message?.articleText ?? null) as string | null,
        isAudioMessage: (eventData.isAudioMessage ?? message?.isAudioMessage ?? null) as boolean | null,
        audioData: (eventData.audioData ?? message?.audioData ?? null) as string | null,
        audioMimeType: (eventData.audioMimeType ?? message?.audioMimeType ?? null) as string | null,
        audioDuration: (eventData.audioDuration ?? message?.audioDuration ?? null) as number | null,
        isMixedAttachments: (eventData.isMixedAttachments ?? message?.isMixedAttachments ?? null) as boolean | null,
      });
    }

    case 'createAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      if (eventType !== EventType.NEW_ASSISTANT) throw new Error(`Operation 'createAssistant' can only be used with NEW_ASSISTANT event. Current event type: ${eventType}`);
      if (!assistant) throw new Error('Assistant data is required for createAssistant operation.');
      const { id: _id, userId: _u, ...assistantData } = assistant;
      return await createAssistant.call(this, getApiOptions(nodeParams), userId, assistantData);
    }

    case 'updateAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      if (!assistant) throw new Error('Assistant data is required for updateAssistant operation.');
      const assistantId = eventData.assistant_id ?? assistant?.id;
      if (!assistantId) throw new Error('Assistant ID is required for updateAssistant operation.');
      const { id: _id, userId: _u, ...assistantData } = assistant;
      return await updateAssistant.call(this, getApiOptions(nodeParams), userId, String(assistantId), assistantData);
    }

    case 'deleteAssistant': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const assistantId = eventData.assistant_id ?? assistant?.id;
      if (!assistantId) throw new Error('Assistant ID is required for deleteAssistant operation.');
      return await deleteAssistant.call(this, getApiOptions(nodeParams), userId, String(assistantId));
    }

    case 'renameChat': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      if (eventType !== EventType.CHAT_RENAMED) throw new Error(`Operation 'renameChat' can only be used with CHAT_RENAMED event. Current event type: ${eventType}`);
      const chatId = eventData.chat_id ?? chat?.id;
      const newName = eventData.new_name ?? chat?.title;
      if (!chatId || !newName) throw new Error('Chat ID and new name are required for renameChat operation.');
      return await renameChat.call(this, getApiOptions(nodeParams), userId, String(chatId), String(newName));
    }

    case 'deleteChat': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      const chatId = eventData.chat_id ?? chat?.id;
      if (!chatId) throw new Error('Chat ID is required for deleteChat operation.');
      return await deleteChat.call(this, getApiOptions(nodeParams), userId, String(chatId));
    }

    case 'saveChatHistory': {
      const userId = (nodeParams.userId ?? eventData.user_id ?? eventData.userId) as string | undefined;
      if (!userId) throw new Error('User ID is required.');
      if (!eventData.message && !eventData.messages) throw new Error('Message or messages data is required for saveChatHistory operation.');
      const messages = (eventData.messages ?? [eventData.message]) as unknown[];
      return await saveChatHistory.call(this, getApiOptions(nodeParams), userId, messages);
    }

    default:
      throw new Error(`Unsupported operation: ${operation}`);
  }
}
