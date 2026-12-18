import { Hourglass } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Publica from './Publica'

const TEXTOS: Record<string, { titulo: string; texto: string }> = {
  agenda: { titulo: 'Agenda', texto: 'Aqui vão aparecer os cultos, ensaios, reuniões e eventos da igreja.' },
  avisos: { titulo: 'Avisos', texto: 'Aqui vão aparecer os comunicados da igreja, com aviso no celular.' },
  'escola-biblica': { titulo: 'Escola bíblica', texto: 'Aqui vão aparecer as turmas, os professores e as aulas da Escola bíblica.' },
  contribuir: { titulo: 'Contribuir', texto: 'Aqui vão aparecer o QR Code e a chave Pix da igreja para dízimos e ofertas.' },
  instagram: { titulo: 'Instagram', texto: 'O link do Instagram da igreja vai entrar aqui.' },
  facebook: { titulo: 'Facebook', texto: 'O link do Facebook da igreja vai entrar aqui.' },
  youtube: { titulo: 'YouTube', texto: 'O link do canal da igreja no YouTube vai entrar aqui.' },
}

export default function EmBreve() {
  const { id = '' } = useParams()
  if (id === 'oracao') return <Navigate to="/oracao" replace />
  const t = TEXTOS[id] ?? { titulo: 'Em breve', texto: 'Esta parte do app está sendo preparada.' }
  return (
    <Publica titulo={t.titulo}>
      <section className="painel-bloco centro em-breve">
        <span className="sucesso-selo" aria-hidden="true">
          <Hourglass size={36} />
        </span>
        <h2>Em breve</h2>
        <p>{t.texto}</p>
        <Link to="/" className="botao principal grande">
          Voltar ao início
        </Link>
      </section>
    </Publica>
  )
}
