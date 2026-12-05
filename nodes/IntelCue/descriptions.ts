import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import {
	CATEGORY_OPTIONS,
	INTEL_TYPE_OPTIONS,
	KEYWORD_TREND_OPTIONS,
	MOMENTUM_OPTIONS,
	SEVERITY_OPTIONS,
} from './shared';

// The API wraps every list as { data: [...] }. Unwrapping it here makes each record its own n8n item.
const unwrap = { type: 'rootProperty', properties: { property: 'data' } } as const;

function getManyOperation(resource: string, plural: string, url: string): INodeProperties {
	return {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: `Get many ${plural}`,
				action: `Get many ${plural}`,
				routing: {
					request: { method: 'GET', url },
					output: { postReceive: [unwrap] },
				},
			},
		],
		default: 'getAll',
	};
}

function limitField(resource: string, fallback: number, max: number): INodeProperties {
	return {
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		// The API caps opportunities and briefs at 20, so a flat default of 50 would be invalid for them.
		// eslint-disable-next-line n8n-nodes-base/node-param-default-wrong-for-limit
		default: fallback,
		typeOptions: { minValue: 1, maxValue: max },
		description: 'Max number of results to return',
		displayOptions: { show: { resource: [resource], operation: ['getAll'] } },
		routing: { send: { type: 'query', property: 'limit' } },
	};
}

function filtersField(resource: string, options: INodeProperties[]): INodeProperties {
	return {
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: [resource], operation: ['getAll'] } },
		options,
	};
}

const query = (property: string): { send: { type: 'query'; property: string } } => ({
	send: { type: 'query', property },
});

const sinceFilter = (description: string): INodeProperties => ({
	displayName: 'Since',
	name: 'since',
	type: 'dateTime',
	default: '',
	description,
	routing: {
		send: {
			type: 'query',
			property: 'since',
			value: '={{ new Date($value).toISOString() }}',
		},
	},
});

// "Source" is a dropdown filled from the workspace's own sources.
const sourceFilter: INodeProperties = {
	displayName: 'Source',
	name: 'sourceId',
	type: 'options',
	default: '',
	description:
		'Only return items from this source. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	typeOptions: {
		loadOptions: {
			routing: {
				request: { method: 'GET', url: '/sources' },
				output: {
					postReceive: [
						unwrap,
						{
							type: 'setKeyValue',
							properties: {
								name: '={{$responseItem.name}} ({{$responseItem.type}})',
								value: '={{$responseItem.id}}',
							},
						},
						{ type: 'sort', properties: { key: 'name' } },
					],
				},
			},
		},
	},
	routing: query('source_id'),
};

export const resourceOptions: INodePropertyOptions[] = [
	{ name: 'Competitive Alert', value: 'competitiveAlert' },
	{ name: 'Intel Item', value: 'intelItem' },
	{ name: 'Keyword', value: 'keyword' },
	{ name: 'Opportunity', value: 'opportunity' },
	{ name: 'Source', value: 'source' },
	{ name: 'Trending Topic', value: 'trendingTopic' },
	{ name: 'Weekly Brief', value: 'weeklyBrief' },
];

export const properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: resourceOptions,
		default: 'opportunity',
	},

	// Competitive alerts: moves detected in the sources tracked as competitors.
	getManyOperation('competitiveAlert', 'competitive alerts', '/competitive-alerts'),
	limitField('competitiveAlert', 50, 100),
	filtersField('competitiveAlert', [
		{
			displayName: 'Severity',
			name: 'severity',
			type: 'options',
			options: SEVERITY_OPTIONS,
			default: 'high',
			description: 'Only return alerts of this severity',
			routing: query('severity'),
		},
		sinceFilter('Only return alerts detected after this time'),
	]),

	// Intel items: everything ingested from the workspace's sources.
	getManyOperation('intelItem', 'intel items', '/intel'),
	limitField('intelItem', 50, 100),
	filtersField('intelItem', [
		{
			displayName: 'Category',
			name: 'category',
			type: 'options',
			options: CATEGORY_OPTIONS,
			default: 'competitor',
			description: 'Whether the source is tracked as a competitor or as a market source',
			routing: query('category'),
		},
		sinceFilter('Only return items IntelCue ingested after this time'),
		sourceFilter,
		{
			displayName: 'Type',
			name: 'type',
			type: 'options',
			options: INTEL_TYPE_OPTIONS,
			default: 'blog',
			description: 'Only return items of this type',
			routing: query('type'),
		},
	]),

	// Keywords and hashtags.
	getManyOperation('keyword', 'keywords', '/keywords'),
	limitField('keyword', 50, 100),
	filtersField('keyword', [
		{
			displayName: 'Trend',
			name: 'trend',
			type: 'options',
			options: KEYWORD_TREND_OPTIONS,
			default: 'rising',
			description: 'Only return keywords with this trend',
			routing: query('trend'),
		},
	]),

	// This week's ranked marketing opportunities, each with a ready-to-run prompt.
	getManyOperation('opportunity', 'opportunities', '/opportunities'),
	limitField('opportunity', 5, 20),

	getManyOperation('source', 'sources', '/sources'),

	// Trending topics, strongest first.
	getManyOperation('trendingTopic', 'trending topics', '/trending-topics'),
	limitField('trendingTopic', 50, 100),
	filtersField('trendingTopic', [
		{
			displayName: 'Minimum Momentum',
			name: 'minLevel',
			type: 'options',
			options: MOMENTUM_OPTIONS,
			default: 'notable',
			description: 'Only return topics at least this strong',
			routing: query('min_level'),
		},
	]),

	// Weekly Front Page briefs (generated on Saturdays).
	getManyOperation('weeklyBrief', 'weekly briefs', '/briefs'),
	limitField('weeklyBrief', 5, 20),
	filtersField('weeklyBrief', [sinceFilter('Only return briefs published after this time')]),
];
