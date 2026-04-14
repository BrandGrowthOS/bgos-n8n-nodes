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
				name: 'Create Message',
				value: 'createMessage',
				description: 'Send an assistant reply — saves to DB and pushes to frontend in real time',
				action: 'Create a message',
			},
			{
				name: 'Bulk Create Messages',
				value: 'bulkCreateMessages',
				description: 'Create multiple messages at once',
				action: 'Bulk create messages',
			},
			{
				name: 'Edit Message',
				value: 'editMessage',
				description: 'Edit an existing message',
				action: 'Edit a message',
			},
			{
				name: 'Delete Message',
				value: 'deleteMessage',
				description: 'Delete a message',
				action: 'Delete a message',
			},
		],
		default: 'createMessage',
	},
];

export const messageFields: INodeProperties[] = [
	// --- messageId (shared by editMessage, deleteMessage) ---
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['editMessage', 'deleteMessage'],
			},
		},
		description: 'The ID of the message',
	},

	// --- createMessage fields ---
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		description: 'The assistant ID sending this reply',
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
				operation: ['createMessage'],
			},
		},
		description: 'The chat ID to send the reply into',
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
		description: 'The reply text',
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
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		description: 'Who is sending the message',
	},
	{
		displayName: 'Files (JSON)',
		name: 'filesJson',
		type: 'json',
		required: false,
		default: '',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['createMessage'],
			},
		},
		description: 'Optional JSON array of file objects to attach. Each object must have: fileName (string), fileData (URL string), fileMimeType (string), isImage (boolean), isVideo (boolean), isAudio (boolean), isDocument (boolean). You can pass {{ $json.files }} directly from the BGOS Trigger output.',
	},

	// --- bulkCreateMessages fields ---
	{
		displayName: 'Messages JSON',
		name: 'messagesJson',
		type: 'json',
		required: true,
		default: '[{"chatId":0,"sender":"assistant","text":"Hello"}]',
		displayOptions: {
			show: {
				resource: ['message'],
				operation: ['bulkCreateMessages'],
			},
		},
		description: 'JSON array of message objects. Each object must have: chatId (number), sender ("user" | "assistant"), text (string). Optional: sentDate (ISO string).',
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
		description: 'The new message text',
	},
];
