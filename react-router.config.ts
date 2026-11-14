import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  future: {
    // Necessário para rodar no ambiente dos Cloudflare Workers via plugin do Vite
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
