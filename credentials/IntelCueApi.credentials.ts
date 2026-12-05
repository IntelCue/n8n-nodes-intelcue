import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class IntelCueApi implements ICredentialType {
	name = 'intelCueApi';

	displayName = 'IntelCue API';

	icon = {
		light: 'file:../icons/intelcue.svg',
		dark: 'file:../icons/intelcue.dark.svg',
	} as const;

	documentationUrl = 'https://intelcue.ai/app/connect';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Your workspace API key, starting with ic_sk_. Open the Connect page in IntelCue, show your API key and copy it.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.intelcue.ai',
			description: 'Leave as it is unless IntelCue support told you to change it',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}/v1/automation',
			url: '/me',
		},
	};
}
