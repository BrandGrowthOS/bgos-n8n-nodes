import type { INodeProperties } from 'n8n-workflow';

export const chatOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['chat'],
			},
		},
		options: [
			{
				name: 'Create Chat',
				value: 'createChat',
				description: 'Create a new chat',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/chats',
					},
				},
				action: 'Create a chat',
			},
		{
			name: 'Get Chat',
			value: 'getChat',
			description: 'Get a chat by ID',
			routing: {
				request: {
					method: 'GET',
					url: '=/api/v1/chats/{{$parameter.chatId}}',
				},
			},
			action: 'Get a chat',
		},
			{
				name: 'Rename Chat',
				value: 'renameChat',
				description: 'Rename a chat',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/chats/{{$parameter.chatId}}/title',
					},
				},
				action: 'Rename a chat',
			},
			{
				name: 'Delete Chat',
				value: 'deleteChat',
				description: 'Delete a chat',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/v1/chats/{{$parameter.chatId}}',
					},
				},
				action: 'Delete a chat',
			},
			{
				name: 'Get Messages',
				value: 'getMessages',
				description: 'Get messages from a chat',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/chats/{{$parameter.chatId}}/messages',
					},
				},
				action: 'Get messages from a chat',
			},
			{
				name: 'Get Unread Counts',
				value: 'getUnread',
				description: 'Get unread message counts for a user',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/chats/unread/{{$parameter.userId}}',
					},
				},
				action: 'Get unread counts',
			},
			{
				name: 'Increment Unread',
				value: 'incrementUnread',
				description: 'Increment unread counter for a chat',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/chats/{{$parameter.chatId}}/unread',
					},
				},
				action: 'Increment unread counter',
			},
			{
				name: 'Mark as Read',
				value: 'markAsRead',
				description: 'Reset unread counter for a chat',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/chats/{{$parameter.chatId}}/unread/reset',
					},
				},
				action: 'Mark chat as read',
			},
		],
		default: 'createChat',
	},
];

export const chatFields: INodeProperties[] = [
	// --- chatId (shared by many ops) ---
	{
		displayName: 'Chat ID',
		name: 'chatId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['getChat', 'renameChat', 'deleteChat', 'getMessages', 'incrementUnread', 'markAsRead'],
			},
		},
		description: 'The chat ID',
	},
	// --- userId (shared by multiple ops) ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['getChat', 'getMessages', 'getUnread', 'markAsRead'],
			},
		},
		description: 'The user ID',
	},
	// --- createChat fields ---
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['createChat'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'assistantId',
			},
		},
		description: 'The assistant ID to create the chat under',
	},
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['createChat'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'title',
			},
		},
		description: 'Optional chat title',
	},
	// --- renameChat fields ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['renameChat'],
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
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['renameChat'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'title',
			},
		},
		description: 'The new chat title',
	},
	// --- incrementUnread userId body ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['incrementUnread'],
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
	// --- markAsRead body ---
	{
		// Hidden userId for markAsRead body - we reuse the shared userId field via routing
		displayName: 'Mark As Read User ID',
		name: 'markAsReadUserId',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['markAsRead'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
			},
		},
	},
	// --- getChat query param ---
	{
		displayName: 'Get Chat User ID Query',
		name: 'getChatUserIdQuery',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['getChat'],
			},
		},
		routing: {
			send: {
				type: 'query',
				property: 'userId',
			},
		},
	},
	// --- getMessages query param ---
	{
		displayName: 'Get Messages User ID Query',
		name: 'getMessagesUserIdQuery',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['chat'],
				operation: ['getMessages'],
			},
		},
		routing: {
			send: {
				type: 'query',
				property: 'userId',
			},
		},
	},
];

