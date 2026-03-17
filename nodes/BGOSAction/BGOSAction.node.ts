import {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  NodeConnectionTypes,
} from 'n8n-workflow';

import { handleEventByType } from './handler/eventHandler';

type BgosCreds = { baseUrl?: string; apiUrl?: string; apiKey?: string };

export class BGOSAction implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BGOS Action',
    name: 'bgosAction',
    icon: 'file:bgos.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: 'Process BGOS events',
    defaults: { name: 'BGOS Action' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'bgosApi',
        required: false,
        displayOptions: {
          show: {
            operation: [
              'pushEventToFrontend',
              'sendMessageBackend',
              'reportCallbackResult',
              'createAssistant',
              'updateAssistant',
              'deleteAssistant',
              'renameChat',
              'deleteChat',
              'saveChatHistory',
            ],
          },
        },
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Push Event to Frontend', value: 'pushEventToFrontend', description: 'Push a real-time event to the BGOS frontend via WebSocket (POST /webhook/{event_type}) — no auth required' },
          { name: 'Send Message to Agent', value: 'sendMessage', description: 'Send message event to Agent webhook (Ava)' },
          { name: 'Send Message to BGOS', value: 'sendMessageBackend', description: 'Send message to BGOS backend API (POST /api/v1/send-message)' },
          { name: 'Send Voice Message to BGOS', value: 'sendVoiceMessageBackend', description: 'Send voice message to BGOS backend API' },
          { name: 'Send File to BGOS', value: 'sendFileMessageBackend', description: 'Send file attachment(s) to BGOS backend API' },
          { name: 'Send Code Artifact to BGOS', value: 'sendCodeArtifactBackend', description: 'Send code artifact to BGOS backend API' },
          { name: 'Send Article to BGOS', value: 'sendArticleBackend', description: 'Send long-form article to BGOS backend API' },
          { name: 'Report Callback Result', value: 'reportCallbackResult', description: 'Report success/error after processing button click' },
          { name: 'Create Assistant', value: 'createAssistant', description: 'Create assistant via BGOS backend API' },
          { name: 'Update Assistant', value: 'updateAssistant', description: 'Update assistant via BGOS backend API' },
          { name: 'Delete Assistant', value: 'deleteAssistant', description: 'Delete assistant via BGOS backend API' },
          { name: 'Rename Chat', value: 'renameChat', description: 'Rename chat via BGOS backend API' },
          { name: 'Delete Chat', value: 'deleteChat', description: 'Delete chat via BGOS backend API' },
          { name: 'Save Chat History', value: 'saveChatHistory', description: 'Save messages via BGOS backend API (POST /messages/bulk)' },
        ],
        default: 'sendMessage',
        required: true,
        description: 'Select operation to perform',
      },
      {
        displayName: 'Event Type',
        name: 'pushEventType',
        type: 'options',
        options: [
          { name: 'message', value: 'message' },
          { name: 'edited_message', value: 'edited_message' },
          { name: 'voice_message', value: 'voice_message' },
          { name: 'new_chat', value: 'new_chat' },
          { name: 'chat_renamed', value: 'chat_renamed' },
          { name: 'new_assistant', value: 'new_assistant' },
          { name: 'voice_started', value: 'voice_started' },
          { name: 'voice_ended', value: 'voice_ended' },
          { name: 'reply_message', value: 'reply_message' },
          { name: 'button_clicked', value: 'button_clicked' },
          { name: 'message_deleted', value: 'message_deleted' },
          { name: 'chat_deleted', value: 'chat_deleted' },
        ],
        default: 'message',
        required: true,
        description: 'Which /webhook/{type} endpoint to call. Overrides event_type from input if set.',
        displayOptions: { show: { operation: ['pushEventToFrontend'] } },
      },
      {
        displayName: 'Assistant Webhook URL',
        name: 'webhookUrl',
        type: 'string',
        default: '',
        placeholder: 'https://n8n.example.com/webhook/ava',
        description: 'Override assistant webhook URL for Send Message to Agent. If empty, uses webhook from trigger event.',
        displayOptions: { show: { operation: ['sendMessage'] } },
      },
      {
        displayName: 'User ID',
        name: 'userId',
        type: 'string',
        default: '',
        placeholder: 'user_xxx',
        description: 'Override user ID. If empty, uses user_id from trigger event.',
      },
      {
        displayName: 'Callback Success',
        name: 'callbackSuccess',
        type: 'boolean',
        default: true,
        description: 'Set to false to report an error.',
        displayOptions: { show: { operation: ['reportCallbackResult'] } },
      },
      {
        displayName: 'Callback Error Message',
        name: 'callbackError',
        type: 'string',
        default: '',
        placeholder: 'Optional error message when success is false',
        displayOptions: { show: { operation: ['reportCallbackResult'] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i += 1) {
      const operation = this.getNodeParameter('operation', i) as string;
      try {
        const eventData = items[i].json as Record<string, unknown>;
        const rawEventType = eventData.event_type;
        const eventType = typeof rawEventType === 'string' ? rawEventType : String(rawEventType ?? '');
        if (!eventType) throw new Error('Event type (event_type) is required in input data');

        const creds = (await this.getCredentials('bgosApi')) as BgosCreds | undefined;
        const apiBaseUrl = creds?.baseUrl ?? creds?.apiUrl ?? '';
        const nodeParams = {
          operation,
          webhookUrl: String(this.getNodeParameter('webhookUrl', i, '') ?? ''),
          userId: String(this.getNodeParameter('userId', i, '') ?? ''),
          apiBaseUrl,
          apiKey: creds?.apiKey ?? '',
          callbackSuccess: Boolean(this.getNodeParameter('callbackSuccess', i, true)),
          callbackError: String(this.getNodeParameter('callbackError', i, '') ?? ''),
          pushEventType: operation === 'pushEventToFrontend'
            ? String(this.getNodeParameter('pushEventType', i, 'message') ?? 'message')
            : '',
        };

        const result = await handleEventByType.call(this, eventType, eventData, nodeParams);
        returnData.push({
          json: {
            ...(items[i].json as Record<string, unknown>),
            ...(result as Record<string, unknown>),
          } as IDataObject,
        });
      } catch (error) {
        returnData.push({
          json: {
            ...items[i].json,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      }
    }
    return [returnData];
  }
}
