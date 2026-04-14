import {
  IDataObject,
  IWebhookFunctions,
  IHookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookResponseData,
  NodeConnectionTypes,
} from 'n8n-workflow';

import type { BGOSTriggerPayload } from './bgos-backend-event-types';

type BgosCreds = { baseUrl?: string; apiUrl?: string; apiKey?: string };

const RATE_WINDOW_MS = 1000;
const RATE_MAX_EVENTS = 10;
const GLOBAL_KEY = '__bgosRateLimiter';

function getRateLimiterMap(): Map<string, number[]> {
  if (!(global as Record<string, unknown>)[GLOBAL_KEY]) {
    (global as Record<string, unknown>)[GLOBAL_KEY] = new Map<string, number[]>();
  }
  return (global as Record<string, unknown>)[GLOBAL_KEY] as Map<string, number[]>;
}

function isRateLimited(workflowId: string): boolean {
  const map = getRateLimiterMap();
  const now = Date.now();
  const history = map.get(workflowId) ?? [];
  const recent = history.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_EVENTS) return true;
  recent.push(now);
  map.set(workflowId, recent);
  return false;
}

export class BgosTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BGOS Trigger',
    name: 'bgosTrigger',
    icon: 'file:bgos.svg',
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["updates"]}}',
    description: 'Starts the workflow on a BGOS Assistant update',
    defaults: { name: 'BGOS Trigger' },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'bgosApi', required: false }],
    triggerPanel: true,
    webhooks: [
      {
        name: 'default',
        httpMethod: 'POST',
        responseMode: '={{$parameter["responseMode"]}}',
        path: 'webhook',
      },
    ],
    properties: [
      {
        displayName: 'Response Mode',
        name: 'responseMode',
        type: 'options',
        default: 'onReceived',
        options: [
          {
            name: 'Async (Acknowledge Immediately)',
            value: 'onReceived',
            description:
              'n8n responds instantly with HTTP 200. Use a BGOS Action node with "Push Event to Frontend" at the end of the workflow to send the assistant reply back.',
          },
          {
            name: 'Sync (Respond to Webhook)',
            value: 'responseNode',
            description:
              'n8n waits for a "Respond to Webhook" node. The response body is sent directly back to BGOS as the assistant reply. Requires assistant webhookUrl to be set.',
          },
        ],
        description:
          'How n8n responds to the incoming webhook call from BGOS',
      },
      {
        displayName: 'Events',
        name: 'updates',
        type: 'multiOptions',
        options: [
          { name: '*', value: '*', description: 'All events' },
          { name: 'Message', value: 'message', description: 'Text message event' },
          { name: 'Edited Message', value: 'edited_message', description: 'Edited text message event' },
          { name: 'Voice Message', value: 'voice_message', description: 'Voice message event' },
          { name: 'New Chat', value: 'new_chat', description: 'New chat created' },
          { name: 'Chat Renamed', value: 'chat_renamed', description: 'Chat title was changed' },
          { name: 'New Assistant', value: 'new_assistant', description: 'Assistant was created' },
          { name: 'Voice Started', value: 'voice_started', description: 'Voice session started' },
          { name: 'Voice Ended', value: 'voice_ended', description: 'Voice session ended' },
          { name: 'Reply Message', value: 'reply_message', description: 'Reply to an existing message' },
          { name: 'Message Deleted', value: 'message_deleted', description: 'Message was deleted' },
          { name: 'Chat Deleted', value: 'chat_deleted', description: 'Chat was deleted' },
          { name: 'Assistant Updated', value: 'assistant_updated', description: 'Assistant settings were updated' },
          { name: 'Assistant Deleted', value: 'assistant_deleted', description: 'Assistant was deleted' },
          { name: 'User Created', value: 'user_created', description: 'User was created' },
          { name: 'User Updated', value: 'user_updated', description: 'User profile was updated' },
          { name: 'Button Clicked', value: 'button_clicked', description: 'Interactive button was clicked' },
        ],
        default: ['message'],
        required: true,
        description: 'Which events to listen for',
      },
      {
        displayName: 'Additional Filters',
        name: 'additionalFilters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        description: 'Restrict which events trigger this workflow',
        options: [
          {
            displayName: 'Restrict to User IDs',
            name: 'restrictToUserIds',
            type: 'string',
            default: '',
            description: 'Comma-separated user IDs. Only events from these users will trigger the workflow.',
            placeholder: 'user_abc,user_def',
          },
          {
            displayName: 'Restrict to Assistant IDs',
            name: 'restrictToAssistantIds',
            type: 'string',
            default: '',
            description: 'Comma-separated assistant IDs. Only events for these assistants will trigger.',
            placeholder: '1,2,3',
          },
          {
            displayName: 'Restrict to Chat IDs',
            name: 'restrictToChatIds',
            type: 'string',
            default: '',
            description: 'Comma-separated chat IDs. Only events in these chats will trigger.',
            placeholder: '10,20,30',
          },
        ],
      },
    ],
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const rawBody = this.getBodyData() as IDataObject | undefined;
    const updates = this.getNodeParameter('updates', 0) as string[];
    const workflowId = String(this.getWorkflow().id ?? 'default');

    if (isRateLimited(workflowId)) return { workflowData: [] };

    if (!rawBody) {
      return { workflowData: [] };
    }

    // If event_type is missing, auto-detect from body shape so that legacy
    // payloads (e.g. sent before the backend enrichment fix) still pass through.
    if (!(rawBody as IDataObject).event_type) {
      const body = rawBody as IDataObject;
      if (body.chat_id != null || body.chatId != null) {
        // Looks like a message/voice payload — detect subtype.
        (rawBody as IDataObject).event_type =
          body.isAudioMessage ? 'voice_message' : 'message';
        // Normalise camelCase → snake_case so filters work regardless of format.
        if (body.chat_id == null) (rawBody as IDataObject).chat_id = body.chatId;
        if (body.user_id == null) (rawBody as IDataObject).user_id = body.userId;
        if ((rawBody as IDataObject).assistant_id == null) {
          (rawBody as IDataObject).assistant_id = body.assistantId;
        }
      } else {
        return { workflowData: [] };
      }
    }
    const eventData = rawBody as unknown as BGOSTriggerPayload;

    const eventType = String(eventData.event_type || '');
    if (!updates.includes('*') && !updates.includes(eventType)) return { workflowData: [] };

    // Apply additional filters (restrictToUserIds, restrictToAssistantIds, restrictToChatIds)
    const filters = this.getNodeParameter('additionalFilters', 0, {}) as Record<string, string>;
    const body = rawBody as IDataObject;

    if (filters.restrictToUserIds?.trim()) {
      const allowed = filters.restrictToUserIds.split(',').map((s) => s.trim()).filter(Boolean);
      const userId = String(body.user_id ?? body.userId ?? '');
      if (allowed.length && !allowed.includes(userId)) return { workflowData: [] };
    }

    if (filters.restrictToAssistantIds?.trim()) {
      const allowed = filters.restrictToAssistantIds.split(',').map((s) => s.trim()).filter(Boolean);
      const assistant = body.assistant as IDataObject | undefined;
      const assistantId = String(body.assistant_id ?? assistant?.id ?? '');
      if (allowed.length && !allowed.includes(assistantId)) return { workflowData: [] };
    }

    if (filters.restrictToChatIds?.trim()) {
      const allowed = filters.restrictToChatIds.split(',').map((s) => s.trim()).filter(Boolean);
      const chat = body.chat as IDataObject | undefined;
      const chatId = String(body.chat_id ?? chat?.id ?? '');
      if (allowed.length && !allowed.includes(chatId)) return { workflowData: [] };
    }

    return {
      workflowData: [this.helpers.returnJsonArray([eventData as unknown as IDataObject])],
    };
  }

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const staticData = this.getWorkflowStaticData('node');
        return Boolean(staticData.webhookSubscriptionId);
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const credentials = (await this.getCredentials('bgosApi')) as BgosCreds | undefined;
        const baseUrl = credentials?.baseUrl ?? credentials?.apiUrl;
        const apiKey = credentials?.apiKey;
        if (!baseUrl || !apiKey) return true;

        const url = `${String(baseUrl).replace(/\/$/, '')}/api/v1/webhooks`;
        const webhookUrl = this.getNodeWebhookUrl('default');
        const updates = this.getNodeParameter('updates', 0) as string[];

        const data = (await this.helpers.httpRequest({
          method: 'POST',
          url,
          headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
          body: { webhookUrl, eventTypes: updates?.length ? updates : ['*'] },
          json: true,
        })) as { id?: number | string };
        if (data?.id != null) {
          const staticData = this.getWorkflowStaticData('node');
          staticData.webhookSubscriptionId = String(data.id);
        }
        return true;
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const staticData = this.getWorkflowStaticData('node');
        const subscriptionId = staticData.webhookSubscriptionId as string | undefined;
        const credentials = (await this.getCredentials('bgosApi')) as BgosCreds | undefined;
        const baseUrl = credentials?.baseUrl ?? credentials?.apiUrl;
        const apiKey = credentials?.apiKey;
        if (!subscriptionId || !baseUrl || !apiKey) return true;

        const url = `${String(baseUrl).replace(/\/$/, '')}/api/v1/webhooks/${subscriptionId}`;
        try {
          await this.helpers.httpRequest({
            method: 'DELETE',
            url,
            headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
            json: false,
          });
        } catch (error) {
          // Best-effort cleanup; ignore errors when deleting remote webhook
        }
        delete staticData.webhookSubscriptionId;
        return true;
      },
    },
  };
}
