import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { supabaseNavegador } from "../lib/supabase";

export function meta() {
  return [{ title: "Nova senha · Painel X-Tron" }, { name: "robots", content: "noindex, nofollow" }];
}

/**
 * Destino do link "Esqueci minha senha" enviado pelo Supabase Auth.
 * O cliente do Supabase lê o token do link (detectSessionInUrl) e abre uma sessão
 * de recuperação; aqui a pessoa só define a senha nova.
 */
export default function NovaSenha() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<"verificando" | "pronto" | "invalido">("verificando");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const sb = supabaseNavegador();
    let ativo = true;
    const { data: assinatura } = sb.auth.onAuthStateChange((evento, sessao) => {
      if (ativo && sessao && (evento === "PASSWORD_RECOVERY" || evento === "SIGNED_IN")) setEstado("pronto");
    });
    sb.auth.getSession().then(({ data: { session } }) => {
      if (!ativo) return;
      if (session) setEstado("pronto");
      else if (!window.location.hash.includes("access_token")) setEstado("invalido");
    });
    const limite = window.setTimeout(() => ativo && setEstado((e) => (e === "verificando" ? "invalido" : e)), 8000);
    return () => {
      ativo = false;
      window.clearTimeout(limite);
      assinatura.subscription.unsubscribe();
    };
  }, []);

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const senha = String(dados.get("senha") ?? "");
    if (senha !== String(dados.get("confirmar") ?? "")) {
      setErro("As duas senhas não são iguais.");
      return;
    }
    setSalvando(true);
    setErro("");
    const { error } = await supabaseNavegador().auth.updateUser({ password: senha });
    setSalvando(false);
    if (error) {
      setErro("Não foi possível salvar a senha. Use pelo menos 8 caracteres e tente de novo.");
      return;
    }
    window.history.replaceState(null, "", "/admin/nova-senha");
    navigate("/admin");
  }

  return (
    <div className="painel" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <form className="card formulario" onSubmit={salvar} style={{ width: "min(400px, 100%)" }}>
        <img src="/logo-xtron-256.png" alt="X-Tron" width={120} height={120} style={{ margin: "0 auto" }} />
        <h1 style={{ textAlign: "center" }}>Criar senha nova</h1>
        {estado === "verificando" ? <p className="aviso aviso-info" role="status">Conferindo o link…</p> : null}
        {estado === "invalido" ? (
          <p className="aviso aviso-erro" role="alert">
            Este link é inválido ou expirou. Volte ao login e toque em "Esqueci minha senha" para receber outro.
          </p>
        ) : null}
        {erro ? <p className="aviso aviso-erro" role="alert">{erro}</p> : null}
        {estado === "pronto" ? (
          <>
            <div className="campo">
              <label htmlFor="senha">Senha nova</label>
              <input id="senha" name="senha" type="password" autoComplete="new-password" required minLength={8} />
            </div>
            <div className="campo">
              <label htmlFor="confirmar">Repita a senha nova</label>
              <input id="confirmar" name="confirmar" type="password" autoComplete="new-password" required minLength={8} />
            </div>
            <button className="botao" type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Salvar senha e entrar"}</button>
          </>
        ) : null}
        <a href="/admin/login" style={{ textAlign: "center", fontSize: 14 }}>← Voltar ao login</a>
      </form>
    </div>
  );
}
