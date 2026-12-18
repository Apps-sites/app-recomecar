// Agenda da equipe: eventos (gerais e dos ministérios) e escalas, em ordem de data
import { CalendarDays, Pencil, Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CartaoEscala, CartaoEvento } from "../../components/equipe/cartoes";
import { Cabecalho, Carregando, Vazio } from "../../components/equipe/ui";
import { useAcessos, useAuth } from "../../lib/auth";
import {
  carregarEscalas,
  carregarEventos,
  carregarIntegrantes,
  carregarMinisterios,
  dataAmigavel,
  giroMinisterio,
  hojeISO,
} from "../../lib/equipe";
import {
  supabase,
  traduzErro,
  type Escala,
  type Evento,
  type Integrante,
  type Ministerio,
} from "../../lib/supabase";

type Filtro = "tudo" | "eventos" | "escalas";
type Item =
  | { tipo: "evento"; data: string; hora: string; evento: Evento }
  | { tipo: "escala"; data: string; hora: string; escala: Escala };

export default function Agenda() {
  const { pessoa, servoDe, liderDe } = useAuth();
  const acessos = useAcessos();
  const [params, setParams] = useSearchParams();
  const ctx = useMemo(
    () => ({ acessos, servoDe, liderDe }),
    [acessos, servoDe, liderDe],
  );
  const [ministerios, setMinisterios] = useState<Ministerio[]>([]);
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const [escalas, setEscalas] = useState<Escala[]>([]);
  const [integrantes, setIntegrantes] = useState<Integrante[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const escrevendo = acessos.gerir && params.get("novo") === "1";
  const idEditando = params.get("editar");
  const editando = idEditando
    ? eventos?.find((e) => e.id === idEditando)
    : undefined;

  const carregar = useCallback(async () => {
    const [m, ev, es] = await Promise.all([
      carregarMinisterios(),
      carregarEventos(ctx, hojeISO(), hojeISO(90)),
      carregarEscalas(ctx, hojeISO(), hojeISO(90)),
    ]);
    // Escalas na agenda: as minhas e as que eu organizo
    const ints = await carregarIntegrantes(es.map((e) => e.id));
    setMinisterios(m);
    setEventos(ev);
    setIntegrantes(ints);
    setEscalas(
      es.filter(
        (e) =>
          giroMinisterio(e.ministerio_id, ctx) ||
          ints.some((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id),
      ),
    );
  }, [ctx, pessoa?.id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const grupos = useMemo(() => {
    const itens: Item[] = [];
    if (filtro !== "escalas")
      for (const e of eventos ?? [])
        itens.push({
          tipo: "evento",
          data: e.data,
          hora: e.hora ?? "",
          evento: e,
        });
    if (filtro !== "eventos")
      for (const e of escalas)
        itens.push({ tipo: "escala", data: e.data, hora: e.hora, escala: e });
    itens.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    const g: { data: string; itens: Item[] }[] = [];
    for (const i of itens) {
      const ult = g[g.length - 1];
      if (ult?.data === i.data) ult.itens.push(i);
      else g.push({ data: i.data, itens: [i] });
    }
    return g;
  }, [eventos, escalas, filtro]);

  function podeApagar(e: Evento) {
    return (
      acessos.secretaria ||
      (!!e.ministerio_id && liderDe.includes(e.ministerio_id))
    );
  }

  async function apagar(e: Evento) {
    if (!confirm(`Tirar "${e.titulo}" da agenda?`)) return;
    await supabase.from("eventos").delete().eq("id", e.id);
    carregar();
  }

  function abrirForm(abrir: boolean) {
    const p = new URLSearchParams(params);
    p.delete("editar");
    if (abrir) p.set("novo", "1");
    else {
      p.delete("novo");
      p.delete("ministerio");
    }
    setParams(p, { replace: true });
  }

  function editar(e: Evento | null) {
    const p = new URLSearchParams(params);
    p.delete("novo");
    if (e) p.set("editar", e.id);
    else p.delete("editar");
    setParams(p, { replace: true });
    if (e) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Agenda"
        subtitulo="Próximos 90 dias: eventos da equipe e escalas."
        acao={
          acessos.gerir &&
          !escrevendo &&
          !editando && (
            <button
              className="eq-btn eq-btn-principal"
              onClick={() => abrirForm(true)}
            >
              <Plus size={18} aria-hidden="true" /> Evento
            </button>
          )
        }
      />
      {escrevendo && (
        <FormEvento
          ministerios={ministerios}
          inicial={params.get("ministerio") ?? ""}
          onFechar={() => abrirForm(false)}
          onSalvo={() => {
            abrirForm(false);
            carregar();
          }}
        />
      )}
      {editando && podeApagar(editando) && (
        <FormEvento
          key={editando.id}
          ministerios={ministerios}
          inicial={editando.ministerio_id ?? ""}
          evento={editando}
          onFechar={() => editar(null)}
          onSalvo={() => {
            editar(null);
            carregar();
          }}
        />
      )}
      <div className="eq-segmentos" role="group" aria-label="Mostrar">
        {(["tudo", "eventos", "escalas"] as Filtro[]).map((f) => (
          <button
            key={f}
            className={filtro === f ? "ativo" : ""}
            onClick={() => setFiltro(f)}
            aria-pressed={filtro === f}
          >
            {f === "tudo" ? "Tudo" : f === "eventos" ? "Eventos" : "Escalas"}
          </button>
        ))}
      </div>
      {!eventos ? (
        <Carregando />
      ) : grupos.length === 0 ? (
        <Vazio icone={CalendarDays}>Nada na agenda nos próximos dias.</Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.data} className="eq-grupo-data">
            <h2>{dataAmigavel(g.data)}</h2>
            <div className="eq-lista">
              {g.itens.map((i) =>
                i.tipo === "evento" ? (
                  <CartaoEvento
                    key={i.evento.id}
                    evento={i.evento}
                    ministerio={ministerios.find(
                      (m) => m.id === i.evento.ministerio_id,
                    )}
                    acoes={
                      podeApagar(i.evento) && (
                        <span className="eq-acoes-evento">
                          <button
                            className="eq-btn-icone"
                            onClick={() => editar(i.evento)}
                            aria-label={`Editar ${i.evento.titulo}`}
                            title="Editar evento"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button
                            className="eq-btn-icone perigo"
                            onClick={() => apagar(i.evento)}
                            aria-label={`Tirar ${i.evento.titulo} da agenda`}
                            title="Tirar da agenda"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </span>
                      )
                    }
                  />
                ) : (
                  <CartaoEscala
                    key={i.escala.id}
                    escala={i.escala}
                    ministerio={ministerios.find(
                      (m) => m.id === i.escala.ministerio_id,
                    )}
                    integrantes={integrantes.filter(
                      (x) => x.escala_id === i.escala.id,
                    )}
                    eu={integrantes.find(
                      (x) =>
                        x.escala_id === i.escala.id &&
                        x.pessoa_id === pessoa?.id,
                    )}
                  />
                ),
              )}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function FormEvento(props: {
  ministerios: Ministerio[];
  inicial: string;
  evento?: Evento;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const { liderDe } = useAuth();
  const acessos = useAcessos();
  const meus = props.ministerios.filter(
    (m) => acessos.secretaria || liderDe.includes(m.id),
  );
  const ev = props.evento;
  const [titulo, setTitulo] = useState(ev?.titulo ?? "");
  const [data, setData] = useState(ev?.data ?? hojeISO(7));
  const [hora, setHora] = useState(ev ? (ev.hora ?? "").slice(0, 5) : "19:30");
  const [local, setLocal] = useState(ev ? (ev.local ?? "") : "Templo");
  const [descricao, setDescricao] = useState(ev?.descricao ?? "");
  const [ministerioId, setMinisterioId] = useState(
    props.inicial || (acessos.secretaria ? "" : (meus[0]?.id ?? "")),
  );
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (titulo.trim().length < 2) return setErro("Digite o nome do evento.");
    if (!acessos.secretaria && !ministerioId)
      return setErro("Escolha o ministério.");
    setSalvando(true);
    const dados = {
      titulo: titulo.trim(),
      data,
      hora: hora || null,
      local: local.trim() || null,
      descricao: descricao.trim() || null,
      ministerio_id: ministerioId || null,
    };
    const { error } = ev
      ? await supabase.from("eventos").update(dados).eq("id", ev.id)
      : await supabase.from("eventos").insert(dados);
    setSalvando(false);
    if (error) return setErro(traduzErro(error.message));
    props.onSalvo();
  }

  return (
    <form className="eq-cartao eq-form eq-aparecer" onSubmit={salvar}>
      <div className="eq-form-topo">
        <h2>{ev ? "Editar evento" : "Novo evento"}</h2>
        <button
          type="button"
          className="eq-btn-icone"
          onClick={props.onFechar}
          aria-label="Fechar"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {erro && <p className="eq-erro">{erro}</p>}
      <label className="eq-campo">
        <span>Evento</span>
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={100}
          required
          placeholder="Ex.: Reunião de servos"
        />
      </label>
      <div className="eq-campos-lado">
        <label className="eq-campo">
          <span>Data</span>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            required
          />
        </label>
        <label className="eq-campo">
          <span>Horário</span>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
          />
        </label>
      </div>
      <label className="eq-campo">
        <span>Local</span>
        <input
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          maxLength={80}
        />
      </label>
      <label className="eq-campo">
        <span>Para quem</span>
        <select
          value={ministerioId}
          onChange={(e) => setMinisterioId(e.target.value)}
        >
          {acessos.secretaria && <option value="">Toda a equipe</option>}
          {meus.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
        <small className="eq-suave">
          O evento aparece na “Escala do mês” para os ministérios escalarem quem
          vai servir.
        </small>
      </label>
      <label className="eq-campo">
        <span>Detalhes</span>
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={500}
          rows={2}
        />
      </label>
      <button
        className="eq-btn eq-btn-principal eq-btn-largo"
        disabled={salvando}
      >
        {salvando
          ? "Salvando…"
          : ev
            ? "Salvar alterações"
            : "Adicionar à agenda"}
      </button>
    </form>
  );
}
