import { useEffect, useState } from 'react'
import { Carregando, Voltar } from '../../components/Blocos'
import { useAuth } from '../../lib/auth'
import { diaEMes, idade } from '../../lib/datas'
import { NOMES_PARENTESCO, supabase, type Familia, type Pessoa } from '../../lib/supabase'

export default function MinhaFamilia() {
  const { pessoa } = useAuth()
  const [familia, setFamilia] = useState<Familia | null>(null)
  const [pessoas, setPessoas] = useState<Pessoa[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!pessoa?.familia_id) {
      setCarregando(false)
      return
    }
    let ativo = true
    Promise.all([
      supabase.from('familias').select('*').eq('id', pessoa.familia_id).maybeSingle(),
      supabase.from('pessoas').select('*').eq('familia_id', pessoa.familia_id).order('nome'),
    ]).then(([f, p]) => {
      if (!ativo) return
      setFamilia((f.data as Familia | null) ?? null)
      const ordem = { responsavel: 0, conjuge: 1, filho: 2, outro: 3 }
      setPessoas(((p.data as Pessoa[]) ?? []).sort((a, b) => ordem[a.parentesco ?? 'outro'] - ordem[b.parentesco ?? 'outro']))
      setCarregando(false)
    })
    return () => {
      ativo = false
    }
  }, [pessoa])

  return (
    <div className="tela">
      <Voltar para="/membro" texto="Início" />
      <h1>{familia?.nome ?? 'Minha família'}</h1>
      {carregando && <Carregando />}
      {!carregando && !familia && (
        <p className="vazio">
          Sua família ainda não foi cadastrada.
          <br />
          Fale com a secretaria para incluir quem mora com você.
        </p>
      )}
      {familia && (
        <>
          <ul className="cartoes">
            {pessoas.map((p) => (
              <li key={p.id} className="cartao-pessoa">
                <span className="avatar" aria-hidden="true">
                  {p.nome.trim()[0]}
                </span>
                <div>
                  <strong>
                    {p.nome}
                    {p.id === pessoa?.id && <span className="suave"> (você)</span>}
                  </strong>
                  <span>{p.parentesco ? NOMES_PARENTESCO[p.parentesco] : 'Família'}</span>
                  {p.nascimento && (
                    <span className="suave">
                      🎂 {diaEMes(p.nascimento)} · {idade(p.nascimento)} anos
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="suave centro">Falta alguém ou tem algo errado? Fale com a secretaria.</p>
        </>
      )}
    </div>
  )
}
