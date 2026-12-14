import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Carregando } from '../../components/Blocos'
import { supabase, type Ministerio } from '../../lib/supabase'
import Publica from './Publica'

export default function MinisteriosIgreja() {
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)

  useEffect(() => {
    let ativo = true
    supabase
      .from('ministerios')
      .select('*')
      .order('ordem')
      .then(({ data }) => {
        if (ativo) setMinisterios((data as Ministerio[]) ?? [])
      })
    return () => {
      ativo = false
    }
  }, [])

  return (
    <Publica titulo="Ministérios">
      <p className="suave">Cada ministério é uma forma de servir a Deus e às pessoas. Conheça:</p>
      {!ministerios && <Carregando />}
      <ul className="cartoes">
        {ministerios?.map((m) => (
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
          </li>
        ))}
      </ul>
      <section className="painel-bloco destaque-suave" style={{ marginTop: '1rem' }}>
        <h2>Quer servir?</h2>
        <p>Entre na área do membro para falar direto com o líder do ministério.</p>
        <Link to="/membro/ministerios" className="botao principal grande">
          Quero servir
        </Link>
      </section>
    </Publica>
  )
}
