import { LayoutGrid, Plus, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarIntegrantesVisiveis, carregarMinisterios } from '../../lib/equipe'
import type { IntegranteVisivel, Ministerio } from '../../lib/supabase'

export default function Ministerios() {
  const { servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)
  const [integrantes, setIntegrantes] = useState<IntegranteVisivel[]>([])

  useEffect(() => {
    let vivo = true
    Promise.all([carregarMinisterios(), carregarIntegrantesVisiveis()]).then(([m, i]) => {
      if (!vivo) return
      setMinisterios(acessos.secretaria ? m : m.filter((x) => servoDe.includes(x.id)))
      setIntegrantes(i)
    })
    return () => {
      vivo = false
    }
  }, [acessos.secretaria, servoDe])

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
            const lideres = equipe.filter((i) => i.lider).map((i) => i.nome.split(' ')[0])
            return (
              <Link key={m.id} to={`/equipe/ministerios/${m.id}`} className="eq-cartao eq-ministerio">
                <div className="eq-ministerio-topo">
                  <IconeMinisterio ministerio={m} tamanho="g" />
                  {liderDe.includes(m.id) && (
                    <span className="eq-tag-lider">
                      <Star size={12} aria-hidden="true" /> Você lidera
                    </span>
                  )}
                </div>
                <strong>{m.nome}</strong>
                <span className="eq-ministerio-info">
                  {lideres.length ? `Líder: ${lideres.join(' e ')}` : <span className="eq-texto-alerta">Sem líder</span>}
                </span>
                <span className="eq-pilhas">
                  <span className="eq-avatares">
                    {equipe.slice(0, 4).map((i) => (
                      <span key={i.pessoa_id} className="eq-avatar eq-avatar-p" aria-hidden="true">
                        {i.foto ? <img src={i.foto} alt="" /> : i.nome.trim()[0]}
                      </span>
                    ))}
                  </span>
                  <small>
                    {equipe.length} {equipe.length === 1 ? 'pessoa' : 'pessoas'}
                  </small>
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
