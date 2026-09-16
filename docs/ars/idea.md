# RTS Marketing Data Aggregator — Architecture
### Free sources only. No scraping. Tech-agnostic.

---

## 1. Scope & Constraints

This architecture is built under three hard rules:

- **No paid tools.** Gamalytic, VG Insights/Sensor Tower, and anything requiring a subscription are excluded, no matter how good their data is.
- **No scraping.** Every source below is either an official public JSON endpoint or data you already own (your own Steamworks account). Nothing here parses rendered HTML pages, and nothing here violates a site's terms of service.
- **Tech-agnostic.** This describes *what* to pull, *from where*, *how often*, and *why it's worth the effort* — not which language or framework to use. A short stack suggestion sits at the very end; everything above it holds regardless of what you build it in.

Sources are grouped into three tiers by **ROI = signal value ÷ effort to acquire**. Build Tier 1 first, run it for a few weeks, then decide if Tier 2 is worth your time. Most solo data-aggregator projects die from scope creep, not from missing sources — resist wiring in everything on day one.

---

## 2. Tier 1 — Build These First

### 2.1 Steam Reviews

**What it is:** A public, unauthenticated JSON endpoint that returns full review text, recommendation status, playtime, and timestamps for any Steam app.

**Endpoint pattern:**
```
https://store.steampowered.com/appreviews/{appid}?json=1&filter=recent&language=all&review_type=negative&num_per_page=100&cursor=*
```
Swap `review_type=negative` for `all` or `positive` as needed. The `cursor` field in the response lets you page through the full review set.

**What you get:** Review count, positive/negative ratio, individual review text, playtime-at-review, and posting date — for your comp list and, post-launch, your own game.

**Access & auth:** None required. It's a GET request.

**Rate limits:** Undocumented officially, but a few requests per second with reasonable delays between calls is standard practice and won't get you blocked. Don't hammer it in a tight loop.

**ROI rationale:** This is the single highest-value source in the whole architecture. Pull negative reviews weekly for your comp list, run basic keyword-frequency counts ("pathfinding," "clunky," "balance," "boring," "buggy"), and you have a running, evidence-based list of what actually kills RTS games — updated automatically, at zero cost.

**Gotchas:** This endpoint is not officially documented by Valve as a stable public API — it's the same one the store page itself uses — so treat a schema change as a possibility, not a certainty. Build a small amount of defensive parsing (missing fields, empty pages) rather than assuming the shape never changes.

---

### 2.2 Steam Store Metadata

**What it is:** A public JSON endpoint returning a game's price, tags, platforms, description, screenshots, and release date.

**Endpoint pattern:**
```
https://store.steampowered.com/api/appdetails?appids={appid}&cc=us&l=en
```
Change `cc` (country code) to pull regional pricing for a specific market.

**What you get:** Current price (and, by polling regularly, your own price-history log), full tag list, supported platforms, release date, short/long description, and screenshot/video URLs.

**Access & auth:** None required.

**Rate limits:** Similar informal etiquette to the reviews endpoint — space out calls, don't parallelize hundreds of requests at once.

**ROI rationale:** Cheap to pull, and price/tag changes are meaningful signals — a comp dropping its price or adding a tag tells you something about how their launch or mid-life sales are going. Pulling this weekly builds you a free price-history log without needing SteamDB at all.

**Gotchas:** This does not return player counts or wishlist data — those genuinely aren't public anywhere without scraping (see Section 4).

---

### 2.3 Your Own Steamworks Data

**What it is:** Once your Steam page is live, the Steamworks Partner site is where Valve gives you first-party data on your own game: wishlist adds/deletes, page views, conversion by traffic source, and regional breakdowns.

**What you get:** Daily wishlist velocity, page-visit-to-wishlist conversion, which traffic sources (browse, search, tag pages, external) are actually working, and regional performance.

**Access & auth:** Requires your developer login. Data is exportable as CSV from the Partner dashboard; a subset is also available via the Steamworks Web API using your publisher key, tied specifically to your own app.

**Rate limits:** N/A — it's your own account.

**ROI rationale:** This is the richest data you will ever have access to, because it's first-party and yours. Nothing free or paid from a third party will ever match it for your own game. Prioritize setting up a scheduled export/import of this over any external source once your page exists.

**Gotchas:** Doesn't exist until you have a Coming Soon page live. Nothing to do here in pre-alpha except plan for it.

---

## 3. Tier 2 — Build Once Tier 1 Is Stable

### 3.1 Reddit (public JSON)

**What it is:** Reddit exposes read-only JSON for any public subreddit without authentication, though registering a free app gets you a higher, more reliable rate limit.

**Endpoint pattern:**
```
https://www.reddit.com/r/RealTimeStrategy/new.json?limit=100
https://www.reddit.com/r/RealTimeStrategy/about.json
```
The first gives recent posts (title, score, comment count, timestamp); the second gives subscriber count and community metadata.

**Access & auth:** Anonymous access works for light use but is rate-limited and requires you to set a descriptive User-Agent header. For anything running on a schedule, register a free app at reddit.com/prefs/apps and use OAuth — it's free and takes ten minutes, and gets you a much safer 60 requests/minute.

**ROI rationale:** r/RealTimeStrategy (and any comp-specific subreddits) is where the genre's core audience actually talks. Tracking subscriber growth and which comp-game threads get traction weekly is a low-effort community pulse check.

