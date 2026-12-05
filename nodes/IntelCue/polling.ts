import type { IDataObject } from 'n8n-workflow';

/**
 * What the trigger asks for and how it decides "new". Kept free of n8n runtime
 * types so the decisions can be tested on their own.
 *
 * The IntelCue API gives every record an `id` meant for exactly this: stable
 * between analysis runs (topics and keywords are keyed on their text, because
 * their rows are rewritten daily). So "new" is simply "id not seen before".
 */

export type EventKey =
	| 'competitiveAlert'
	| 'intelItem'
	| 'keyword'
	| 'opportunity'
	| 'trendingTopic'
	| 'weeklyBrief';

export interface EventConfig {
	/** Path under /v1/automation. */
	path: string;
	/** Newest records to fetch per poll (the API's own ceiling for that endpoint). */
	limit: number;
	/**
	 * For feeds that grow over time: the timestamp field to resume from. It keeps each
	 * poll small (a page of 100 intel items with long content can be about 1 MB) and,
	 * with the overlap below, catches rows committed slightly out of order. It is NOT a
	 * guarantee against bursts: the API answers newest first with a limit, so if more
	 * than `limit` records arrive between two polls, the oldest of them are skipped.
	 * Snapshot lists (topics, keywords, opportunities) have none and are deduped by id alone.
	 */
	cursorField?: 'detectedAt' | 'ingestedAt' | 'createdAt';
	/** Trigger filter name -> API query parameter. Only these are ever sent for the event. */
	filters: Record<string, string>;
}

export const EVENTS: Record<EventKey, EventConfig> = {
	competitiveAlert: {
		path: '/competitive-alerts',
		limit: 100,
		cursorField: 'detectedAt',
		filters: { severity: 'severity' },
	},
	intelItem: {
		path: '/intel',
		limit: 100,
		cursorField: 'ingestedAt',
		filters: { category: 'category', sourceId: 'source_id', type: 'type' },
	},
	keyword: { path: '/keywords', limit: 100, filters: { trend: 'trend' } },
	opportunity: { path: '/opportunities', limit: 20, filters: {} },
	trendingTopic: {
		path: '/trending-topics',
		limit: 100,
		filters: { minLevel: 'min_level' },
	},
	weeklyBrief: { path: '/briefs', limit: 20, cursorField: 'createdAt', filters: {} },
};

/** Persisted by n8n between polls (workflow static data). */
export interface PollState {
	/** Ids already emitted, newest first. `undefined` means this trigger has never polled. */
	seen?: string[];
	/** Newest timestamp seen, for feeds with a `cursorField`. */
	cursor?: string;
}

/** Ids remembered. Far more than one poll's window, so an id never falls out while still being returned. */
export const MAX_SEEN = 2000;

/**
 * Resume this far before the cursor. A row can be committed a moment after a
 * later row with an earlier timestamp; the overlap catches it, and `seen`
 * removes the repeats.
 */
export const OVERLAP_MS = 10 * 60 * 1000;

export type PollMode = 'manual' | 'trigger';

export function buildQuery(
	event: EventKey,
	filters: IDataObject,
	state: PollState,
	mode: PollMode,
): Record<string, string | number> {
	const cfg = EVENTS[event];
	const qs: Record<string, string | number> = { limit: cfg.limit };

	for (const [name, param] of Object.entries(cfg.filters)) {
		const value = filters[name];
		if (typeof value === 'string' && value !== '') qs[param] = value;
	}

	// A manual test run never reads or moves the cursor: it only previews.
	if (mode === 'trigger' && cfg.cursorField && state.cursor) {
		qs.since = new Date(Date.parse(state.cursor) - OVERLAP_MS).toISOString();
	}
	return qs;
}

export interface PollResult {
	/** What to hand to the workflow, oldest first. */
	emit: IDataObject[];
	/** State to persist. Equal to the input state in manual mode. */
	state: PollState;
}

export function selectNew(
	event: EventKey,
	items: IDataObject[],
	state: PollState,
	mode: PollMode,
): PollResult {
	// "Fetch Test Event": show the latest record so the user can map fields, and change nothing.
	if (mode === 'manual') return { emit: items.slice(0, 1), state };

	const cfg = EVENTS[event];
	const previouslySeen = state.seen ?? [];
	const known = new Set(previouslySeen);
	const fresh = items.filter((item) => !known.has(String(item.id)));

	let cursor = state.cursor;
	if (cfg.cursorField) {
		for (const item of items) {
			const value = item[cfg.cursorField];
			if (typeof value === 'string' && (!cursor || value > cursor)) cursor = value;
		}
	}

	const next: PollState = {
		seen: [...fresh.map((item) => String(item.id)), ...previouslySeen].slice(0, MAX_SEEN),
		cursor,
	};

	// First poll after activation: remember what exists, emit nothing. Otherwise turning a
	// workflow on would fire it once for every record already in the workspace.
	const firstPoll = state.seen === undefined;
	return { emit: firstPoll ? [] : [...fresh].reverse(), state: next };
}
