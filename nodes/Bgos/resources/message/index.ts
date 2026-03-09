import type { INodeProperties } from 'n8n-workflow';

export const messageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['message'],
			},
		},
		options: [
			{
				name: 'Send Message',
				value: 'sendMessage',
				description: 'Send a message via assistant webhook pipeline',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/send-message',
					},
				},
				action: 'Send a message',
			},
			{
				name: 'Create Message',
				value: 'createMessage',
				description: 'Create a message directly in a chat',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/messages',
					},
				},
				action: 'Create a message',
			},
			{
				name: 'Bulk Create Messages',
				value: 'bulkCreateMessages',
				description: 'Create multiple messages at once',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/messages/bulk',
					},
				},
				action: 'Bulk create messages',
			},
			{
				name: 'Edit Message',
				value: 'editMessage',
				description: 'Edit an existing message',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/messages/{{$parameter.messageId}}',
					},
				},
				action: 'Edit a message',
			},
			{
				name: 'Delete Message',
				value: 'deleteMessage',
				description: 'Delete a message',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/v1/messages/{{$parameter.messageId}}',
					},
				},
				action: 'Delete a message',
			},
			{
				name: 'Button Callback',
				value: 'buttonCallback',
				description: 'Trigger a button callback on a message',
				routing: {
					request: {
						method: 'POST',
						url: '=/api/v1/messages/{{$parameter.messageId}}/callback',
					},
				},
				action: 'Trigger button callback',
			},
			{
				name: 'Send Webhook Message',
				value: 'sendWebhookMessage',
				description: 'Send a message via webhook (saves to DB + pushes via WebSocket for real-time)',
				routing: {
					request: {
						method: 'POST',
						url: '/webhook/message',
					},
				},
				action: 'Send a webhook message',
			},
			{
				name: 'Edit Webhook Message',
				value: 'editWebhookMessage',
				description: 'Edit a message via webhook (updates DB + pushes via WebSocket for real-time)',
				routing: {
					request: {
						method: 'POST',
						url: '/webhook/edited_message',
					},
				},
				action: 'Edit a webhook message',
			},
		],
		default: 'sendMessage',
	},
];

