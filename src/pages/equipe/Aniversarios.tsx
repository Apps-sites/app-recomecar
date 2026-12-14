import { useEffect, useState } from 'react'
import { Carregando, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { diasParaAniversario, idade, quandoAniversario } from '../../lib/datas'
import { supabase, type MembroMinisterio, type Pessoa } from '../../lib/supabase'
import { linkWhatsapp, mensagemParabens } from '../../lib/whatsapp'

/** A secretaria vê toda a igreja; o líder vê quem serve nos ministérios dele */
export async function pessoasQueVejo(secretaria: boolean, liderDe: string[]): Promise<Pessoa[]> {
  if (secretaria) {
    const { data } = await supabase.from('pessoas').select('*').order('nome')
    return (data as Pessoa[]) ?? []
  }
  if (!liderDe.length) return []
  const { data: mm } = await supabase.from('ministerio_membros').select('*').in('ministerio_id', liderDe)
  const ids = [...new Set(((mm as MembroMinisterio[]) ?? []).map((m) => m.pessoa_id))]
  if (!ids.length) return []
  const { data } = await supabase.from('pessoas').select('*').in('id', ids).order('nome')
  return (data as Pessoa[]) ?? []
}

export default function Aniversarios() {
  const { liderDe, pessoa: eu } = useAuth()
  const acessos = useAcessos()
  const [pessoas, setPessoas] = useState<Pessoa[] | null>(null)

  useEffect(() => {
    let ativo = true
    pessoasQueVejo(acessos.secretaria, liderDe).then((p) => {
      if (ativo) setPessoas(p)
    })
    return () => {
      ativo = false
    }
  }, [acessos.secretaria, liderDe])

  const comData = (pessoas ?? [])
    .filter((p) => p.nascimento)
    .map((p) => ({ p, dias: diasParaAniversario(p.nascimento!) }))
    .sort((a, b) => a.dias - b.dias)
  const semana = comData.filter((x) => x.dias <= 7)
  const proximos = comData.filter((x) => x.dias > 7 && x.dias <= 31)

  function lista(itens: typeof comData) {
    return (
      <ul className="cartoes">
        {itens.map(({ p, dias }) => (
          <li key={p.id} className={dias === 0 ? 'cartao-pessoa hoje' : 'cartao-pessoa'}>
            <span className="avatar" aria-hidden="true">
              {dias === 0 ? '🎉' : '🎂'}
            </span>
            <div>
              <strong>{p.nome}</strong>
              <span>
                {dias === 0 ? 'Hoje!' : quandoAniversario(p.nascimento!)} · {dias === 0 ? 'completa' : 'vai fazer'} {idade(p.nascimento!) + (dias === 0 ? 0 : 1)} anos
              </span>
            </div>
            {p.whatsapp && p.id !== eu?.id && (
              <a className="botao whatsapp" href={linkWhatsapp(p.whatsapp, mensagemParabens(p.nome, eu?.nome ?? ''))} target="_blank" rel="noreferrer">
                Dar parabéns
              </a>
            )}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="tela">
      <Voltar para="/equipe" texto="Área da equipe" />
      <h1>Aniversários</h1>
      <p className="suave">{acessos.secretaria ? 'Toda a igreja.' : 'Pessoas dos ministérios que você lidera.'}</p>
      {!pessoas && <Carregando />}
      {pessoas && (
        <>
          <h2 className="titulo-secao">Próximos 7 dias</h2>
          {semana.length ? lista(semana) : <p className="vazio pequeno-vazio">Nenhum aniversário nesta semana.</p>}
          <h2 className="titulo-secao">Mais adiante (até 1 mês)</h2>
          {proximos.length ? lista(proximos) : <p className="vazio pequeno-vazio">Nenhum aniversário no próximo mês.</p>}
        </>
      )}
    </div>
  )
}
