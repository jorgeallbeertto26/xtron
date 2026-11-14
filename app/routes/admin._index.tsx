import { Link } from "react-router";
import type { Route } from "./+types/admin._index";
import { formatarBytes, formatarPreco, fotoUrl } from "../lib/formato";
import { supabaseNavegador, type Moto } from "../lib/supabase";

type Cota = { usado_bytes: number; limite_bytes: number; alerta_bytes: number; bloqueio_bytes: number };
type Item = Pick<Moto, "id" | "nome" | "preco_centavos" | "status" | "destaque" | "moto_fotos">;

export async function clientLoader() {
  const sb = supabaseNavegador();
  const [motos, cota] = await Promise.all([
    sb.from("motos")
      .select("id, nome, preco_centavos, status, destaque, moto_fotos(caminho_mini, ordem)")
      .order("updated_at", { ascending: false })
      .order("ordem", { referencedTable: "moto_fotos", ascending: true })
      .limit(1, { referencedTable: "moto_fotos" }),
    sb.rpc("storage_cota"),
  ]);
  return {
    motos: (motos.data ?? []) as Item[],
    erro: motos.error?.message ?? null,
    cota: (cota.data ?? null) as Cota | null,
  };
}
clientLoader.hydrate = true as const;

export function HydrateFallback() {
  return <p>Carregando…</p>;
}

const ROTULO = { publicado: "No site", rascunho: "Rascunho", vendido: "Vendida" } as const;

export default function ListaMotos({ loaderData }: Route.ComponentProps) {
  const { motos, cota, erro } = loaderData;
  const pct = cota ? Math.min(100, (cota.usado_bytes / cota.limite_bytes) * 100) : 0;
  const nivel = !cota ? "" : cota.usado_bytes >= cota.bloqueio_bytes ? "bloqueio" : cota.usado_bytes >= cota.alerta_bytes ? "alerta" : "";

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1>Motos</h1>
        <Link to="/admin/motos/nova" className="botao">+ Cadastrar moto</Link>
      </div>

      {cota ? (
        <section className="card" aria-label="Espaço para fotos">
          <strong style={{ color: "var(--prata)" }}>Espaço para fotos</strong>
          <div className={`cota-barra ${nivel}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <div style={{ width: `${pct}%` }} />
          </div>
          <span style={{ fontSize: 14, color: "var(--aco)" }}>
            {formatarBytes(cota.usado_bytes)} de 1 GB usados
            {nivel === "alerta" ? " · Atenção: perto do limite gratuito." : ""}
            {nivel === "bloqueio" ? " · Envio de fotos pausado: apague fotos de motos vendidas para liberar espaço." : ""}
          </span>
        </section>
      ) : null}

      {erro ? <p className="aviso aviso-erro">Não foi possível carregar as motos: {erro}</p> : null}

      {motos.length === 0 && !erro ? (
        <div className="vazio">Nenhuma moto cadastrada ainda. Toque em “Cadastrar moto” para começar.</div>
      ) : (
        <ul className="lista-motos">
          {motos.map((m) => {
            const capa = m.moto_fotos[0];
            return (
              <li key={m.id}>
                <Link to={`/admin/motos/${m.id}`} className="item-moto">
                  {capa ? <img src={fotoUrl(capa.caminho_mini)} alt="" /> : <div className="sem-foto" />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="nome">{m.nome}{m.destaque ? " ★" : ""}</div>
                    <div className="meta">{formatarPreco(m.preco_centavos)}</div>
                  </div>
                  <span className={`etiqueta etiqueta-${m.status}`}>{ROTULO[m.status]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
