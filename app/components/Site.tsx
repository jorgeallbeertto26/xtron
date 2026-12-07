import { Link } from "react-router";
import { LOJA, linkWhatsApp } from "../lib/loja";

export function Topo() {
  return (
    <header className="topo">
      <div className="container">
        <Link to="/" className="marca" aria-label="X-Tron — início">
          <img src="/logo-xtron-128.png" alt="" width={52} height={52} />
          <span><b>X-</b>TRON</span>
        </Link>
        <nav className="menu" aria-label="Principal">
          <a href="/#motos">Motos</a>
          <a href="/#pecas">Peças</a>
          <a href="/#contato">Contato</a>
        </nav>
        <a className="botao botao-pequeno" href={linkWhatsApp("Olá! Vim pelo site da X-Tron.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </header>
  );
}

export function Contato() {
  return (
    <section id="contato" className="contato">
      <div className="container secao">
        <p className="sobretitulo">Contato</p>
        <h2 className="titulo">Venha conhecer a X-Tron</h2>
        <dl className="dados">
          <dt>Endereço</dt>
          <dd>{LOJA.endereco || LOJA.cidade}</dd>
          {LOJA.horario ? (<><dt>Horário</dt><dd>{LOJA.horario}</dd></>) : null}
          <dt>Instagram</dt>
          <dd><a href={LOJA.instagram} target="_blank" rel="noopener noreferrer">{LOJA.instagramUsuario}</a></dd>
        </dl>
        <a className="botao" href={linkWhatsApp("Olá! Vim pelo site da X-Tron.")} target="_blank" rel="noopener noreferrer">
          Chamar no WhatsApp
        </a>
        {LOJA.endereco ? (
          <a className="botao botao-secundario" style={{ marginLeft: 12 }}
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LOJA.endereco)}`}
            target="_blank" rel="noopener noreferrer">
            Como chegar
          </a>
        ) : null}
      </div>
    </section>
  );
}

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="container">
        <p style={{ margin: 0 }}>{LOJA.nome} · {LOJA.slogan} · CNPJ {LOJA.cnpj}</p>
        <Link to="/admin">Área restrita</Link>
      </div>
    </footer>
  );
}