export const messageFields: INodeProperties[] = [
	// --- messageId (shared by editMessage, deleteMessage, buttonCallback) ---
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editMessage', 'deleteMessage', 'buttonCallback'],
			},
		},
		description: 'The ID of the message',
	},
	// --- sendMessage fields ---
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'assistantId',
			},
		},
		description: 'The assistant ID to send the message through',
	},
	{
		displayName: 'Chat ID',
		name: 'chatId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'chatId',
			},
		},
		description: 'The chat ID',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'text',
			},
		},
		description: 'The message text',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendMessage'],
			},
		},
		options: [
			{
				displayName: 'Sender',
				name: 'sender',
				type: 'options',
				default: 'user',
				options: [
					{ name: 'User', value: 'user' },
					{ name: 'Assistant', value: 'assistant' },
				],
				routing: { send: { type: 'body', property: 'sender' } },
			},
			{
				displayName: 'Has Attachment',
				name: 'hasAttachment',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'hasAttachment' } },
			},
			{
				displayName: 'Audio Duration',
				name: 'audioDuration',
				type: 'number',
				default: 0,
				routing: { send: { type: 'body', property: 'audioDuration' } },
			},
			{
				displayName: 'Artifact Code',
				name: 'artifactCode',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'artifactCode' } },
			},
			{
				displayName: 'Is Code',
				name: 'isCode',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'isCode' } },
			},
			{
				displayName: 'Is Article',
				name: 'isArticle',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'isArticle' } },
			},
			{
				displayName: 'Article Text',
				name: 'articleText',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'articleText' } },
			},
			{
				displayName: 'Is Multi Response',
				name: 'isMultiResponse',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'isMultiResponse' } },
			},
			{
				displayName: 'Is Mixed Attachments',
				name: 'isMixedAttachments',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'isMixedAttachments' } },
			},
			{
				displayName: 'Is Audio Message',
				name: 'isAudioMessage',
				type: 'boolean',
				default: false,
				routing: { send: { type: 'body', property: 'isAudioMessage' } },
			},
			{
				displayName: 'Audio Data',
				name: 'audioData',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'audioData' } },
			},
			{
				displayName: 'Audio File Name',
				name: 'audioFileName',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'audioFileName' } },
			},
			{
				displayName: 'Audio MIME Type',
				name: 'audioMimeType',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'audioMimeType' } },
			},
		],
	},
	// --- createMessage fields ---
	{
		displayName: 'Chat ID',
		name: 'chatId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'chatId',
			},
		},
		description: 'The chat ID',
	},
	{
		displayName: 'Sender',
		name: 'sender',
		type: 'options',
		required: true,
		default: 'user',
		options: [
			{ name: 'User', value: 'user' },
			{ name: 'Assistant', value: 'assistant' },
		],
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'sender',
			},
		},
		description: 'Who sent the message',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'text',
			},
		},
		description: 'The message text',
	},
	// --- bulkCreateMessages fields ---
	{
		displayName: 'Messages JSON',
		name: 'messagesJson',
		type: 'json',
		required: true,
		default: '[]',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['bulkCreateMessages'],
			},
		},
		description: 'JSON array of message objects with chatId, sender, text fields',
		routing: {
			send: {
				type: 'body',
				property: '__toRoot',
			},
		},
	},
	// --- editMessage fields ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
			},
		},
		description: 'The user ID (for ownership validation)',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'text',
			},
		},
		description: 'The new message text',
	},
	// --- buttonCallback fields ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['buttonCallback'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
			},
		},
		description: 'The user ID',
	},
	{
		displayName: 'Option ID',
		name: 'optionId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['buttonCallback'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'optionId',
			},
		},
		description: 'The message option ID to trigger',
	},
	// =====================================================================
	// sendWebhookMessage fields
	// POST /webhook/message — saves to DB + pushes via WebSocket
	// =====================================================================
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'user_id',
			},
		},
		description: 'The user ID (used for WebSocket room targeting)',
	},
	{
		displayName: 'Chat ID',
		name: 'chatId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'chat_id',
			},
		},
		description: 'The chat ID to send the message to',
	},
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'assistant.id',
			},
		},
		description: 'The assistant ID sending this message',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'text',
			},
		},
		description: 'The message text',
	},
	{
		// Hidden field: also send text inside the nested message object
		displayName: 'Message Text (Auto)',
		name: 'messageText',
		type: 'hidden',
		default: '={{$parameter.text}}',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'message.text',
			},
		},
	},
	{
		// Hidden field: auto-send current timestamp so sentDate is never Invalid Date
		displayName: 'Timestamp (Auto)',
		name: 'timestampAuto',
		type: 'hidden',
		default: '={{$now.toISO()}}',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'timestamp',
			},
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['sendWebhookMessage'],
			},
		},
		options: [
			{
				displayName: 'Assistant Name',
				name: 'assistantName',
				type: 'string',
				default: 'Assistant',
				description: 'Name of the assistant (sent in the webhook payload)',
				routing: { send: { type: 'body', property: 'assistant.name' } },
			},
			{
				displayName: 'Chat Title',
				name: 'chatTitle',
				type: 'string',
				default: 'Chat',
				description: 'Title of the chat (sent in the webhook payload)',
				routing: { send: { type: 'body', property: 'chat.title' } },
			},
			{
				displayName: 'Chat ID in Chat Object',
				name: 'chatObjectId',
				type: 'string',
				default: '',
				description: 'Chat ID for the nested chat object (defaults to the main Chat ID if empty)',
				routing: { send: { type: 'body', property: 'chat.id' } },
			},
			{
				displayName: 'Event Type',
				name: 'eventType',
				type: 'string',
				default: 'message',
				description: 'The event_type field value',
				routing: { send: { type: 'body', property: 'event_type' } },
			},
			{
				displayName: 'Timestamp',
				name: 'timestamp',
				type: 'string',
				default: '',
				description: 'ISO 8601 timestamp (defaults to current time if empty)',
				routing: { send: { type: 'body', property: 'timestamp' } },
			},
			{
				displayName: 'Sender',
				name: 'sender',
				type: 'options',
				default: 'assistant',
				options: [
					{ name: 'User', value: 'user' },
					{ name: 'Assistant', value: 'assistant' },
				],
				description: 'Who sent the message',
				routing: { send: { type: 'body', property: 'sender' } },
			},
		],
	},
	// =====================================================================
	// editWebhookMessage fields
	// POST /webhook/edited_message — updates DB + pushes via WebSocket
	// =====================================================================
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'user_id',
			},
		},
		description: 'The user ID (used for WebSocket room targeting)',
	},
	{
		displayName: 'Chat ID',
		name: 'chatId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'chat_id',
			},
		},
		description: 'The chat ID containing the message',
	},
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'message_id',
			},
		},
		description: 'The ID of the message to edit',
	},
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'assistant.id',
			},
		},
		description: 'The assistant ID',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'text',
			},
		},
		description: 'The new message text',
	},
	{
		// Hidden field: also send text and id inside the nested message object
		displayName: 'Message Text (Auto)',
		name: 'messageText',
		type: 'hidden',
		default: '={{$parameter.text}}',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'message.text',
			},
		},
	},
	{
		// Hidden field: copy messageId into the nested message object
		displayName: 'Message ID (Auto)',
		name: 'messageIdNested',
		type: 'hidden',
		default: '={{$parameter.messageId}}',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'message.id',
			},
		},
	},
	{
		// Hidden field: auto-send current timestamp so sentDate is never Invalid Date
		displayName: 'Timestamp (Auto)',
		name: 'timestampAuto',
		type: 'hidden',
		default: '={{$now.toISO()}}',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'timestamp',
			},
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editWebhookMessage'],
			},
		},
		options: [
			{
				displayName: 'Assistant Name',
				name: 'assistantName',
				type: 'string',
				default: 'Assistant',
				description: 'Name of the assistant (sent in the webhook payload)',
				routing: { send: { type: 'body', property: 'assistant.name' } },
			},
			{
				displayName: 'Chat Title',
				name: 'chatTitle',
				type: 'string',
				default: 'Chat',
				description: 'Title of the chat (sent in the webhook payload)',
				routing: { send: { type: 'body', property: 'chat.title' } },
			},
			{
				displayName: 'Chat ID in Chat Object',
				name: 'chatObjectId',
				type: 'string',
				default: '',
				description: 'Chat ID for the nested chat object (defaults to the main Chat ID if empty)',
				routing: { send: { type: 'body', property: 'chat.id' } },
			},
			{
				displayName: 'Event Type',
				name: 'eventType',
				type: 'string',
				default: 'edited_message',
				description: 'The event_type field value',
				routing: { send: { type: 'body', property: 'event_type' } },
			},
			{
				displayName: 'Timestamp',
				name: 'timestamp',
				type: 'string',
				default: '',
				description: 'ISO 8601 timestamp (defaults to current time if empty)',
				routing: { send: { type: 'body', property: 'timestamp' } },
			},
		],
	},
];


