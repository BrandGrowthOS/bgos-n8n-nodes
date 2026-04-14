import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class BgosApi implements ICredentialType {
	name = 'bgosApi';
	displayName = 'BGOS API';
	documentationUrl = '';
	icon = 'file:bgos.svg' as const;

	properties: INodeProperties[] = [
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.brandgrowthos.ai',
			required: true,
			description: 'The base URL of your BGOS backend',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your BGOS API key. Find it by calling POST /api/v1/users — the apiKey field in the response.',
		},
		{
			displayName: 'Webhook Secret',
			name: 'webhookSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: false,
			description: 'Optional HMAC-SHA256 secret for validating inbound webhook signatures (X-BGOS-Signature header).',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/v1/service-options/health',
			method: 'GET',
		},
	};
}
