const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return json(405, { error: "Método não permitido" });
    }

    const payload = await req.json();
    const baseUrl = typeof payload.baseUrl === "string" ? payload.baseUrl.replace(/\/$/, "") : "";
    const apiKey = typeof payload.apiKey === "string" ? payload.apiKey : "";
    const extraHeaders =
      payload.extraHeaders && typeof payload.extraHeaders === "object"
        ? (payload.extraHeaders as Record<string, string>)
        : {};

    const ALLOWED_HOSTS = [
      "generativelanguage.googleapis.com",
      "api.groq.com",
      "openrouter.ai",
    ];

    let host = "";
    try {
      host = new URL(baseUrl).host;
    } catch {
      return json(400, { error: "URL Base da API inválida" });
    }

    if (!ALLOWED_HOSTS.includes(host) && !host.endsWith(".openrouter.ai")) {
      return json(400, { error: `Provedor não permitido: ${host}` });
    }

    delete payload.baseUrl;
    delete payload.apiKey;
    delete payload.extraHeaders;

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        ...extraHeaders,
      },
      body: JSON.stringify(payload),
    });

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => "");
      return new Response(text || JSON.stringify({ error: "Erro do provedor de IA" }), {
        status: upstream.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (err) {
    return json(500, { error: `Erro no proxy de IA: ${(err as Error).message}` });
  }
});
