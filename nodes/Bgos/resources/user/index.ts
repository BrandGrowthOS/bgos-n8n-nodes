import type { INodeProperties } from 'n8n-workflow';

export const userOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['user'],
			},
		},
		options: [
			{
				name: 'Get or Create',
				value: 'getOrCreate',
				description: 'Get an existing user or create a new one',
				routing: {
					request: {
						method: 'POST',
						url: '/api/v1/users',
					},
				},
				action: 'Get or create a user',
			},
			{
				name: 'Update User',
				value: 'updateUser',
				description: 'Update a user',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/api/v1/users/{{$parameter.userId}}',
					},
				},
				action: 'Update a user',
			},
		],
		default: 'getOrCreate',
	},
];

export const userFields: INodeProperties[] = [
	// --- getOrCreate fields ---
	{
		displayName: 'User ID',
		name: 'id',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['getOrCreate'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'id',
			},
		},
		description: 'The user identifier',
	},
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['getOrCreate'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'email',
			},
		},
		description: 'The user email',
	},
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['getOrCreate'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'name',
			},
		},
		description: 'The user name',
	},
	// --- updateUser fields ---
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['updateUser'],
			},
		},
		description: 'The user ID to update',
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['updateUser'],
			},
		},
		options: [
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'name' } },
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'email' } },
			},
			{
				displayName: 'Avatar URL',
				name: 'avatarUrl',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'avatarUrl' } },
			},
		],
	},
];

