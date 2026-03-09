import type { INodeProperties } from 'n8n-workflow';

export const assistantOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['assistant'],
			},
		},
		options: [
			{
				name: 'Create Assistant',
				value: 'createAssistant',
				description: 'Create a new assistant',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/assistants',
					},
				},
				action: 'Create an assistant',
			},
			{
				name: 'Get Assistant',
				value: 'getAssistant',
				description: 'Get an assistant by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/assistants/{{$parameter.assistantId}}/details',
					},
				},
				action: 'Get an assistant',
			},
			{
				name: 'Update Assistant',
				value: 'updateAssistant',
				description: 'Update an assistant',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/assistants/{{$parameter.assistantId}}',
					},
				},
				action: 'Update an assistant',
			},
			{
				name: 'Delete Assistant',
				value: 'deleteAssistant',
				description: 'Delete an assistant',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/v1/assistants/{{$parameter.assistantId}}',
					},
				},
				action: 'Delete an assistant',
			},
			{
				name: 'Reorder Assistants',
				value: 'reorderAssistants',
				description: 'Bulk reorder assistants',
				routing: {
					request: {
						method: 'PATCH',
						url: '/api/v1/assistants/reorder',
					},
				},
				action: 'Reorder assistants',
			},
			{
				name: 'Get Assistants With Chats',
				value: 'getWithChats',
				description: 'Get all assistants with their chats for a user',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/assistants/with-chats/{{$parameter.userId}}',
					},
				},
				action: 'Get assistants with chats',
			},
		],
		default: 'createAssistant',
	},
];

export const assistantFields: INodeProperties[] = [
	// --- assistantId (shared) ---
	{
		displayName: 'Assistant ID',
		name: 'assistantId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['getAssistant', 'updateAssistant', 'deleteAssistant'],
			},
		},
		description: 'The assistant ID',
	},
	// --- userId (shared) ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['createAssistant', 'getAssistant', 'updateAssistant', 'reorderAssistants', 'getWithChats'],
			},
		},
		description: 'The user ID',
	},
	// --- createAssistant fields ---
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['createAssistant'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'name',
			},
		},
		description: 'The assistant name',
	},
	{
		// Hidden - sends userId to body for createAssistant
		displayName: 'Create Assistant User ID Body',
		name: 'createAssistantUserIdBody',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['createAssistant'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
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
				resource: ['assistant'],
				operation: ['createAssistant'],
			},
		},
		options: [
			{
				displayName: 'Avatar URL',
				name: 'avatarUrl',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'avatarUrl' } },
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'webhookUrl' } },
			},
			{
				displayName: 'Subtitle',
				name: 'subtitle',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'subtitle' } },
			},
			{
				displayName: 'Code',
				name: 'code',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'code' } },
			},
			{
				displayName: 'S2S Token',
				name: 's2sToken',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 's2sToken' } },
			},
		],
	},
	// --- updateAssistant fields ---
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['updateAssistant'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'name',
			},
		},
		description: 'The assistant name',
	},
	{
		// Hidden - sends userId to body for updateAssistant
		displayName: 'Update Assistant User ID Body',
		name: 'updateAssistantUserIdBody',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['updateAssistant'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
			},
		},
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['updateAssistant'],
			},
		},
		options: [
			{
				displayName: 'Avatar URL',
				name: 'avatarUrl',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'avatarUrl' } },
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'webhookUrl' } },
			},
			{
				displayName: 'Subtitle',
				name: 'subtitle',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'subtitle' } },
			},
			{
				displayName: 'Code',
				name: 'code',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'code' } },
			},
			{
				displayName: 'S2S Token',
				name: 's2sToken',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 's2sToken' } },
			},
		],
	},
	// --- getAssistant query param ---
	{
		displayName: 'Get Assistant User ID Query',
		name: 'getAssistantUserIdQuery',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['getAssistant'],
			},
		},
		routing: {
			send: {
				type: 'query',
				property: 'userId',
			},
		},
	},
	// --- reorderAssistants fields ---
	{
		// Hidden - sends userId to body for reorder
		displayName: 'Reorder User ID Body',
		name: 'reorderUserIdBody',
		type: 'hidden',
		default: '={{$parameter.userId}}',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['reorderAssistants'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'userId',
			},
		},
	},
	{
		displayName: 'Assistant Orders JSON',
		name: 'assistantOrders',
		type: 'json',
		required: true,
		default: '[]',
		displayOptions: {
			show: {
				resource: ['assistant'],
				operation: ['reorderAssistants'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'assistantOrders',
			},
		},
		description: 'JSON array of { id, displayOrder } objects',
	},
];

