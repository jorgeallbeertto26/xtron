import { useState, type FormEvent } from "react";
import { redirect, useNavigate, useSearchParams } from "react-router";
import { supabaseNavegador } from "../lib/supabase";

export async function clientLoader() {
  const { data: { session } } = await supabaseNavegador().auth.getSession();
  if (session) throw redirect("/admin");
  return null;
}
clientLoader.hydrate = true as const;

export function meta() {
  return [{ title: "Entrar · Painel X-Tron" }, { name: "robots", content: "noindex, nofollow" }];
}

export function HydrateFallback() {
  return <div className="painel"><p className="painel-conteudo">Carregando…</p></div>;
}

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [erro, setErro] = useState(params.get("erro") === "sem-acesso" ? "Este usuário não tem acesso ao painel." : "");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setEnviando(true);
    setErro("");
    const { error } = await supabaseNavegador().auth.signInWithPassword({
      email: String(dados.get("email") ?? "").trim(),
      password: String(dados.get("senha") ?? ""),
    });
    setEnviando(false);
    if (error) {
      setErro("E-mail ou senha incorretos.");
      return;
    }
    navigate("/admin");
  }

  return (
    <div className="painel" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <form className="card formulario" onSubmit={entrar} style={{ width: "min(400px, 100%)" }}>
        <img src="/logo-xtron-256.png" alt="X-Tron" width={120} height={120} style={{ margin: "0 auto" }} />
        <h1 style={{ textAlign: "center" }}>Painel da loja</h1>
        {erro ? <p className="aviso aviso-erro" role="alert">{erro}</p> : null}
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input id="senha" name="senha" type="password" autoComplete="current-password" required minLength={8} />
        </div>
        <button className="botao" type="submit" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
        <a href="/" style={{ textAlign: "center", fontSize: 14 }}>← Voltar ao site</a>
      </form>
    </div>
  );
}
