import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/moto";
import { BotaoWhatsFlutuante } from "../components/Efeitos";
import { Contato, Rodape, Topo } from "../components/Site";
import { formatarPreco, fotoUrl } from "../lib/formato";
import { linkWhatsApp } from "../lib/loja";
import { supabaseServidor, type Moto } from "../lib/supabase";

export async function loader({ params, request }: Route.LoaderArgs) {
  const { data, error } = await supabaseServidor()
    .from("motos")
    .select("id, slug, nome, preco_centavos, preco_obs, descricao, especificacoes, status, destaque, ordem, moto_fotos(id, caminho, caminho_mini, largura, altura, ordem)")
    .eq("slug", params.slug)
    .in("status", ["publicado", "vendido"])
    .order("ordem", { referencedTable: "moto_fotos", ascending: true })
    .maybeSingle();
  if (error) console.error("moto:", error.message);
  if (!data) throw new Response("Não encontrada", { status: 404 });
  return { moto: data as Moto, origem: new URL(request.url).origin };
}

export function headers() {
  return { "Cache-Control": "public, max-age=60, s-maxage=60" };
}

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [{ title: "Moto não encontrada · X-Tron" }];
  const { moto, origem } = data;
  const preco = moto.status === "vendido" ? "Vendida" : formatarPreco(moto.preco_centavos);
  const descricao = `${moto.nome} — ${preco}. Moto elétrica na X-Tron Nova Iguaçu.`;
  const capa = moto.moto_fotos[0];
  return [
    { title: `${moto.nome} · ${preco} · X-Tron Nova Iguaçu` },
    { name: "description", content: descricao },
    { property: "og:title", content: `${moto.nome} · ${preco}` },
    { property: "og:description", content: descricao },
    { property: "og:type", content: "product" },
    ...(capa ? [{ property: "og:image", content: `${origem}${fotoUrl(capa.caminho)}` }] : []),
  ];
}

export default function PaginaMoto({ loaderData }: Route.ComponentProps) {
  const { moto, origem } = loaderData;
  const [atual, setAtual] = useState(0);
  const fotos = moto.moto_fotos;
  const foto = fotos[atual];
  const vendida = moto.status === "vendido";
  const mensagem = `Olá! Tenho interesse na ${moto.nome} (${formatarPreco(moto.preco_centavos)}). ${origem}/motos/${moto.slug}`;

  return (
    <>
      <Topo />
      <main className="container">
        <p style={{ marginTop: 24 }}><Link to="/#motos">← Todas as motos</Link></p>
        <div className="moto">
          <div>
            <div className="galeria-principal">
              {foto ? (
                <img src={fotoUrl(foto.caminho)} alt={`${moto.nome} — foto ${atual + 1} de ${fotos.length}`}
                  width={foto.largura ?? undefined} height={foto.altura ?? undefined} />
              ) : null}
            </div>
            {fotos.length > 1 ? (
              <div className="miniaturas">
                {fotos.map((f, i) => (
                  <button key={f.id} type="button" onClick={() => setAtual(i)} aria-current={i === atual}
                    aria-label={`Ver foto ${i + 1}`}>
                    <img src={fotoUrl(f.caminho_mini)} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="ficha">
            <h1 className="titulo">{moto.nome}</h1>
            <div>
              <div className="preco">{vendida ? "Vendida" : formatarPreco(moto.preco_centavos)}</div>
              {!vendida && moto.preco_obs ? <div className="preco-obs">{moto.preco_obs}</div> : null}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <a className="botao" href={linkWhatsApp(mensagem)} target="_blank" rel="noopener noreferrer">
                {vendida ? "Perguntar por modelo parecido" : "Quero esta moto"}
              </a>
            </div>
            {moto.descricao ? <p className="descricao">{moto.descricao}</p> : null}
            {moto.especificacoes.length > 0 ? (
              <section>
                <h2 style={{ fontFamily: "var(--fonte-titulo)", fontSize: 20, color: "var(--prata)", margin: "0 0 12px" }}>Especificações</h2>
                <ul className="especificacoes">
                  {moto.especificacoes.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      </main>
      <Contato />
      <Rodape />
      <BotaoWhatsFlutuante />
    </>
  );
}
