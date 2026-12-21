const NEWS_ENDPOINT = "https://gnews.io/api/v4/search";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "News feed is not configured.", code: "NEWS_PROVIDER_NOT_CONFIGURED" });

  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "football OR soccer";
  const lang = typeof req.query.lang === "string" && /^[a-z]{2}$/.test(req.query.lang) ? req.query.lang : "en";
  const max = Math.min(10, Math.max(1, Number.parseInt(String(req.query.max || "10"), 10) || 10));
  const url = new URL(NEWS_ENDPOINT);
  url.searchParams.set("q", query || "football OR soccer");
  url.searchParams.set("lang", lang);
  url.searchParams.set("max", String(max));
  url.searchParams.set("sortby", "publishedAt");
  url.searchParams.set("apikey", apiKey);

  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const payload = await response.json();
    if (!response.ok) {
      console.error("GNews request failed", response.status, payload?.errors || payload?.message || "provider error");
      return res.status(response.status === 429 ? 429 : 502).json({ error: "The news provider could not complete the request.", code: "NEWS_PROVIDER_ERROR" });
    }
    const articles = Array.isArray(payload.articles) ? payload.articles.map((article) => ({
      title: article.title || "",
      description: article.description || "",
      url: article.url || "",
      image: article.image || "",
      publishedAt: article.publishedAt || null,
      source: article.source?.name || "Source unavailable"
    })).filter((article) => article.title && /^https?:\/\//i.test(article.url)) : [];
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({ articles, totalArticles: payload.totalArticles || articles.length, provider: "GNews", updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("News feed request failed", error);
    return res.status(502).json({ error: "Unable to reach the news provider.", code: "NEWS_NETWORK_ERROR" });
  }
}
