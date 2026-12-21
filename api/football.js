const API_BASE = "https://v3.football.api-sports.io/";
const ALLOWED_RESOURCES = new Set(["fixtures", "leagues", "standings", "teams", "players", "transfers", "topscorers"]);

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) return res.status(503).json({ error: "Football data is not configured.", code: "FOOTBALL_PROVIDER_NOT_CONFIGURED" });

  const resource = typeof req.query.resource === "string" ? req.query.resource : "fixtures";
  if (!ALLOWED_RESOURCES.has(resource)) return res.status(400).json({ error: "Unsupported football data resource." });

  const allowedParams = ["id", "ids", "live", "date", "from", "to", "league", "season", "team", "country", "search", "page", "timezone", "last", "next", "round", "venue", "type"];
  const url = new URL(resource, API_BASE);
  for (const key of allowedParams) {
    const value = req.query[key];
    if (typeof value === "string" && value.length > 0 && value.length <= 100) url.searchParams.set(key, value);
  }
  if (resource === "fixtures" && !url.searchParams.size) url.searchParams.set("live", "all");

  try {
    const response = await fetch(url, { headers: { "x-apisports-key": apiKey, Accept: "application/json" } });
    const payload = await response.json();
    if (!response.ok || (Array.isArray(payload.errors) && payload.errors.length)) {
      console.error("API-Football request failed", response.status, payload.errors || "provider error");
      return res.status(response.status === 429 ? 429 : 502).json({ error: "The football data provider could not complete the request.", code: "FOOTBALL_PROVIDER_ERROR" });
    }
    res.setHeader("Cache-Control", resource === "fixtures" ? "s-maxage=30, stale-while-revalidate=60" : "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ response: Array.isArray(payload.response) ? payload.response : [], results: payload.results || 0, paging: payload.paging || null, provider: "API-Football", updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Football data request failed", error);
    return res.status(502).json({ error: "Unable to reach the football data provider.", code: "FOOTBALL_NETWORK_ERROR" });
  }
}
