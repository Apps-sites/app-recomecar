import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Carregando, Voltar } from '../../components/Blocos'
import { useAuth } from '../../lib/auth'
import { supabase, type LiderMinisterio, type MembroMinisterio, type Ministerio } from '../../lib/supabase'
import { linkWhatsapp, mensagemQueroServir, primeiroNome } from '../../lib/whatsapp'

export default function MeusMinisterios() {
  const { pessoa } = useAuth()
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [meus, setMeus] = useState<MembroMinisterio[]>([])
  const [lideres, setLideres] = useState<LiderMinisterio[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!pessoa) return
    let ativo = true
    Promise.all([
      supabase.from('ministerios').select('*').order('ordem'),
      supabase.from('ministerio_membros').select('*').eq('pessoa_id', pessoa.id),
      supabase.rpc('lideres_ministerios'),
    ]).then(([m, mm, l]) => {
      if (!ativo) return
      setMinisterios((m.data as Ministerio[]) ?? [])
      setMeus((mm.data as MembroMinisterio[]) ?? [])
      setLideres((l.data as LiderMinisterio[]) ?? [])
      setCarregando(false)
    })
    return () => {
      ativo = false
    }
  }, [pessoa])

  const lideresDe = (id: string) => lideres.filter((l) => l.ministerio_id === id)
  const onde = ministerios.filter((m) => meus.some((x) => x.ministerio_id === m.id))
  const outros = ministerios.filter((m) => !meus.some((x) => x.ministerio_id === m.id))

  return (
    <div className="tela">
      <Voltar para="/membro" texto="Início" />
      <h1>Meus ministérios</h1>
      {carregando && <Carregando />}

      {!carregando && (
        <>
          <h2 className="titulo-secao">Onde eu sirvo</h2>
          {onde.length === 0 && <p className="vazio pequeno-vazio">Você ainda não está em nenhum ministério. Veja abaixo onde pode servir. 💚</p>}
          <ul className="cartoes">
            {onde.map((m) => {
              const eu = meus.find((x) => x.ministerio_id === m.id)!
              const outrosLideres = lideresDe(m.id).filter((l) => l.pessoa_id !== pessoa?.id)
              return (
                <li key={m.id} className="cartao-ministerio">
                  <div className="ministerio-cabeca">
                    <span className="ministerio-icone" aria-hidden="true">
                      {m.icone}
                    </span>
                    <div>
                      <strong>{m.nome}</strong>
                      <span>
                        {eu.lider ? '⭐ Você é líder' : 'Sua função'}
                        {eu.funcao ? `: ${eu.funcao}` : ''}
                      </span>
                    </div>
                  </div>
                  {eu.lider && (
                    <Link to={`/equipe/ministerios/${m.id}`} className="botao secundario grande">
                      Ver minha equipe
                    </Link>
                  )}
                  {outrosLideres.map((l) => (
                    <div key={l.pessoa_id} className="lider-linha">
                      <span>
                        Líder: <strong>{l.nome}</strong>
                      </span>
                      {l.whatsapp && (
                        <a className="botao whatsapp" href={linkWhatsapp(l.whatsapp, `Olá, ${primeiroNome(l.nome)}! `)} target="_blank" rel="noreferrer">
                          Falar no WhatsApp
                        </a>
                      )}
                    </div>
                  ))}
                </li>
              )
            })}
          </ul>

          <h2 className="titulo-secao">Ministérios da igreja</h2>
          <p className="suave">Tem vontade de servir? Toque em "Quero servir" e fale direto com o líder.</p>
          <ul className="cartoes">
            {outros.map((m) => {
              const ls = lideresDe(m.id)
              const contato = ls.find((l) => l.whatsapp)
              return (
                <li key={m.id} className="cartao-ministerio">
                  <div className="ministerio-cabeca">
                    <span className="ministerio-icone" aria-hidden="true">
                      {m.icone}
                    </span>
                    <div>
                      <strong>{m.nome}</strong>
                      {m.descricao && <span>{m.descricao}</span>}
                    </div>
                  </div>
                  <p className="suave">{ls.length ? `Líder: ${ls.map((l) => l.nome).join(' e ')}` : 'Líder ainda não definido'}</p>
                  {contato?.whatsapp && (
                    <a
                      className="botao whatsapp grande"
                      href={linkWhatsapp(contato.whatsapp, mensagemQueroServir(contato.nome, m.nome, pessoa?.nome ?? ''))}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Quero servir
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
