import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Bloco, Carregando, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { supabase, type LiderMinisterio, type MembroMinisterio, type Ministerio } from '../../lib/supabase'

export default function Ministerios() {
  const { liderDe } = useAuth()
  const acessos = useAcessos()
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [lideres, setLideres] = useState<LiderMinisterio[]>([])

  useEffect(() => {
    let ativo = true
    Promise.all([
      supabase.from('ministerios').select('*').order('ordem'),
      acessos.secretaria
        ? supabase.from('ministerio_membros').select('*')
        : supabase.from('ministerio_membros').select('*').in('ministerio_id', liderDe),
      supabase.rpc('lideres_ministerios'),
    ]).then(([m, mm, l]) => {
      if (!ativo) return
      const todos = (m.data as Ministerio[]) ?? []
      setMinisterios(acessos.secretaria ? todos : todos.filter((x) => liderDe.includes(x.id)))
      setVinculos((mm.data as MembroMinisterio[]) ?? [])
      setLideres((l.data as LiderMinisterio[]) ?? [])
    })
    return () => {
      ativo = false
    }
  }, [acessos.secretaria, liderDe])

  // Líder de um ministério só: vai direto para a equipe dele
  if (ministerios && !acessos.secretaria && ministerios.length === 1) return <Navigate to={`/equipe/ministerios/${ministerios[0].id}`} replace />

  return (
    <div className="tela">
      <Voltar para="/equipe" texto="Área da equipe" />
      <h1>{acessos.secretaria ? 'Ministérios' : 'Minha equipe'}</h1>
      <p className="suave">{acessos.secretaria ? 'Toque em um ministério para ver e organizar a equipe.' : 'Ministérios que você lidera.'}</p>
      {!ministerios && <Carregando />}
      <div className="blocos">
        {ministerios?.map((m) => {
          const quantos = vinculos.filter((v) => v.ministerio_id === m.id).length
          const ls = lideres.filter((l) => l.ministerio_id === m.id).map((l) => l.nome)
          return (
            <Bloco
              key={m.id}
              para={`/equipe/ministerios/${m.id}`}
              icone={m.icone ?? '•'}
              titulo={m.nome}
              texto={`${ls.length ? `Líder: ${ls.join(' e ')}` : '⚠️ Sem líder'} · ${quantos} ${quantos === 1 ? 'pessoa' : 'pessoas'}`}
            />
          )
        })}
      </div>
    </div>
  )
}
