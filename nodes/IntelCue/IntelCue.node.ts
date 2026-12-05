import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { properties } from './descriptions';

// Declarative on purpose: every operation is one GET with query parameters, which
// is exactly what routing describes. Anything that has to remember state between
// runs (the trigger) lives in IntelCueTrigger.node.ts instead.
export class IntelCue implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'IntelCue',
		name: 'intelCue',
		icon: { light: 'file:../../icons/intelcue.svg', dark: 'file:../../icons/intelcue.dark.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Read competitor and market intelligence from IntelCue',
		defaults: {
			name: 'IntelCue',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'intelCueApi', required: true }],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}/v1/automation',
			headers: { Accept: 'application/json' },
		},
		properties,
	};
}
