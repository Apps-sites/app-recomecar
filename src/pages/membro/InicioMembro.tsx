import { useEffect, useState } from 'react'
import { Bloco, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { diasParaAniversario, idade } from '../../lib/datas'
import { supabase, type Familia, type MembroMinisterio, type Ministerio, type Pessoa } from '../../lib/supabase'
import { primeiroNome } from '../../lib/whatsapp'

export default function InicioMembro() {
  const { pessoa, perfil } = useAuth()
  const acessos = useAcessos()
  const [familia, setFamilia] = useState<{ nome: string; quantos: number } | null>(null)
  const [meus, setMeus] = useState<string[]>([])

  useEffect(() => {
    if (!pessoa) return
    let ativo = true
    ;(async () => {
      const [mm, ms] = await Promise.all([
        supabase.from('ministerio_membros').select('*').eq('pessoa_id', pessoa.id),
        supabase.from('ministerios').select('*').order('ordem'),
      ])
      const ids = ((mm.data as MembroMinisterio[]) ?? []).map((m) => m.ministerio_id)
      const nomes = ((ms.data as Ministerio[]) ?? []).filter((m) => ids.includes(m.id)).map((m) => m.nome)
      let fam = null
      if (pessoa.familia_id) {
        const [f, p] = await Promise.all([
          supabase.from('familias').select('*').eq('id', pessoa.familia_id).maybeSingle(),
          supabase.from('pessoas').select('id').eq('familia_id', pessoa.familia_id),
        ])
        if (f.data) fam = { nome: (f.data as Familia).nome, quantos: ((p.data as Pessoa[]) ?? []).length }
      }
      if (!ativo) return
      setMeus(nomes)
      setFamilia(fam)
    })()
    return () => {
      ativo = false
    }
  }, [pessoa])

  const nome = primeiroNome(pessoa?.nome || perfil?.nome || '')
  const aniversarioHoje = pessoa?.nascimento && diasParaAniversario(pessoa.nascimento) === 0

  return (
    <div className="tela">
      <Voltar para="/" texto="Página inicial" />
      <section className="saudacao">
        <h1>Olá{nome ? `, ${nome}` : ''}! 👋</h1>
        <p>Que bom ter você aqui. O que você quer ver?</p>
      </section>

      {aniversarioHoje && pessoa?.nascimento && (
        <p className="parabens">
          🎉 <strong>Feliz aniversário!</strong> Hoje você completa {idade(pessoa.nascimento)} anos. A igreja celebra com você!
        </p>
      )}

      <div className="blocos">
        <Bloco para="/membro/dados" icone="📝" titulo="Meus dados" texto="Telefone, aniversário e bairro" />
        <Bloco
          para="/membro/familia"
          icone="🏡"
          titulo="Minha família"
          texto={familia ? `${familia.nome} · ${familia.quantos} ${familia.quantos === 1 ? 'pessoa' : 'pessoas'}` : 'Quem é da sua família na igreja'}
        />
        <Bloco
          para="/membro/ministerios"
          icone="🙌"
          titulo="Meus ministérios"
          texto={meus.length ? meus.join(', ') : 'Conheça os ministérios e onde servir'}
        />
        {acessos.equipe && <Bloco para="/equipe" icone="👥" titulo="Área da equipe" texto="Visitantes, pessoas e ministérios" destaque />}
      </div>
    </div>
  )
}
