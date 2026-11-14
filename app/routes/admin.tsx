import { Link, Outlet, redirect, useNavigate } from "react-router";
import type { Route } from "./+types/admin";
import { supabaseNavegador } from "../lib/supabase";

// O painel roda só no navegador: a sessão fica no aparelho de quem entrou
// e todas as permissões são verificadas pelo banco (RLS), não pela tela.
export async function clientLoader() {
  const sb = supabaseNavegador();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw redirect("/admin/login");
  const { data: equipe } = await sb.from("admins").select("papel").eq("user_id", session.user.id).maybeSingle();
  if (!equipe) {
    await sb.auth.signOut();
    throw redirect("/admin/login?erro=sem-acesso");
  }
  return { email: session.user.email ?? "", papel: equipe.papel as "admin" | "editor" };
}
clientLoader.hydrate = true as const;

export function meta() {
  return [{ title: "Painel · X-Tron" }, { name: "robots", content: "noindex, nofollow" }];
}

export function HydrateFallback() {
  return <div className="painel"><p className="painel-conteudo">Carregando o painel…</p></div>;
}

export default function LayoutPainel({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  async function sair() {
    await supabaseNavegador().auth.signOut();
    navigate("/admin/login");
  }
  return (
    <div className="painel">
      <header className="painel-topo">
        <Link to="/admin" className="marca" aria-label="Painel — início">
          <img src="/logo-xtron-128.png" alt="" width={40} height={40} />
          <span><b>X-</b>TRON · Painel</span>
        </Link>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 14, color: "var(--aco)" }}>{loaderData.email}</span>
          <a href="/" target="_blank" rel="noopener" className="botao botao-secundario botao-pequeno">Ver site</a>
          <button type="button" onClick={sair} className="botao botao-secundario botao-pequeno">Sair</button>
        </div>
      </header>
      <main className="painel-conteudo">
        <Outlet />
      </main>
    </div>
  );
}
