const ALLOWED = new Set([
  "https://mioaini-hub.github.io",
  "https://miowindowlibrary.pages.dev",
  "https://miowindowlibrary.libmio.workers.dev",
  "https://windowlibrary.libmio.workers.dev",
]);

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED.has(origin) ? origin : "https://mioaini-hub.github.io",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (req.method !== "GET") {
      return new Response("Method Not Allowed", { status: 405, headers: cors });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const page = Math.max(1, Math.min(50, Number(url.searchParams.get("page") || 1)));
    if (!q) {
      return Response.json({ documents: [], meta: { is_end: true } }, { headers: cors });
    }

    const target = new URL("https://dapi.kakao.com/v3/search/book");
    target.searchParams.set("query", q);
    target.searchParams.set("size", "15");
    target.searchParams.set("page", String(page));

    const res = await fetch(target.toString(), {
      headers: { Authorization: `KakaoAK ${env.KAKAO_REST_API_KEY}` },
    });
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
    });
  },
};
// deploy 2026-12-26
