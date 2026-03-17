import {
  IDataObject,
  IWebhookFunctions,
  IHookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookResponseData,
  NodeConnectionTypes,
} from 'n8n-workflow';

import { getMockEventData } from './stubs';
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
      { name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' },
    ],
    properties: [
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
    ],
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const rawBody = this.getBodyData() as IDataObject | undefined;
    const updates = this.getNodeParameter('updates', 0) as string[];
    const workflowId = String(this.getWorkflow().id ?? 'default');

    if (isRateLimited(workflowId)) return { workflowData: [] };

    let eventData: BGOSTriggerPayload;
    if (rawBody && (rawBody as IDataObject).event_type) {
      eventData = rawBody as unknown as BGOSTriggerPayload;
    } else {
      eventData = getMockEventData('message') as unknown as BGOSTriggerPayload;
    }

    const eventType = String(eventData.event_type || '');
    if (!updates.includes('*') && !updates.includes(eventType)) return { workflowData: [] };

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
