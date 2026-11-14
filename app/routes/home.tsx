import { Link } from "react-router";
import type { Route } from "./+types/home";
import { BotaoWhatsFlutuante, Letreiro, LogoAnimado } from "../components/Efeitos";
import { Contato, Rodape, Topo } from "../components/Site";
import { formatarPreco, fotoUrl } from "../lib/formato";
import { LOJA, linkWhatsApp } from "../lib/loja";
import { supabaseServidor, type Moto } from "../lib/supabase";

type MotoCartao = Pick<Moto, "id" | "slug" | "nome" | "preco_centavos" | "preco_obs" | "status" | "destaque" | "moto_fotos">;

export async function loader() {
  const { data, error } = await supabaseServidor()
    .from("motos")
    .select("id, slug, nome, preco_centavos, preco_obs, status, destaque, moto_fotos(caminho_mini, ordem)")
    .in("status", ["publicado", "vendido"])
    .order("status", { ascending: true }) // publicado antes de vendido
    .order("destaque", { ascending: false })
    .order("ordem", { ascending: true })
    .order("created_at", { ascending: false })
    .order("ordem", { referencedTable: "moto_fotos", ascending: true })
    .limit(1, { referencedTable: "moto_fotos" });
  if (error) console.error("catálogo:", error.message);
  return { motos: (data ?? []) as MotoCartao[] };
}

export function headers() {
  return { "Cache-Control": "public, max-age=60, s-maxage=60" };
}

export function meta({}: Route.MetaArgs) {
  const descricao = "Motos elétricas com preço no site, peças à pronta entrega, personalização e peças para revenda em Nova Iguaçu – RJ.";
  return [
    { title: "X-Tron Nova Iguaçu · Motos elétricas e peças" },
    { name: "description", content: descricao },
    { property: "og:title", content: "X-Tron Nova Iguaçu · Mobilidade Elétrica" },
    { property: "og:description", content: descricao },
    { property: "og:type", content: "website" },
    { property: "og:image", content: "/logo-xtron-512.png" },
  ];
}

const SERVICOS = ["Motos à pronta entrega", "Peças à pronta entrega", "Personalizações", "Peças para revenda", "Nova Iguaçu – RJ"];

