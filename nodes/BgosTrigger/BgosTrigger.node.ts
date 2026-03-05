import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';

export class BgosTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'BGOS Trigger',
		name: 'bgosTrigger',
		icon: 'file:../../icons/bgos.png',
		group: ['trigger'],
		version: 2,
		subtitle: '={{"assistant " + $parameter["assistantId"]}}',
		description: 'Starts the workflow when a BGOS assistant receives a message',
		defaults: {
			name: 'BGOS-Trigger',
		},
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'bgosApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'lastNode',
				path: 'bgos-webhook',
			},
		],
		properties: [
			{
				displayName: 'Assistant ID',
				name: 'assistantId',
				type: 'number',
				required: true,
				default: 0,
				description: 'The BGOS assistant ID to bind this webhook to',
			},
			{
				displayName: 'User ID',
				name: 'userId',
				type: 'string',
				required: true,
				default: '',
				description: 'The user ID that owns the assistant',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const credentials = await this.getCredentials('bgosApi');
				const baseUrl = credentials.baseUrl as string;
				const assistantId = this.getNodeParameter('assistantId') as number;
				const userId = this.getNodeParameter('userId') as string;
				const webhookUrl = this.getNodeWebhookUrl('default');

				const response = await this.helpers.httpRequest({
					method: 'GET',
					url: `${baseUrl}/api/v1/assistants/${assistantId}/details?userId=${userId}`,
					headers: { Accept: 'application/json' },
				});

				return response.webhookUrl === webhookUrl;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const credentials = await this.getCredentials('bgosApi');
				const baseUrl = credentials.baseUrl as string;
				const assistantId = this.getNodeParameter('assistantId') as number;
				const userId = this.getNodeParameter('userId') as string;
				const webhookUrl = this.getNodeWebhookUrl('default');

				// GET current assistant to retrieve name (required for update)
				const assistant = await this.helpers.httpRequest({
					method: 'GET',
					url: `${baseUrl}/api/v1/assistants/${assistantId}/details?userId=${userId}`,
					headers: { Accept: 'application/json' },
				});

				// PATCH to set webhookUrl
				await this.helpers.httpRequest({
					method: 'PATCH',
					url: `${baseUrl}/api/v1/assistants/${assistantId}`,
					headers: { 'Content-Type': 'application/json' },
					body: {
						userId,
						name: assistant.name,
						webhookUrl,
					},
				});

				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const credentials = await this.getCredentials('bgosApi');
				const baseUrl = credentials.baseUrl as string;
				const assistantId = this.getNodeParameter('assistantId') as number;
				const userId = this.getNodeParameter('userId') as string;

				// GET current assistant to retrieve name
				const assistant = await this.helpers.httpRequest({
					method: 'GET',
					url: `${baseUrl}/api/v1/assistants/${assistantId}/details?userId=${userId}`,
					headers: { Accept: 'application/json' },
				});

				// PATCH to clear webhookUrl
				await this.helpers.httpRequest({
					method: 'PATCH',
					url: `${baseUrl}/api/v1/assistants/${assistantId}`,
					headers: { 'Content-Type': 'application/json' },
					body: {
						userId,
						name: assistant.name,
						webhookUrl: '',
					},
				});

				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const body = this.getBodyData() as IDataObject;

		// SendMessageService sends the raw MessageWrapperDto — default event_type to 'message'
		const eventType = (body.event_type as string) || 'message';

		return {
			workflowData: [
				this.helpers.returnJsonArray({
					...body,
					event_type: eventType,
				}),
			],
		};
	}
}
