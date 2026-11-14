import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL;
// Chave publicável: é pública por natureza. Toda a proteção está nas regras (RLS) do banco.
const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export type Foto = {
  id: string;
  caminho: string;
  caminho_mini: string;
  largura: number | null;
  altura: number | null;
  ordem: number;
};

export type Moto = {
  id: string;
  slug: string;
  nome: string;
  preco_centavos: number | null;
  preco_obs: string | null;
  descricao: string | null;
  especificacoes: string[];
  status: "rascunho" | "publicado" | "vendido";
  destaque: boolean;
  ordem: number;
  moto_fotos: Foto[];
};

/** Cliente para o servidor (páginas públicas): sem sessão, só lê o que está publicado. */
export function supabaseServidor(): SupabaseClient {
  return createClient(URL_SUPABASE, CHAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

let clienteNavegador: SupabaseClient | null = null;

/** Cliente do painel, no navegador, com a sessão do usuário da equipe. */
export function supabaseNavegador(): SupabaseClient {
  if (typeof window === "undefined") throw new Error("supabaseNavegador() só roda no navegador");
  clienteNavegador ??= createClient(URL_SUPABASE, CHAVE_PUBLICA, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "xtron-painel" },
  });
  return clienteNavegador;
}
