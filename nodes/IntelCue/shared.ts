import type { INodePropertyOptions } from 'n8n-workflow';

/** Path prefix of the read-only IntelCue Automation API (https://www.intelcue.ai/docs/automation-api). */
export const API_PREFIX = '/v1/automation';

// Option lists are shared by the action node and the trigger so they cannot drift.
// Values are exactly what the API accepts; an unknown value is a 400 there.

export const SEVERITY_OPTIONS: INodePropertyOptions[] = [
	{ name: 'High', value: 'high' },
	{ name: 'Low', value: 'low' },
	{ name: 'Medium', value: 'medium' },
];

export const CATEGORY_OPTIONS: INodePropertyOptions[] = [
	{ name: 'Competitor', value: 'competitor' },
	{ name: 'Market', value: 'market' },
];

export const INTEL_TYPE_OPTIONS: INodePropertyOptions[] = [
	{ name: 'Blog Post', value: 'blog' },
	{ name: 'New Subdomain (Certificate Logs)', value: 'ct_subdomain' },
	{ name: 'News Article', value: 'news' },
	{ name: 'Newsletter', value: 'newsletter' },
	{ name: 'Patent Filing', value: 'patent' },
	{ name: 'SEC Filing', value: 'sec' },
	{ name: 'Website Change', value: 'website' },
	{ name: 'X Post', value: 'x_post' },
	{ name: 'YouTube Video', value: 'youtube' },
];

export const KEYWORD_TREND_OPTIONS: INodePropertyOptions[] = [
	{ name: 'Declining', value: 'declining' },
	{ name: 'Emerging', value: 'emerging' },
	{ name: 'Rising', value: 'rising' },
	{ name: 'Stable', value: 'stable' },
	{ name: 'Surging', value: 'surging' },
];

export const MOMENTUM_OPTIONS: INodePropertyOptions[] = [
	{ name: 'High or Stronger', value: 'high' },
	{ name: 'Moderate or Stronger', value: 'moderate' },
	{ name: 'Notable or Stronger', value: 'notable' },
	{ name: 'Very High', value: 'very_high' },
];
