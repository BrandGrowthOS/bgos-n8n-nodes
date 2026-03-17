import type {
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { messageOperations, messageFields } from './resources/message';
import { chatOperations, chatFields } from './resources/chat';
import { assistantOperations, assistantFields } from './resources/assistant';
import { userOperations, userFields } from './resources/user';
import { scheduledTaskOperations, scheduledTaskFields } from './resources/scheduledTask';

export class Bgos implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'BGOS',
		name: 'bgos',
		icon: 'file:bgos.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with the BGOS AI assistant platform',
		defaults: {
			name: 'BGOS',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'bgosApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl}}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Assistant', value: 'assistant' },
					{ name: 'Chat', value: 'chat' },
					{ name: 'Message', value: 'message' },
					{ name: 'Scheduled Task', value: 'scheduledTask' },
					{ name: 'User', value: 'user' },
				],
				default: 'message',
			},
			...messageOperations,
			...messageFields,
			...chatOperations,
			...chatFields,
			...assistantOperations,
			...assistantFields,
			...userOperations,
			...userFields,
			...scheduledTaskOperations,
			...scheduledTaskFields,
		],
	};
}
