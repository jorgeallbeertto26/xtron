import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/admin.moto";
import { fotoUrl, gerarSlug, lerPreco, precoParaCampo } from "../lib/formato";
import { otimizarFoto } from "../lib/imagens";
import { supabaseNavegador, type Moto } from "../lib/supabase";

const LIMITE_FOTOS = 12;

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  if (params.id === "nova") return { moto: null };
  const { data, error } = await supabaseNavegador()
    .from("motos")
    .select("*, moto_fotos(id, caminho, caminho_mini, largura, altura, ordem)")
    .eq("id", params.id)
    .order("ordem", { referencedTable: "moto_fotos", ascending: true })
    .maybeSingle();
  if (error || !data) throw new Response("Moto não encontrada", { status: 404 });
  return { moto: data as Moto };
}
clientLoader.hydrate = true as const;

export function HydrateFallback() {
  return <p>Carregando…</p>;
}

type FotoTela =
  | { chave: string; tipo: "existente"; id: string; caminho: string; caminho_mini: string; preview: string }
  | { chave: string; tipo: "nova"; preview: string; grande: Blob; mini: Blob; extensao: "webp" | "jpg"; largura: number; altura: number };

type Status = Moto["status"];

export default function FormularioMoto({ loaderData }: Route.ComponentProps) {
  const { moto } = loaderData;
  const navigate = useNavigate();
  const editando = Boolean(moto);

  const [nome, setNome] = useState(moto?.nome ?? "");
  const [preco, setPreco] = useState(precoParaCampo(moto?.preco_centavos ?? null));
  const [precoObs, setPrecoObs] = useState(moto?.preco_obs ?? "");
  const [descricao, setDescricao] = useState(moto?.descricao ?? "");
  const [specs, setSpecs] = useState((moto?.especificacoes ?? []).join("\n"));
  const [status, setStatus] = useState<Status>(moto?.status ?? "publicado");
  const [destaque, setDestaque] = useState(moto?.destaque ?? false);
  const [fotos, setFotos] = useState<FotoTela[]>(
    (moto?.moto_fotos ?? []).map((f) => ({
      chave: f.id, tipo: "existente", id: f.id, caminho: f.caminho, caminho_mini: f.caminho_mini, preview: fotoUrl(f.caminho_mini),
    })),
  );
  const [removidas, setRemovidas] = useState<{ id: string; caminho: string; caminho_mini: string }[]>([]);
  const [processando, setProcessando] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [progresso, setProgresso] = useState("");
  const [erro, setErro] = useState("");
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const urlsCriadas = useRef<string[]>([]);
  // Guarda o id assim que a moto é criada: se um envio de foto falhar, tentar de novo não duplica a moto.
  const motoIdRef = useRef<string | undefined>(moto?.id);

  useEffect(() => () => urlsCriadas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function adicionarFotos(e: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!arquivos.length) return;
    const vagas = LIMITE_FOTOS - fotos.length;
    if (vagas <= 0) { setErro(`Limite de ${LIMITE_FOTOS} fotos por moto.`); return; }
    setErro("");
    setProcessando((n) => n + Math.min(vagas, arquivos.length));
    for (const arquivo of arquivos.slice(0, vagas)) {
      try {
        const o = await otimizarFoto(arquivo);
        const preview = URL.createObjectURL(o.mini);
        urlsCriadas.current.push(preview);
        setFotos((atual) => [...atual, { chave: crypto.randomUUID(), tipo: "nova", preview, ...o }]);
      } catch (falha) {
        setErro(falha instanceof Error ? falha.message : "Não foi possível usar uma das fotos.");
      } finally {
        setProcessando((n) => n - 1);
      }
    }
  }

  function mover(indice: number, direcao: -1 | 1) {
    setFotos((atual) => {
      const nova = [...atual];
      const destino = indice + direcao;
      if (destino < 0 || destino >= nova.length) return atual;
      [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
      return nova;
    });
  }

  function remover(indice: number) {
    const f = fotos[indice];
    if (f.tipo === "existente") setRemovidas((r) => [...r, { id: f.id, caminho: f.caminho, caminho_mini: f.caminho_mini }]);
    setFotos((atual) => atual.filter((_, i) => i !== indice));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    const precoCentavos = lerPreco(preco);
    if (precoCentavos === "invalido") { setErro("Preço inválido. Use, por exemplo, 12.990,00"); return; }
    if (nome.trim().length < 2) { setErro("Informe o nome da moto."); return; }
    if (status === "publicado" && fotos.length === 0) { setErro("Adicione pelo menos uma foto para publicar no site."); return; }

    const sb = supabaseNavegador();
    const campos = {
      nome: nome.trim(),
      preco_centavos: precoCentavos,
      preco_obs: precoObs.trim() || null,
      descricao: descricao.trim() || null,
      especificacoes: specs.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 40),
      status,
      destaque,
    };

    setSalvando(true);
    try {
      // 1. Dados da moto
      setProgresso("Salvando dados…");
      let motoId = motoIdRef.current;
      if (!motoId) {
        const base = gerarSlug(campos.nome);
        let resposta = await sb.from("motos").insert({ ...campos, slug: base }).select("id").single();
        if (resposta.error?.code === "23505") {
          resposta = await sb.from("motos").insert({ ...campos, slug: `${base}-${crypto.randomUUID().slice(0, 4)}` }).select("id").single();
        }
        if (resposta.error) throw resposta.error;
        motoId = resposta.data.id as string;
        motoIdRef.current = motoId;
      } else {
        const { error } = await sb.from("motos").update(campos).eq("id", motoId);
        if (error) throw error;
      }

      // 2. Fotos removidas
      if (removidas.length) {
        setProgresso("Removendo fotos…");
        await sb.storage.from("motos").remove(removidas.flatMap((r) => [r.caminho, r.caminho_mini]));
        const { error } = await sb.from("moto_fotos").delete().in("id", removidas.map((r) => r.id));
        if (error) throw error;
        setRemovidas([]);
      }

      // 3. Fotos novas (uma por vez, para funcionar bem no 4G) e ordem final
      const novas = fotos.filter((f) => f.tipo === "nova").length;
      let enviadas = 0;
      for (const [ordem, f] of fotos.entries()) {
        if (f.tipo === "existente") {
          const { error } = await sb.from("moto_fotos").update({ ordem }).eq("id", f.id);
          if (error) throw error;
          continue;
        }
        enviadas += 1;
        setProgresso(`Enviando foto ${enviadas} de ${novas}…`);
        const id = crypto.randomUUID();
        const tipo = f.extensao === "webp" ? "image/webp" : "image/jpeg";
        const caminho = `${motoId}/${id}.${f.extensao}`;
        const caminho_mini = `${motoId}/${id}-mini.${f.extensao}`;
        const opcoes = { contentType: tipo, cacheControl: "31536000", upsert: false };
        const g = await sb.storage.from("motos").upload(caminho, f.grande, opcoes);
        if (g.error) throw new Error(mensagemStorage(g.error.message));
        const m = await sb.storage.from("motos").upload(caminho_mini, f.mini, opcoes);
        if (m.error) throw new Error(mensagemStorage(m.error.message));
        const { data, error } = await sb.from("moto_fotos").insert({
          moto_id: motoId, caminho, caminho_mini, largura: f.largura, altura: f.altura,
          bytes: f.grande.size + f.mini.size, ordem,
        }).select("id").single();
        if (error) throw error;
        const salva: FotoTela = { chave: f.chave, tipo: "existente", id: data.id, caminho, caminho_mini, preview: f.preview };
        setFotos((atual) => atual.map((x) => (x.chave === f.chave ? salva : x)));
      }
      navigate("/admin");
    } catch (falha) {
      const msg = falha instanceof Error ? falha.message : (falha as { message?: string })?.message;
      setErro(`Não foi possível salvar: ${msg ?? "erro desconhecido"}. Seus dados continuam na tela; tente de novo.`);
    } finally {
      setSalvando(false);
      setProgresso("");
    }
  }

  async function excluir() {
    if (!moto) return;
    setSalvando(true);
    setErro("");
    const sb = supabaseNavegador();
    const caminhos = moto.moto_fotos.flatMap((f) => [f.caminho, f.caminho_mini]);
    if (caminhos.length) await sb.storage.from("motos").remove(caminhos);
    const { error } = await sb.from("motos").delete().eq("id", moto.id);
    setSalvando(false);
    if (error) { setErro(`Não foi possível excluir: ${error.message}`); return; }
    navigate("/admin");
  }

  const ocupado = salvando || processando > 0;

  return (
    <form className="formulario" onSubmit={salvar} noValidate>
      <h1>{editando ? `Editar: ${moto?.nome}` : "Cadastrar moto"}</h1>

      <section className="card campo" aria-labelledby="titulo-fotos">
        <span id="titulo-fotos" style={{ fontWeight: 600, color: "var(--prata)" }}>Fotos</span>
        <span className="ajuda">A primeira é a capa no site. Use ◀ ▶ para mudar a ordem. As fotos são otimizadas no próprio aparelho antes de enviar.</span>
        <div className="fotos-grade">
          {fotos.map((f, i) => (
            <div key={f.chave} className="foto-item">
              <img src={f.preview} alt={`Foto ${i + 1}`} />
              {i === 0 ? <span className="capa">CAPA</span> : null}
              <div className="acoes">
                <button type="button" onClick={() => mover(i, -1)} disabled={i === 0 || salvando} aria-label={`Mover foto ${i + 1} para trás`}>◀</button>
                <button type="button" onClick={() => remover(i)} disabled={salvando} aria-label={`Remover foto ${i + 1}`}>✕</button>
                <button type="button" onClick={() => mover(i, 1)} disabled={i === fotos.length - 1 || salvando} aria-label={`Mover foto ${i + 1} para frente`}>▶</button>
              </div>
            </div>
          ))}
          {fotos.length < LIMITE_FOTOS ? (
            <label className="adicionar-fotos" style={{ position: "relative" }}>
              <input type="file" accept="image/*" multiple onChange={adicionarFotos} disabled={salvando} />
              <span style={{ fontSize: 28, lineHeight: 1 }} aria-hidden="true">＋</span>
              {processando > 0 ? `Otimizando ${processando}…` : "Adicionar fotos"}
            </label>
          ) : null}
        </div>
      </section>

      <section className="card formulario">
        <div className="campo">
          <label htmlFor="nome">Nome do modelo</label>
          <input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} required placeholder="Ex.: Voltex-MK" />
        </div>
        <div className="linha-2">
          <div className="campo">
            <label htmlFor="preco">Preço (R$)</label>
            <input id="preco" type="text" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="Ex.: 12.990,00" />
            <span className="ajuda">Deixe em branco para mostrar “Consulte”.</span>
          </div>
          <div className="campo">
            <label htmlFor="precoObs">Observação do preço</label>
            <input id="precoObs" type="text" value={precoObs} onChange={(e) => setPrecoObs(e.target.value)} maxLength={80} placeholder="Ex.: à vista no PIX" />
          </div>
        </div>
        <div className="campo">
          <label htmlFor="descricao">Descrição</label>
          <textarea id="descricao" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={4000} />
        </div>
        <div className="campo">
          <label htmlFor="specs">Especificações</label>
          <textarea id="specs" value={specs} onChange={(e) => setSpecs(e.target.value)} placeholder={"Uma por linha. Ex.:\nMotor de 800W\nBateria de lítio 48V 12Ah"} />
        </div>
      </section>

      <section className="card formulario">
        <fieldset className="campo" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend>Situação</legend>
          <div className="opcoes-status">
            {([["publicado", "Mostrar no site"], ["rascunho", "Rascunho (oculta)"], ["vendido", "Vendida"]] as const).map(([valor, rotulo]) => (
              <label key={valor}>
                <input type="radio" name="status" value={valor} checked={status === valor} onChange={() => setStatus(valor)} />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, color: "var(--prata)", fontWeight: 500 }}>
          <input type="checkbox" checked={destaque} onChange={(e) => setDestaque(e.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--azul-volt)" }} />
          Destaque (aparece primeiro no catálogo)
        </label>
      </section>

      {erro ? <p className="aviso aviso-erro" role="alert">{erro}</p> : null}
      {progresso ? <p className="aviso aviso-info" role="status">{progresso}</p> : null}

      <div className="barra-salvar">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="botao" type="submit" disabled={ocupado}>{salvando ? "Salvando…" : "Salvar"}</button>
          <button className="botao botao-secundario" type="button" onClick={() => navigate("/admin")} disabled={salvando}>Cancelar</button>
        </div>
        {editando ? (
          confirmarExclusao ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 14, color: "var(--vermelho)" }}>Excluir moto e fotos?</span>
              <button className="botao botao-perigo botao-pequeno" type="button" onClick={excluir} disabled={salvando}>Sim, excluir</button>
              <button className="botao botao-secundario botao-pequeno" type="button" onClick={() => setConfirmarExclusao(false)}>Não</button>
            </div>
          ) : (
            <button className="botao botao-perigo botao-pequeno" type="button" onClick={() => setConfirmarExclusao(true)} disabled={salvando}>Excluir</button>
          )
        ) : null}
      </div>
    </form>
  );
}

function mensagemStorage(msg: string): string {
  if (/row-level security|policy/i.test(msg)) return "espaço gratuito de fotos quase cheio ou sem permissão. Apague fotos de motos vendidas.";
  if (/size|too large|exceed/i.test(msg)) return "foto grande demais.";
  return msg;
}
