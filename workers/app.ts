import { createRequestHandler } from "react-router";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
// Caminho gerado pelo painel: <uuid da moto>/<uuid da foto>[-mini].<webp|jpg>
const CAMINHO_FOTO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}(-mini)?\.(webp|jpg)$/;

/**
 * Entrega as fotos a partir do cache da Cloudflare.
 * O Supabase Free tem 5 GB/mês de tráfego: com o cache, cada foto sai do
 * Supabase só uma vez por região, e o navegador do visitante guarda por 1 ano
 * (os nomes são únicos, então uma foto nova nunca reaproveita um nome antigo).
 */
async function servirFoto(request: Request, ctx: ExecutionContext): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Método não permitido", { status: 405 });
  }
  const url = new URL(request.url);
  const caminho = url.pathname.slice("/img/".length);
  if (!CAMINHO_FOTO.test(caminho)) return new Response("Não encontrada", { status: 404 });

  // caches.default existe no Workers; o tipo do navegador (DOM) não o declara
  const cache = (caches as unknown as { default: Cache }).default;
  const chave = new Request(`${url.origin}/img/${caminho}`, { method: "GET" });
  const emCache = await cache.match(chave);
  if (emCache) return emCache;

  const origem = await fetch(`${SUPABASE_URL}/storage/v1/object/public/motos/${caminho}`);
  if (!origem.ok) {
    return new Response("Não encontrada", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  }
  const resposta = new Response(origem.body, {
    headers: {
      "Content-Type": caminho.endsWith(".jpg") ? "image/jpeg" : "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
  ctx.waitUntil(cache.put(chave, resposta.clone()));
  return resposta;
}

function comCabecalhosDeSeguranca(resposta: Response): Response {
  const r = new Response(resposta.body, resposta);
  r.headers.set("X-Content-Type-Options", "nosniff");
  r.headers.set("X-Frame-Options", "DENY");
  r.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  r.headers.set("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  r.headers.set("Strict-Transport-Security", "max-age=31536000");
  return r;
}

/**
 * Anti-pausa do Supabase Free: o projeto pausa após 7 dias sem atividade.
 * O Cron Trigger (grátis) faz uma leitura mínima no catálogo todo dia, às 06h de Brasília.
 */
async function manterSupabaseAtivo(): Promise<void> {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/motos?select=id&limit=1`, {
    headers: { apikey: SUPABASE_CHAVE_PUBLICA, Authorization: `Bearer ${SUPABASE_CHAVE_PUBLICA}` },
  });
  if (!resposta.ok) {
    throw new Error(`Ping do Supabase falhou: HTTP ${resposta.status}`);
  }
  console.log("Ping do Supabase ok");
}

export default {
  async scheduled(_controller, _env, ctx) {
    ctx.waitUntil(manterSupabaseAtivo());
  },

  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/img/")) return servirFoto(request, ctx);
    const resposta = await requestHandler(request, { cloudflare: { env, ctx } });
    return comCabecalhosDeSeguranca(resposta);
  },
} satisfies ExportedHandler<Env>;
