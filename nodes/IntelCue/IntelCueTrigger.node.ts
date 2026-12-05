import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';
import { buildQuery, EVENTS, selectNew, type EventKey, type PollState } from './polling';
import {
	CATEGORY_OPTIONS,
	API_PREFIX,
	INTEL_TYPE_OPTIONS,
	KEYWORD_TREND_OPTIONS,
	MOMENTUM_OPTIONS,
	SEVERITY_OPTIONS,
} from './shared';

const showFor = (event: EventKey) => ({ show: { event: [event] } });

export class IntelCueTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'IntelCue Trigger',
		name: 'intelCueTrigger',
		icon: { light: 'file:../../icons/intelcue.svg', dark: 'file:../../icons/intelcue.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when IntelCue has something new',
		defaults: {
			name: 'IntelCue Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'intelCueApi', required: true }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{
						name: 'New Competitive Alert',
						value: 'competitiveAlert',
						description: 'A new move IntelCue spotted in the sources you track as competitors',
					},
					{
						name: 'New Intel Item',
						value: 'intelItem',
						description: 'A new newsletter, post, article, video, filing or website change',
					},
					{
						name: 'New Keyword',
						value: 'keyword',
						description: 'A keyword IntelCue has not extracted before',
					},
					{
						name: 'New Marketing Opportunity',
						value: 'opportunity',
						description:
							'A new ranked opportunity for the week, with why it matters and a ready-to-run prompt',
					},
					{
						name: 'New Trending Topic',
						value: 'trendingTopic',
						description: 'A topic that has just started trending across your sources',
					},
					{
						name: 'New Weekly Brief',
						value: 'weeklyBrief',
						description: 'Your weekly Front Page brief, published on Saturdays',
					},
				],
				default: 'competitiveAlert',
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: showFor('competitiveAlert'),
				options: [
					{
						displayName: 'Severity',
						name: 'severity',
						type: 'options',
						options: SEVERITY_OPTIONS,
						default: 'high',
						description: 'Only trigger for alerts of this severity',
					},
				],
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: showFor('intelItem'),
				options: [
					{
						displayName: 'Category',
						name: 'category',
						type: 'options',
						options: CATEGORY_OPTIONS,
						default: 'competitor',
						description: 'Whether the source is tracked as a competitor or as a market source',
					},
					{
						displayName: 'Source ID',
						name: 'sourceId',
						type: 'string',
						default: '',
						description:
							'Only trigger for items from this source. Use the Source resource of the IntelCue node to list source IDs.',
					},
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						options: INTEL_TYPE_OPTIONS,
						default: 'blog',
						description: 'Only trigger for items of this type',
					},
				],
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: showFor('keyword'),
				options: [
					{
						displayName: 'Trend',
						name: 'trend',
						type: 'options',
						options: KEYWORD_TREND_OPTIONS,
						default: 'rising',
						description: 'Only trigger for keywords with this trend',
					},
				],
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: showFor('trendingTopic'),
				options: [
					{
						displayName: 'Minimum Momentum',
						name: 'minLevel',
						type: 'options',
						options: MOMENTUM_OPTIONS,
						default: 'notable',
						description: 'Only trigger for topics at least this strong',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as EventKey;
		const filters = this.getNodeParameter('filters', {}) as IDataObject;
		const state = this.getWorkflowStaticData('node') as PollState;
		const mode = this.getMode() === 'manual' ? 'manual' : 'trigger';

		const { baseUrl } = (await this.getCredentials('intelCueApi')) as { baseUrl: string };

		let items: IDataObject[];
		try {
			const body = (await this.helpers.httpRequestWithAuthentication.call(this, 'intelCueApi', {
				method: 'GET',
				url: `${String(baseUrl).replace(/\/+$/, '')}${API_PREFIX}${EVENTS[event].path}`,
				qs: buildQuery(event, filters, state, mode),
				json: true,
			})) as { data?: IDataObject[] };
			items = body.data ?? [];
		} catch (error) {
			throw new NodeApiError(this.getNode(), error as JsonObject);
		}

		const result = selectNew(event, items, state, mode);
		if (mode === 'trigger') {
			state.seen = result.state.seen;
			state.cursor = result.state.cursor;
		}

		return result.emit.length > 0 ? [this.helpers.returnJsonArray(result.emit)] : null;
	}
}
