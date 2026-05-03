import {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  NodeConnectionTypes,
  NodeOperationError,
} from 'n8n-workflow';

import { handleEventByType } from './handler/eventHandler';

type BgosCreds = { baseUrl?: string; apiUrl?: string; apiKey?: string };

type NodeParams = {
  operation: string;
  resource?: string;
  userId?: string;
  apiBaseUrl?: string;
  apiKey?: string;
  assistantId?: string;
  chatId?: string;
  messageText?: string;
  fileId?: string;
  sender?: string;
  options?: string;
  deleteMessageId?: string;
  chatTitle?: string;
  messages?: string;
  assistantName?: string;
  assistantSubtitle?: string;
  assistantAvatarUrl?: string;
  assistantWebhookUrl?: string;
  assistantCode?: string;
  binaryPropertyName?: string;
  uploadFileName?: string;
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

export class BGOSAction implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BGOS Action',
    name: 'bgosAction',
    icon: 'file:bgos.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    description: 'Interact with the BGOS platform',
    defaults: { name: 'BGOS Action' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'bgosApi',
        required: true,
      },
    ],
    properties: [
      // ── Resource ─────────────────────────────────────────────────────────
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Assistant', value: 'assistant' },
          { name: 'Callback', value: 'callback' },
          { name: 'Chat', value: 'chat' },
          { name: 'File', value: 'file' },
          { name: 'Message', value: 'message' },
          { name: 'Peer Agent', value: 'peerAgent' },
        ],
        default: 'message',
      },

      // ── Message operations ────────────────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['message'] } },
        options: [
          {
            name: 'Delete a Message',
            value: 'deleteMessage',
            description: 'Delete a message from a chat',
            action: 'Delete a message',
          },
          {
            name: 'Send a Message',
            value: 'sendMessage',
            description: 'Send an assistant reply to the user with optional file attachment',
            action: 'Send a message',
          },
        ],
        default: 'sendMessage',
        required: true,
      },

      // ── Chat operations ───────────────────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['chat'] } },
        options: [
          {
            name: 'Delete a Chat',
            value: 'deleteChat',
            description: 'Delete a chat',
            action: 'Delete a chat',
          },
          {
            name: 'Save Chat History',
            value: 'saveChatHistory',
            description: 'Bulk-save messages to a chat',
            action: 'Save chat history',
          },
          {
            name: 'Set Title on a Chat',
            value: 'renameChat',
            description: 'Rename a chat',
            action: 'Set title on a chat',
          },
        ],
        default: 'renameChat',
        required: true,
      },

      // ── Assistant operations ──────────────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['assistant'] } },
        options: [
          {
            name: 'Create an Assistant',
            value: 'createAssistant',
            description: 'Create a new assistant',
            action: 'Create an assistant',
          },
          {
            name: 'Delete an Assistant',
            value: 'deleteAssistant',
            description: 'Delete an assistant',
            action: 'Delete an assistant',
          },
          {
            name: 'Update an Assistant',
            value: 'updateAssistant',
            description: 'Update an existing assistant',
            action: 'Update an assistant',
          },
        ],
        default: 'createAssistant',
        required: true,
      },

      // ── File operations ───────────────────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['file'] } },
        options: [
          {
            name: 'Upload a File',
            value: 'uploadFile',
            description: 'Upload a binary file (image, video, document) and get back a file ID',
            action: 'Upload a file',
          },
        ],
        default: 'uploadFile',
        required: true,
      },

      // ── Peer Agent operations (cross-channel a2a, see capabilities §11) ───
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['peerAgent'] } },
        options: [
          {
            name: 'List Peers',
            value: 'listPeers',
            description:
              'Discover the user’s other assistants on this BGOS account. Each entry includes an `introduced` flag — false means the user has not enabled this caller→target row in the Agent Permissions matrix and `Send to Peer` will return `requires_introduction`.',
            action: 'List discoverable peer assistants',
          },
          {
            name: 'Send to Peer',
            value: 'sendToPeer',
            description:
              'Send a one-shot message into another assistant’s side-thread. The user sees the exchange unfold inline as a SideConversationCard anchored to `parentMessageId`. Pass `waitForReply: true` to block until the peer replies (server cap 85s — DO NOT retry on timeout, the message is already saved).',
            action: 'Send a message to a peer assistant',
          },
          {
            name: 'Complete Peer Thread',
            value: 'completePeerThread',
            description:
              'Close the active conversation between this assistant and a peer. The optional summary becomes the collapsed-state caption on the SideConversationCard.',
            action: 'Close an active peer conversation',
          },
          {
            name: 'Peer Status',
            value: 'peerStatus',
            description:
              'Check whether a peer is online and whether this assistant has an open conversation with them. Useful before `Send to Peer` to know if the peer will see the message immediately or only on next reconnect.',
            action: 'Check peer presence',
          },
        ],
        default: 'listPeers',
        required: true,
      },

      // ── Callback operations ───────────────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['callback'] } },
        options: [
          {
            name: 'Answer a Callback',
            value: 'answerCallback',
            description: 'Report success or failure after processing a button click',
            action: 'Answer a callback',
          },
        ],
        default: 'answerCallback',
        required: true,
      },

      // ── Send a Message: required fields ───────────────────────────────────
      {
        displayName: 'Assistant ID',
        name: 'assistantId',
        type: 'string',
        default: '',
        placeholder: '42',
        description: 'ID of the assistant sending the message. Falls back to assistantId / assistant_id from input data.',
        displayOptions: { show: { resource: ['message'], operation: ['sendMessage'] } },
      },
      {
        displayName: 'Chat ID',
        name: 'chatId',
        type: 'string',
        default: '',
        placeholder: '123',
        description: 'ID of the target chat. Falls back to chatId / chat_id from input data.',
        displayOptions: { show: { resource: ['message'], operation: ['sendMessage'] } },
      },
      {
        displayName: 'Text',
        name: 'messageText',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        placeholder: 'Hello! How can I help you?',
        description: 'Message text. Required when no file is attached.',
        displayOptions: { show: { resource: ['message'], operation: ['sendMessage'] } },
      },

      // ── Send a Message: additional fields ─────────────────────────────────
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { resource: ['message'], operation: ['sendMessage'] } },
        options: [
          {
            displayName: 'File ID',
            name: 'fileId',
            type: 'string',
            default: '',
            placeholder: 'abc-123',
            description: 'ID of a previously uploaded file to attach (image, video, or document). Use the "Upload a File" operation first to get the file ID.',
          },
          {
            displayName: 'Sender',
            name: 'sender',
            type: 'options',
            default: 'assistant',
            options: [
              { name: 'Assistant', value: 'assistant' },
              { name: 'User', value: 'user' },
            ],
            description: 'Who is sending the message',
          },
          {
            displayName: 'Interactive Buttons (JSON)',
            name: 'options',
            type: 'string',
            default: '',
            placeholder: '[{"label":"Yes","value":"yes"},{"label":"No","value":"no"}]',
            description: 'JSON array of button options to display with the message',
          },
        ],
      },

      // ── Delete a Message ──────────────────────────────────────────────────
      {
        displayName: 'Message ID',
        name: 'deleteMessageId',
        type: 'string',
        default: '',
        placeholder: '456',
        description: 'ID of the message to delete. Falls back to message_id / messageId from input data.',
        displayOptions: { show: { resource: ['message'], operation: ['deleteMessage'] } },
      },

      // ── Chat: Set Title fields ────────────────────────────────────────────
      {
        displayName: 'Chat ID',
        name: 'chatId',
        type: 'string',
        default: '',
        placeholder: '123',
        description: 'ID of the chat. Falls back to chat_id / chat.id from input data.',
        displayOptions: { show: { resource: ['chat'], operation: ['renameChat', 'deleteChat', 'saveChatHistory'] } },
      },
      {
        displayName: 'New Title',
        name: 'chatTitle',
        type: 'string',
        default: '',
        placeholder: 'My chat',
        description: 'New title for the chat.',
        displayOptions: { show: { resource: ['chat'], operation: ['renameChat'] } },
      },
      {
        displayName: 'Messages (JSON)',
        name: 'messages',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        placeholder: '[{"sender":"assistant","text":"Hello","chatId":123}]',
        description: 'JSON array of messages to bulk-save. Falls back to messages / message from input data.',
        displayOptions: { show: { resource: ['chat'], operation: ['saveChatHistory'] } },
      },

      // ── Assistant fields ──────────────────────────────────────────────────
      {
        displayName: 'Assistant ID',
        name: 'assistantId',
        type: 'string',
        default: '',
        placeholder: '42',
        description: 'ID of the assistant to update or delete. Falls back to assistant_id / assistant.id from input data.',
        displayOptions: { show: { resource: ['assistant'], operation: ['updateAssistant', 'deleteAssistant'] } },
      },
      {
        displayName: 'Name',
        name: 'assistantName',
        type: 'string',
        default: '',
        placeholder: 'Ava',
        description: 'Assistant name.',
        displayOptions: { show: { resource: ['assistant'], operation: ['createAssistant', 'updateAssistant'] } },
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { resource: ['assistant'], operation: ['createAssistant', 'updateAssistant'] } },
        options: [
          {
            displayName: 'Avatar URL',
            name: 'assistantAvatarUrl',
            type: 'string',
            default: '',
            placeholder: 'https://example.com/avatar.png',
            description: 'Assistant avatar URL.',
          },
          {
            displayName: 'Code',
            name: 'assistantCode',
            type: 'string',
            default: '',
            placeholder: 'ava',
            description: 'Assistant code/identifier.',
          },
          {
            displayName: 'Subtitle',
            name: 'assistantSubtitle',
            type: 'string',
            default: '',
            placeholder: 'Your personal assistant',
            description: 'Assistant subtitle.',
          },
          {
            displayName: 'Webhook URL',
            name: 'assistantWebhookUrl',
            type: 'string',
            default: '',
            placeholder: 'https://n8n.example.com/webhook/ava',
            description: 'Assistant webhook URL.',
          },
        ],
      },

      // ── File: Upload a File fields ────────────────────────────────────────
      {
        displayName: 'Binary Property',
        name: 'binaryPropertyName',
        type: 'string',
        default: 'data',
        placeholder: 'data',
        description: 'Name of the binary property on the input item that contains the file to upload.',
        displayOptions: { show: { resource: ['file'], operation: ['uploadFile'] } },
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { resource: ['file'], operation: ['uploadFile'] } },
        options: [
          {
            displayName: 'File Name',
            name: 'uploadFileName',
            type: 'string',
            default: '',
            placeholder: 'document.pdf',
            description: 'Override the file name. If empty, uses the binary data file name.',
          },
        ],
      },

      // ── Callback: Answer a Callback fields ────────────────────────────────
      {
        displayName: 'Message ID',
        name: 'messageId',
        type: 'string',
        default: '',
        placeholder: '456',
        description: 'ID of the message that contained the clicked button. Falls back to message_id from input data.',
        displayOptions: { show: { resource: ['callback'], operation: ['answerCallback'] } },
      },
      {
        displayName: 'Option ID',
        name: 'optionId',
        type: 'string',
        default: '',
        placeholder: '789',
        description: 'ID of the button option that was clicked. Falls back to option_id from input data.',
        displayOptions: { show: { resource: ['callback'], operation: ['answerCallback'] } },
      },
      {
        displayName: 'Success',
        name: 'callbackSuccess',
        type: 'boolean',
        default: true,
        description: 'Whether button processing succeeded. Set to false to report an error.',
        displayOptions: { show: { resource: ['callback'], operation: ['answerCallback'] } },
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { resource: ['callback'], operation: ['answerCallback'] } },
        options: [
          {
            displayName: 'Error Message',
            name: 'callbackError',
            type: 'string',
            default: '',
            placeholder: 'Something went wrong',
            description: 'Error message to show when Success is false.',
          },
        ],
      },

      // ── Peer Agent: shared fields ─────────────────────────────────────────
      {
        displayName: 'Caller Assistant ID',
        name: 'callerAssistantId',
        type: 'string',
        default: '',
        placeholder: '42',
        required: true,
        description:
          'Assistant ID of THIS workflow’s agent (the caller). Sent as the X-Caller-Assistant-Id header — backend uses it to enforce the introduction matrix and stamp the inbound peer message with the originator. Falls back to assistantId / assistant_id from input data.',
        displayOptions: { show: { resource: ['peerAgent'] } },
      },

      // ── Send to Peer: required fields ─────────────────────────────────────
      {
        displayName: 'Target Assistant ID',
        name: 'targetAssistantId',
        type: 'string',
        default: '',
        placeholder: '99',
        required: true,
        description:
          'Assistant ID of the peer to send to. Get this from a "List Peers" call earlier in the workflow.',
        displayOptions: { show: { resource: ['peerAgent'], operation: ['sendToPeer'] } },
      },
      {
        displayName: 'Parent Message ID',
        name: 'parentMessageId',
        type: 'string',
        default: '',
        placeholder: '12345',
        required: true,
        description:
          'A message ID in the caller’s chat that anchors the SideConversationCard. Typically the id of a "Looping in <peer>..." reply you sent first (so the card visually attaches to that reply).',
        displayOptions: { show: { resource: ['peerAgent'], operation: ['sendToPeer'] } },
      },
      {
        displayName: 'Text',
        name: 'peerMessageText',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        required: true,
        placeholder: 'Hey, can you create that S3 bucket?',
        description: 'Message body for the peer agent.',
        displayOptions: { show: { resource: ['peerAgent'], operation: ['sendToPeer'] } },
      },
      {
        displayName: 'Wait For Reply',
        name: 'waitForReply',
        type: 'boolean',
        default: false,
        description:
          'Block until the peer replies. Server cap is 85s. DO NOT retry on timeout — the message is already saved. If you need the reply later, instead poll GET /api/v1/peers/threads/{parentMessageId}.',
        displayOptions: { show: { resource: ['peerAgent'], operation: ['sendToPeer'] } },
      },
      {
        displayName: 'Send to Peer — Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { resource: ['peerAgent'], operation: ['sendToPeer'] } },
        options: [
          {
            displayName: 'Timeout Seconds',
            name: 'timeoutSeconds',
            type: 'number',
            default: 60,
            description:
              'How long to wait when Wait For Reply is on. Server cap is 85s. Default 60s.',
          },
          {
            displayName: 'Turn State',
            name: 'turnState',
            type: 'options',
            default: 'expecting_reply',
            options: [
              { name: 'Expecting Reply', value: 'expecting_reply' },
              { name: 'More Coming', value: 'more_coming' },
              { name: 'Final', value: 'final' },
            ],
            description:
              'Lifecycle hint. Default expecting_reply yields the turn to the peer. more_coming keeps the turn for back-to-back updates. final closes the conversation server-side.',
          },
        ],
      },

      // ── Peer Status: required fields ──────────────────────────────────────
      {
        displayName: 'Peer Assistant ID',
        name: 'peerAssistantId',
        type: 'string',
        default: '',
        placeholder: '99',
        required: true,
        description:
          'Assistant ID of the peer to check status for (or close the conversation with).',
        displayOptions: {
          show: {
            resource: ['peerAgent'],
            operation: ['peerStatus', 'completePeerThread'],
          },
        },
      },

      // ── Complete Peer Thread: optional summary ────────────────────────────
      {
        displayName: 'Summary',
        name: 'peerSummary',
        type: 'string',
        typeOptions: { rows: 2 },
        default: '',
        placeholder: 'Hades created bgos-dev-uploads in us-east-1, public access blocked',
        description:
          'One-line synthesis of what the peer accomplished — becomes the collapsed-state caption on the SideConversationCard. Strongly recommended; without it the UI shows a generic “Conversation completed”. Max 1024 chars.',
        displayOptions: {
          show: { resource: ['peerAgent'], operation: ['completePeerThread'] },
        },
      },

      // ── Shared: User ID ───────────────────────────────────────────────────
      {
        displayName: 'User ID',
        name: 'userId',
        type: 'string',
        default: '',
        placeholder: 'user_xxx',
        description: 'Override the user ID. If empty, falls back to user_id from the input data.',
        displayOptions: {
          show: {
            resource: ['chat', 'assistant', 'callback', 'file'],
          },
        },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i += 1) {
      const operation = this.getNodeParameter('operation', i) as string;
      const resource = this.getNodeParameter('resource', i) as string;

      try {
        const eventData = items[i].json as Record<string, unknown>;
        const rawEventType = eventData.event_type;
        const eventType = typeof rawEventType === 'string' ? rawEventType : String(rawEventType ?? '');

        const creds = (await this.getCredentials('bgosApi').catch(() => undefined)) as BgosCreds | undefined;
        const apiBaseUrl = creds?.baseUrl ?? creds?.apiUrl ?? '';

        const additionalFields = (this.getNodeParameter('additionalFields', i, {}) as Record<string, unknown>);

        const nodeParams: NodeParams = {
          operation,
          resource,
          apiBaseUrl,
          apiKey: creds?.apiKey ?? '',
        };

        if (operation === 'sendMessage') {
          nodeParams.assistantId = String(this.getNodeParameter('assistantId', i, '') ?? '');
          nodeParams.chatId = String(this.getNodeParameter('chatId', i, '') ?? '');
          nodeParams.messageText = String(this.getNodeParameter('messageText', i, '') ?? '');
          nodeParams.fileId = String(additionalFields.fileId ?? '');
          nodeParams.sender = String(additionalFields.sender ?? 'assistant');
          nodeParams.options = String(additionalFields.options ?? '');
        }

        if (operation === 'deleteMessage') {
          nodeParams.deleteMessageId = String(this.getNodeParameter('deleteMessageId', i, '') ?? '');
        }

        if (['renameChat', 'deleteChat', 'saveChatHistory'].includes(operation)) {
          nodeParams.userId = String(this.getNodeParameter('userId', i, '') ?? '');
          nodeParams.chatId = String(this.getNodeParameter('chatId', i, '') ?? '');
        }

        if (operation === 'renameChat') {
          nodeParams.chatTitle = String(this.getNodeParameter('chatTitle', i, '') ?? '');
        }

        if (operation === 'saveChatHistory') {
          nodeParams.messages = String(this.getNodeParameter('messages', i, '') ?? '');
        }

        if (['createAssistant', 'updateAssistant', 'deleteAssistant'].includes(operation)) {
          nodeParams.userId = String(this.getNodeParameter('userId', i, '') ?? '');
        }

        if (['updateAssistant', 'deleteAssistant'].includes(operation)) {
          nodeParams.assistantId = String(this.getNodeParameter('assistantId', i, '') ?? '');
        }

        if (['createAssistant', 'updateAssistant'].includes(operation)) {
          nodeParams.assistantName = String(this.getNodeParameter('assistantName', i, '') ?? '');
          nodeParams.assistantSubtitle = String(additionalFields.assistantSubtitle ?? '');
          nodeParams.assistantAvatarUrl = String(additionalFields.assistantAvatarUrl ?? '');
          nodeParams.assistantWebhookUrl = String(additionalFields.assistantWebhookUrl ?? '');
          nodeParams.assistantCode = String(additionalFields.assistantCode ?? '');
        }

        if (operation === 'uploadFile') {
          nodeParams.binaryPropertyName = String(this.getNodeParameter('binaryPropertyName', i, 'data') ?? 'data');
          nodeParams.userId = String(this.getNodeParameter('userId', i, '') ?? '');
          nodeParams.uploadFileName = String(additionalFields.uploadFileName ?? '');
        }

        if (operation === 'answerCallback') {
          nodeParams.messageId = String(this.getNodeParameter('messageId', i, '') ?? '');
          nodeParams.optionId = String(this.getNodeParameter('optionId', i, '') ?? '');
          nodeParams.userId = String(this.getNodeParameter('userId', i, '') ?? '');
          nodeParams.callbackSuccess = Boolean(this.getNodeParameter('callbackSuccess', i, true));
          nodeParams.callbackError = String(additionalFields.callbackError ?? '');
        }

        if (
          operation === 'listPeers' ||
          operation === 'sendToPeer' ||
          operation === 'completePeerThread' ||
          operation === 'peerStatus'
        ) {
          nodeParams.callerAssistantId = String(
            this.getNodeParameter('callerAssistantId', i, '') ?? '',
          );
        }
        if (operation === 'sendToPeer') {
          nodeParams.targetAssistantId = String(
            this.getNodeParameter('targetAssistantId', i, '') ?? '',
          );
          nodeParams.parentMessageId = String(
            this.getNodeParameter('parentMessageId', i, '') ?? '',
          );
          nodeParams.peerMessageText = String(
            this.getNodeParameter('peerMessageText', i, '') ?? '',
          );
          nodeParams.waitForReply = Boolean(
            this.getNodeParameter('waitForReply', i, false),
          );
          nodeParams.peerTimeoutSeconds =
            additionalFields.timeoutSeconds !== undefined
              ? Number(additionalFields.timeoutSeconds)
              : undefined;
          nodeParams.peerTurnState =
            (additionalFields.turnState as string | undefined) ?? undefined;
        }
        if (operation === 'peerStatus' || operation === 'completePeerThread') {
          nodeParams.peerAssistantId = String(
            this.getNodeParameter('peerAssistantId', i, '') ?? '',
          );
        }
        if (operation === 'completePeerThread') {
          nodeParams.peerSummary = String(
            this.getNodeParameter('peerSummary', i, '') ?? '',
          );
        }

        const result = await handleEventByType.call(this, eventType, eventData, nodeParams);
        returnData.push({
          json: {
            ...(items[i].json as Record<string, unknown>),
            ...(result as Record<string, unknown>),
          } as IDataObject,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              ...(items[i].json as Record<string, unknown>),
              success: false,
              error: message,
            },
          });
          continue;
        }
        throw new NodeOperationError(this.getNode(), message, { itemIndex: i });
      }
    }
    return [returnData];
  }
}
