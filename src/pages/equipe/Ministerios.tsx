import { CalendarClock, LayoutGrid, Megaphone, Plus, Star, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarComunicados, carregarEscalas, carregarIntegrantesVisiveis, carregarLidos, carregarMinisterios, dataAmigavel, hojeISO, horaCurta } from '../../lib/equipe'
import type { Comunicado, Escala, IntegranteVisivel, Ministerio } from '../../lib/supabase'

export default function Ministerios() {
  const { servoDe, liderDe, perfil } = useAuth()
  const acessos = useAcessos()
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)
  const [integrantes, setIntegrantes] = useState<IntegranteVisivel[]>([])
  const [escalas, setEscalas] = useState<Escala[]>([])
  const [naoLidos, setNaoLidos] = useState<Comunicado[]>([])
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])

  useEffect(() => {
    let vivo = true
    Promise.all([carregarMinisterios(), carregarIntegrantesVisiveis(), carregarEscalas(ctx, hojeISO(), hojeISO(90)), carregarComunicados(ctx, 60), carregarLidos(perfil?.id)]).then(
      ([m, i, e, c, lidos]) => {
        if (!vivo) return
        setMinisterios(acessos.secretaria ? m : m.filter((x) => servoDe.includes(x.id)))
        setIntegrantes(i)
        setEscalas(e)
        setNaoLidos(c.filter((x) => x.ministerio_id && !lidos.has(x.id)))
      },
    )
    return () => {
      vivo = false
    }
  }, [acessos.secretaria, servoDe, ctx, perfil?.id])

  const titulo = acessos.secretaria ? 'Ministérios' : acessos.nivel === 'lider' ? 'Minha equipe' : 'Meus ministérios'

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo={titulo}
        voltar={acessos.secretaria ? '/equipe/admin' : '/equipe'}
        subtitulo={
          acessos.secretaria
            ? 'Toque em um ministério para ver a equipe, escalas, comunicados e agenda.'
            : 'Ministérios em que você serve. A estrela marca os que você lidera.'
        }
        acao={
          acessos.secretaria && (
            <Link to="/equipe/ministerios/novo" className="eq-btn eq-btn-principal">
              <Plus size={18} aria-hidden="true" /> Novo
            </Link>
          )
        }
      />
      {!ministerios ? (
        <Carregando />
      ) : ministerios.length === 0 ? (
        <Vazio icone={LayoutGrid}>Você ainda não foi incluído(a) em nenhum ministério.</Vazio>
      ) : (
        <div className="eq-grade-ministerios">
          {ministerios.map((m) => {
            const equipe = integrantes.filter((i) => i.ministerio_id === m.id)
            const lideres = equipe.filter((i) => i.lider).map((i) => i.nome.split(' ').slice(0, 2).join(' '))
            const proxima = escalas.find((e) => e.ministerio_id === m.id)
            const avisos = naoLidos.filter((c) => c.ministerio_id === m.id).length
            return (
              <Link key={m.id} to={`/equipe/ministerios/${m.id}`} className="eq-cartao eq-ministerio">
                <div className="eq-ministerio-topo">
                  <IconeMinisterio ministerio={m} />
                  <span className="eq-ministerio-nome">
                    <strong>{m.nome}</strong>
                    {liderDe.includes(m.id) && (
                      <span className="eq-tag-lider">
                        <Star size={12} aria-hidden="true" /> Você lidera
                      </span>
                    )}
                  </span>
                </div>
                <span className="eq-ministerio-info">
                  <Star size={14} aria-hidden="true" />
                  {lideres.length ? lideres.join(' e ') : <span className="eq-texto-alerta">Sem líder definido</span>}
                </span>
                <span className="eq-ministerio-dados">
                  <span>
                    <UsersRound size={14} aria-hidden="true" /> {equipe.length} {equipe.length === 1 ? 'integrante' : 'integrantes'}
                  </span>
                  <span>
                    <CalendarClock size={14} aria-hidden="true" /> {proxima ? `${dataAmigavel(proxima.data)}, ${horaCurta(proxima.hora)}` : 'Sem escala marcada'}
                  </span>
                </span>
                {avisos > 0 && (
                  <span className="eq-ministerio-avisos">
                    <Megaphone size={14} aria-hidden="true" /> {avisos} {avisos === 1 ? 'comunicado não lido' : 'comunicados não lidos'}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