**Gotchas:** Anonymous, unauthenticated polling on a schedule is the kind of use case Reddit's rate limits are designed to catch — register the free app rather than skip this step.

---

### 3.2 Twitch (Helix API)

**What it is:** Twitch's official, free developer API. Requires a free developer account and app registration at dev.twitch.tv, then an app access token via the client-credentials OAuth flow (also free, no card required).

**What you get:** Live viewer counts by game/category, current stream count, and — by polling and storing snapshots yourself — a self-built viewership trend over time for your comp list.

**Endpoint pattern (conceptually):** look up a game's ID via the games endpoint, then query streams filtered by that game ID for live viewer counts.

**ROI rationale:** Genre-level Twitch viewership is a real demand signal, and per-comp viewership tells you whether a competitor's launch is actually holding an audience or not. Since there's no official historical endpoint, you build the history yourself by snapshotting regularly — a few times a day is enough.

**Gotchas:** Free tier gives you the *current* state only — no built-in history, so the value comes entirely from how consistently you snapshot it yourself.

---

## 4. Tier 3 — Context Layer (Optional)

### 4.1 IGDB

**What it is:** A free, official API covering aggregated critic/user scores, release metadata, and platform info across the industry. Authentication piggybacks on the same free Twitch developer credentials from Section 3.2.

**ROI rationale:** Good for populating a "what's coming in the genre" reference table without manually tracking every studio's announcements. Weak on anything Steam-specific — no wishlists, no player counts, no review text.

**Verdict:** Wire in once Tier 1 and 2 are running, not before. It's context, not a decision driver.

---

## 5. What's Explicitly Excluded, and Why

| Source | Why it's out |
|---|---|
| **Gamalytic** | Paid ($25–75/month) — excluded per your constraint, even though its wishlist/revenue estimates are genuinely good. |
| **VG Insights / Sensor Tower** | No public pricing anymore; moved to enterprise sales after the Sensor Tower acquisition. |
| **SteamDB (automated)** | No official public API exists yet — as of their September 2026 acquisition by Nexus Mods, one is only "under consideration" with no launch date. Automating access means scraping HTML, which is both against your constraint and against their terms. |
| **SteamDB (manual)** | Still worth using **by hand** — it's free, has no login wall, and gives you price-history and concurrent-player data nothing else here provides. Budget ten minutes a week to check it manually rather than trying to automate it. |
| **Metacritic scraping** | Fragile, ToS-violating, and not predictive of Steam success anyway (a comp can have a solid critic score and a dead player base). |
| **Automated sentiment NLP on YouTube/Twitch chat** | High engineering effort, low reliable signal. A human watching a few videos gets better read on tone than a sentiment model does for a data set this small. |

---

## 6. Pipeline Architecture (generic, tech-agnostic)

```mermaid
flowchart LR
    A[Scheduled Ingestion<br/>one job per source] --> B[Raw Snapshot Store<br/>timestamped, per-source]
    B --> C[Normalization Layer<br/>consistent schema per entity]
    C --> D[Analysis Layer<br/>trend deltas, keyword clustering]
    D --> E[Presentation Layer<br/>dashboard / query surface]
```

- **Ingestion:** One independent job per source, run on its own schedule (see cadence table below). Independence matters — if the Reddit job breaks, the Steam reviews job should keep running.
- **Raw storage:** Store every pull as a timestamped snapshot before any processing. This lets you re-run analysis later without re-fetching, and gives you an audit trail if a source's data looks wrong.
- **Normalization:** Map each source's raw response into a small number of consistent entity types (see Section 7) so your analysis layer doesn't need to know where data came from.
- **Analysis:** Keyword clustering on review text, week-over-week deltas on price/subscriber/viewer counts, and simple threshold alerts (e.g., "negative review rate jumped 15% this week").
- **Presentation:** Doesn't need to be fancy. A weekly-refreshed table or pivot view answering "what changed this week" is enough to be useful — resist the urge to build a polished dashboard before the pipeline itself is boring and reliable.

---

## 7. Data Model (generic schema, not tied to any database)

**Game** (one row per comp title + your own game)
`appid, name, first_tracked_date, last_checked_date`

**ReviewSnapshot**
`appid, date, total_reviews, positive_pct, top_negative_keywords[], sample_size`

**PriceSnapshot**
`appid, date, region, price, currency, tags[]`

**CommunitySnapshot**
`appid, date, subreddit_subscribers, twitch_avg_viewers (nullable)`

**WishlistSnapshot** (your own game only)
`date, adds, deletes, net, page_views, conversion_rate, top_traffic_source`

Keep these flat and simple. The value of this project comes from consistency over months, not from a sophisticated schema on day one.

---

## 8. Refresh Cadence & Effort Matrix

| Source | Frequency | Setup Effort | Ongoing Effort | ROI |
|---|---|---|---|---|
| Steam Reviews | Weekly | Low | Near-zero | **Highest** |
| Steam Store Metadata | Weekly | Low | Near-zero | **Highest** |
| Steamworks (own data) | Weekly (or daily near launch) | Low | Low | **Highest** |
| Reddit | Weekly | Low | Near-zero | Medium |
| Twitch Helix | 2–3x/day (for trend) | Medium | Low | Medium |
| IGDB | Monthly | Medium | Near-zero | Low |
| SteamDB | Weekly, **manual only** | None | 10 min/week | Medium (but unautomatable) |

---