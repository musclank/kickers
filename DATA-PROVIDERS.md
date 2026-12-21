# KICKERS data providers

KICKERS keeps provider credentials on the server. Never add provider keys to browser code, committed files, or public Vite variables.

## Vercel environment variables

Add these variables to the KICKERS Vercel project:

- `API_FOOTBALL_KEY` — API key from [API-Football](https://dashboard.api-football.com/).
- `GNEWS_API_KEY` — API key from [GNews](https://gnews.io/).

Redeploy the preview after adding or changing environment variables.

## Endpoints

- `GET /api/news?q=football%20OR%20soccer&lang=en&max=10` — returns article metadata and original publisher links.
- `GET /api/football?resource=fixtures&live=all` — live fixtures.
- `GET /api/football?resource=fixtures&date=YYYY-MM-DD` — fixtures for a date.
- `GET /api/football?resource=leagues&country=England&season=2026` — league catalogue.
- `GET /api/football?resource=standings&league=39&season=2026` — standings for a league and season.
- `GET /api/football?resource=teams&league=39&season=2026` — teams in a league and season.
- `GET /api/football?resource=players&team=33&season=2026` — player data for a team and season.
- `GET /api/football?resource=transfers&team=33` — provider transfer records.

Only the documented resource allowlist and query parameters are forwarded. Responses are cached at the Vercel edge to reduce provider quota usage.

## Provider and publishing notes

API-Football currently lists a free tier of 100 requests/day and paid plans for higher volume. Confirm current competition coverage, season availability, and the provider's display/attribution terms before public launch.

GNews Free is for non-commercial evaluation, returns delayed and shortened content, and is not licensed for a commercial production service. Its paid plans are required for commercial use. KICKERS only displays article metadata and links readers to the original publisher; article text and images remain the property of their respective owners. Confirm image-display rights and the selected plan's terms before enabling a public commercial feed.

Without configured keys, the API routes return an explicit not-configured response. The interface must not invent headlines, fixtures, scores, or transfer activity.
