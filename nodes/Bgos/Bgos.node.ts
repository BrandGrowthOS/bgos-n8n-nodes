import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { messageOperations, messageFields } from './resources/message';
import { chatOperations, chatFields } from './resources/chat';
import { assistantOperations, assistantFields } from './resources/assistant';
import { userOperations, userFields } from './resources/user';
import { scheduledTaskOperations, scheduledTaskFields } from './resources/scheduledTask';

type BgosCreds = { baseUrl?: string; apiKey?: string };

/**
 * Extracts the actual backend error message from a failed HTTP response.
 * NestJS ValidationPipe returns { statusCode, message: string | string[], error }.
 */
function extractBackendError(error: unknown, resource: string, operation: string): string {
	const e = error as Record<string, unknown>;

	// n8n stores the response body in different places depending on the version
	const responseData =
		(e.response as Record<string, unknown> | undefined)?.data ??
		(e.context as Record<string, unknown> | undefined)?.responseBody ??
		e.responseBody;

	let detail = '';
	if (responseData !== undefined && responseData !== null) {
		let parsed: unknown = responseData;
		if (typeof responseData === 'string') {
			try {
				parsed = JSON.parse(responseData);
			} catch {
				// keep as raw string
			}
		}
		if (parsed && typeof parsed === 'object') {
			const d = parsed as Record<string, unknown>;
			if (Array.isArray(d.message)) {
				detail = (d.message as string[]).join('; ');
			} else if (typeof d.message === 'string') {
				detail = d.message;
			} else if (typeof d.error === 'string') {
				detail = d.error;
			}
		} else if (typeof parsed === 'string' && parsed.length < 500 && !parsed.includes('<html')) {
			detail = parsed;
		}
	}

	const base = error instanceof Error ? error.message : 'Unknown error';
	const location = `[BGOS ${resource}:${operation}]`;
	return detail ? `${location} ${detail}` : `${location} ${base}`;
}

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

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const creds = (await this.getCredentials('bgosApi')) as BgosCreds;
		const baseUrl = (creds.baseUrl ?? '').replace(/\/$/, '');
		const apiKey = creds.apiKey ?? '';

		const authHeaders = {
			'Content-Type': 'application/json',
			Accept: 'application/json',
			'X-API-Key': apiKey,
		};

		/** Make an authenticated HTTP request. URL must be a full URL. */
		const req = async (opts: IHttpRequestOptions): Promise<unknown> =>
			this.helpers.httpRequest({
				json: true,
				...opts,
				headers: { ...authHeaders, ...(opts.headers as Record<string, string> | undefined ?? {}) },
			});

		/** Shorthand to get a node parameter with optional fallback. */
		const g = <T>(name: string, idx: number, fallback?: T): T =>
			this.getNodeParameter(name, idx, fallback) as T;

		for (let i = 0; i < items.length; i++) {
			const resource = g<string>('resource', i);
			const operation = g<string>('operation', i);

			try {
				let result: unknown;

				// ── MESSAGE ────────────────────────────────────────────────────────
				if (resource === 'message') {
					switch (operation) {
					case 'createMessage': {
						// Calls /api/v1/send-message with sender=assistant: saves to DB,
						// pushes to frontend via WebSocket, and sends push notification.
						const filesRaw = g<string | unknown[]>('filesJson', i, '');
						let files: unknown[] = [];
						if (Array.isArray(filesRaw)) {
							files = filesRaw;
						} else if (typeof filesRaw === 'string' && filesRaw.trim()) {
							files = JSON.parse(filesRaw) as unknown[];
						}
						result = await req({
							method: 'POST',
							url: `${baseUrl}/api/v1/send-message`,
							body: {
								assistantId: Number(g('assistantId', i)),
								chatId: Number(g('chatId', i)),
								sender: g<string>('sender', i, 'assistant'),
								text: g<string>('text', i),
								files,
								hasAttachment: files.length > 0,
							},
						});
						break;
					}

						case 'bulkCreateMessages': {
							const jsonParam = g<string | unknown[]>('messagesJson', i);
							result = await req({
								method: 'POST',
								url: `${baseUrl}/api/v1/messages/bulk`,
								body: typeof jsonParam === 'string' ? JSON.parse(jsonParam) : jsonParam,
							});
							break;
						}

						case 'editMessage':
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/messages/${Number(g('messageId', i))}`,
								body: {
									userId: g<string>('userId', i),
									text: g<string>('text', i),
								},
							});
							break;

						case 'deleteMessage':
							result = await req({
								method: 'DELETE',
								url: `${baseUrl}/api/v1/messages/${Number(g('messageId', i))}`,
							});
							break;

						default:
							throw new NodeOperationError(
								this.getNode(),
								`Unknown message operation: ${operation}`,
								{ itemIndex: i },
							);
					}
				}

				// ── CHAT ──────────────────────────────────────────────────────────
				else if (resource === 'chat') {
					switch (operation) {
						case 'createChat':
							result = await req({
								method: 'POST',
								url: `${baseUrl}/api/v1/chats`,
								body: {
									assistantId: Number(g('assistantId', i)),
									title: g<string>('title', i, ''),
								},
							});
							break;

						case 'getChat':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}`,
								qs: { userId: g<string>('userId', i) },
							});
							break;

						case 'renameChat':
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}/title`,
								body: {
									userId: g<string>('userId', i),
									title: g<string>('title', i),
								},
							});
							break;

						case 'deleteChat':
							result = await req({
								method: 'DELETE',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}`,
							});
							break;

						case 'getMessages':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}/messages`,
								qs: { userId: g<string>('userId', i) },
							});
							break;

						case 'getUnread':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/chats/unread/${g<string>('userId', i)}`,
							});
							break;

						case 'incrementUnread':
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}/unread`,
								body: { userId: g<string>('userId', i) },
							});
							break;

						case 'markAsRead':
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/chats/${Number(g('chatId', i))}/unread/reset`,
								body: { userId: g<string>('userId', i) },
							});
							break;

						default:
							throw new NodeOperationError(
								this.getNode(),
								`Unknown chat operation: ${operation}`,
								{ itemIndex: i },
							);
					}
				}

				// ── ASSISTANT ─────────────────────────────────────────────────────
				else if (resource === 'assistant') {
					switch (operation) {
						case 'createAssistant': {
							const af = g<Record<string, unknown>>('additionalFields', i, {});
							result = await req({
								method: 'POST',
								url: `${baseUrl}/api/v1/assistants`,
								body: {
									userId: g<string>('userId', i),
									name: g<string>('name', i),
									...af,
								},
							});
							break;
						}

						case 'getAssistant':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/assistants/${Number(g('assistantId', i))}`,
								qs: { userId: g<string>('userId', i) },
							});
							break;

						case 'updateAssistant': {
							const uf = g<Record<string, unknown>>('updateFields', i, {});
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/assistants/${Number(g('assistantId', i))}`,
								body: { userId: g<string>('userId', i), ...uf },
							});
							break;
						}

						case 'deleteAssistant':
							result = await req({
								method: 'DELETE',
								url: `${baseUrl}/api/v1/assistants/${Number(g('assistantId', i))}`,
							});
							break;

						case 'reorderAssistants': {
							const orders = g<string | unknown[]>('assistantOrders', i, '[]');
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/assistants/reorder`,
								body: {
									userId: g<string>('userId', i),
									assistantOrders:
										typeof orders === 'string' ? (JSON.parse(orders) as unknown[]) : orders,
								},
							});
							break;
						}

						case 'getWithChats':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/assistants/with-chats/${g<string>('userId', i)}`,
							});
							break;

						default:
							throw new NodeOperationError(
								this.getNode(),
								`Unknown assistant operation: ${operation}`,
								{ itemIndex: i },
							);
					}
				}

				// ── USER ──────────────────────────────────────────────────────────
				else if (resource === 'user') {
					switch (operation) {
						case 'getOrCreate':
							result = await req({
								method: 'POST',
								url: `${baseUrl}/api/v1/users`,
								body: {
									id: g<string>('id', i),
									email: g<string>('email', i),
									name: g<string>('name', i),
								},
							});
							break;

						case 'updateUser': {
							const uf = g<Record<string, unknown>>('updateFields', i, {});
							result = await req({
								method: 'PATCH',
								url: `${baseUrl}/api/v1/users/${g<string>('userId', i)}`,
								body: uf,
							});
							break;
						}

						default:
							throw new NodeOperationError(
								this.getNode(),
								`Unknown user operation: ${operation}`,
								{ itemIndex: i },
							);
					}
				}

				// ── SCHEDULED TASK ────────────────────────────────────────────────
				else if (resource === 'scheduledTask') {
					switch (operation) {
						case 'getTask':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/scheduled-tasks/${Number(g('taskId', i))}`,
							});
							break;

						case 'getUserTasks':
							result = await req({
								method: 'GET',
								url: `${baseUrl}/api/v1/scheduled-tasks/user/${g<string>('userId', i)}`,
							});
							break;

						case 'deleteTask':
							result = await req({
								method: 'DELETE',
								url: `${baseUrl}/api/v1/scheduled-tasks/${Number(g('taskId', i))}`,
							});
							break;

						default:
							throw new NodeOperationError(
								this.getNode(),
								`Unknown scheduledTask operation: ${operation}`,
								{ itemIndex: i },
							);
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, {
						itemIndex: i,
					});
				}

				returnData.push({
					json: (result ?? { success: true }) as IDataObject,
					pairedItem: i,
				});
			} catch (error) {
				if (error instanceof NodeOperationError) {
					if (this.continueOnFail()) {
						returnData.push({
							json: { success: false, error: error.message },
							pairedItem: i,
						});
						continue;
					}
					throw error;
				}

				const message = extractBackendError(error, resource, operation);
				if (this.continueOnFail()) {
					returnData.push({ json: { success: false, error: message }, pairedItem: i });
				} else {
					throw new NodeOperationError(this.getNode(), message, { itemIndex: i });
				}
			}
		}

		return [returnData];
	}
}
