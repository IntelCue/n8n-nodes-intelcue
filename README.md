# n8n-nodes-intelcue

n8n nodes for [IntelCue](https://intelcue.ai), the AI marketing radar. IntelCue watches your
market and competitors and turns what is happening into opportunities and drafts. These
nodes let a workflow start when IntelCue finds something, or read your intelligence into
any other step.

Read-only: the nodes never change anything in your IntelCue workspace.

## Credentials

1. In IntelCue, open the [Connect page](https://intelcue.ai/app/connect), show your API key
   and copy it. It starts with `ic_sk_`.
2. In n8n, add an **IntelCue API** credential and paste the key. Leave Base URL as it is.

If your key can't be shown, generate a new one on the Connect page. Anything still using the
old key, such as a Claude or ChatGPT connection, will need the new one.

An IntelCue plan that includes connecting Claude and ChatGPT is required. Without one the
API answers `402` and the node says so.

## IntelCue node

Resource, then **Get Many**:

| Resource | What you get | Filters |
|---|---|---|
| Competitive Alert | Moves IntelCue spotted in the sources you track as competitors | Severity, Since |
| Intel Item | Newsletters, posts, articles, videos, filings and website changes | Type, Category, Source, Since |
| Keyword | Keywords with volume, trend and hashtags | Trend |
| Opportunity | This week's ranked opportunities, each with why it matters and a ready-to-run prompt | |
| Source | The sources tracked in your workspace | |
| Trending Topic | Topics gaining momentum, strongest first | Minimum Momentum |
| Weekly Brief | The weekly Front Page brief | Since |

The node can be used as a tool by an AI Agent.

## IntelCue Trigger node

Starts a workflow when IntelCue has something new. It checks every time you set in
**Poll Times**.

| Event | Filters |
|---|---|
| New Competitive Alert | Severity |
| New Intel Item | Category, Source ID, Type |
| New Keyword | Trend |
| New Marketing Opportunity | |
| New Trending Topic | Minimum Momentum |
| New Weekly Brief | |

- Activating the workflow records what already exists and does **not** fire for it.
- Each record fires once. A topic or keyword that stays on your list does not fire again.
- **Fetch Test Event** shows the latest record without changing anything.
- Each check looks at the newest 100 records (20 for opportunities and briefs). If more than
  that arrive between two checks, the oldest are skipped, so check more often for a busy feed.
- Adding a new source brings in its recent history at once, which will fire **New Intel Item**
  for those items.

A good first workflow: **New Marketing Opportunity** → an AI step that takes the `prompt`
field → post the draft where you publish.

## Development

```bash
npm ci
npm run lint
npm run build
npm test
```

`npm run test:e2e` runs the trigger against a live IntelCue API. The tests live in
`../n8n-tests` on purpose; see the README there.
