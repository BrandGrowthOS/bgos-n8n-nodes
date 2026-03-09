import type { INodeProperties } from 'n8n-workflow';

export const scheduledTaskOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['scheduledTask'],
			},
		},
		options: [
			{
				name: 'Get Task',
				value: 'getTask',
				description: 'Get a scheduled task by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/scheduled-tasks/{{$parameter.taskId}}',
					},
				},
				action: 'Get a scheduled task',
			},
			{
				name: 'Get User Tasks',
				value: 'getUserTasks',
				description: 'Get all scheduled tasks for a user',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/scheduled-tasks/user/{{$parameter.userId}}',
					},
				},
				action: 'Get user scheduled tasks',
			},
			{
				name: 'Delete Task',
				value: 'deleteTask',
				description: 'Delete a scheduled task',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/v1/scheduled-tasks/{{$parameter.taskId}}',
					},
				},
				action: 'Delete a scheduled task',
			},
		],
		default: 'getTask',
	},
];

export const scheduledTaskFields: INodeProperties[] = [
	{
		displayName: 'Task ID',
		name: 'taskId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: {
			show: {
				resource: ['scheduledTask'],
				operation: ['getTask', 'deleteTask'],
			},
		},
		description: 'The scheduled task ID',
	},
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['scheduledTask'],
				operation: ['getUserTasks'],
			},
		},
		description: 'The user ID',
	},
];