export default function Home({ loaderData }: Route.ComponentProps) {
  const { motos } = loaderData;
  const disponiveis = motos.filter((m) => m.status === "publicado").length;

  return (
    <>
      <Topo />
      <main>
        <section className="hero-palco">
          <div className="hero-luz" aria-hidden="true" />
          <div className="container hero">
            <div className="hero-texto">
              <p className="sobretitulo entrada" style={{ animationDelay: "0ms" }}>X-Tron · {LOJA.cidade}</p>
              <h1 className="titulo entrada" style={{ animationDelay: "120ms" }}>
                Sua moto elétrica, <span className="texto-eletrico">pronta para rodar.</span>
              </h1>
              <p className="texto-apoio entrada" style={{ animationDelay: "240ms" }}>
                Veja os modelos com foto e preço, escolha a sua e fale direto com a loja. Motos e peças à pronta
                entrega, personalização e peças para revenda.
              </p>
              <div className="acoes entrada" style={{ animationDelay: "360ms" }}>
                <a className="botao botao-brilho" href="#motos">
                  {disponiveis > 0 ? `Ver ${disponiveis} ${disponiveis === 1 ? "moto disponível" : "motos disponíveis"}` : "Ver motos e preços"}
                </a>
                <a className="botao botao-secundario" href={linkWhatsApp("Olá! Vim pelo site da X-Tron.")} target="_blank" rel="noopener noreferrer">
                  Falar no WhatsApp
                </a>
              </div>
              <ul className="selos-confianca entrada" style={{ animationDelay: "480ms" }}>
                <li>Pronta entrega</li>
                <li>Peças em estoque</li>
                <li>Loja física no Centro</li>
              </ul>
            </div>
            <LogoAnimado className="entrada-logo" />
          </div>
        </section>

        <Letreiro itens={SERVICOS} />

        <section id="motos" className="container secao">
          <div className="cabecalho-secao" data-revelar>
            <div>
              <p className="sobretitulo">Catálogo</p>
              <h2 className="titulo">Motos elétricas</h2>
            </div>
            <p className="texto-apoio" style={{ margin: 0 }}>Preço direto no site. Gostou? Toque na moto e chame a loja no WhatsApp.</p>
          </div>
          {motos.length === 0 ? (
            <div className="vazio" data-revelar style={{ marginTop: 32 }}>
              Novos modelos chegando. <a href={linkWhatsApp("Olá! Quais motos vocês têm disponíveis?")} target="_blank" rel="noopener noreferrer">Pergunte no WhatsApp</a>.
            </div>
          ) : (
            <div className="grade-motos">
              {motos.map((m, i) => (
                <CartaoMoto key={m.id} moto={m} prioridade={i < 2} />
              ))}
            </div>
          )}
        </section>

        <section className="secao-escura">
          <div className="container secao">
            <div data-revelar>
              <p className="sobretitulo">Como comprar</p>
              <h2 className="titulo">Simples assim</h2>
            </div>
            <ol className="passos">
              <li data-revelar><span className="passo-num">1</span><strong>Escolha no site</strong>Fotos, especificações e preço de cada moto.</li>
              <li data-revelar><span className="passo-num">2</span><strong>Chame no WhatsApp</strong>A mensagem já vai com o modelo que você escolheu.</li>
              <li data-revelar><span className="passo-num">3</span><strong>Venha à loja</strong>Veja de perto e saia rodando.</li>
            </ol>
          </div>
        </section>

        <section id="pecas" className="container secao pecas">
          <div data-revelar>
            <p className="sobretitulo">Peças e serviços</p>
            <h2 className="titulo">Tudo o que sua moto precisa</h2>
          </div>
          <div className="grade-servicos">
            <article className="servico" data-revelar>
              <h3>Peças à pronta entrega</h3>
              <p>Reposição sem esperar encomenda.</p>
              <a href={linkWhatsApp("Olá! Quero consultar uma peça.")} target="_blank" rel="noopener noreferrer">Consultar uma peça →</a>
            </article>
            <article className="servico" data-revelar>
              <h3>Personalizações</h3>
              <p>Deixe a moto com a sua cara.</p>
              <a href={linkWhatsApp("Olá! Quero personalizar minha moto.")} target="_blank" rel="noopener noreferrer">Pedir orçamento →</a>
            </article>
            <article className="servico" data-revelar>
              <h3>Peças para revenda</h3>
              <p>Atendimento para lojistas.</p>
              <a href={linkWhatsApp("Olá! Sou lojista e quero comprar peças para revenda.")} target="_blank" rel="noopener noreferrer">Sou lojista →</a>
            </article>
          </div>
        </section>

        <Contato />
      </main>
      <Rodape />
      <BotaoWhatsFlutuante />
    </>
  );
}

function CartaoMoto({ moto, prioridade }: { moto: MotoCartao; prioridade: boolean }) {
  const capa = moto.moto_fotos[0];
  const vendida = moto.status === "vendido";
  return (
    <Link to={`/motos/${moto.slug}`} className={`cartao-moto${vendida ? " vendida" : ""}`} data-revelar>
      <div className="foto">
        {capa ? (
          <img src={fotoUrl(capa.caminho_mini)} alt={moto.nome} loading={prioridade ? "eager" : "lazy"} width={600} height={750} />
        ) : null}
        {vendida ? <span className="selo selo-vendida">VENDIDA</span> : moto.destaque ? <span className="selo selo-destaque">DESTAQUE</span> : null}
      </div>
      <div className="info">
        <h3>{moto.nome}</h3>
        <span className="preco">{vendida ? "Vendida" : formatarPreco(moto.preco_centavos)}</span>
        {!vendida && moto.preco_obs ? <span className="preco-obs">{moto.preco_obs}</span> : null}
        {!vendida ? <span className="ver-detalhes">Ver detalhes →</span> : null}
      </div>
    </Link>
  );
}
