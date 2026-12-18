import { Church, Clock, HandHeart, HeartHandshake, MapPin, MessageCircle, Search, Sparkles, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import logo from '../../assets/logo.png'
import { IGREJA } from '../../config'
import { linkComoChegar } from '../../lib/cultos'
import { linkWhatsapp } from '../../lib/whatsapp'
import Publica from './Publica'

const PILARES = [
  { Icone: Search, titulo: 'Conhece', texto: 'Cada pessoa tem nome e história.' },
  { Icone: HeartHandshake, titulo: 'Acolhe', texto: 'Aqui você é recebido como família.' },
  { Icone: Sparkles, titulo: 'Cuida', texto: 'Caminhamos juntos, em oração.' },
]

export default function Igreja() {
  return (
    <Publica titulo="Nossa igreja" subtitulo="Seja muito bem-vindo(a)!" icone={<Church size={30} strokeWidth={1.8} />}>
      <section className="painel-bloco centro bloco-logo">
        <img src={logo} alt={IGREJA.nome} className="igreja-logo" />
        <p className="igreja-slogan">{IGREJA.slogan}</p>
        <p>Somos uma família que quer conhecer, acolher e cuidar de cada pessoa que chega. 💚</p>
      </section>

      <ul className="pilares">
        {PILARES.map(({ Icone, titulo, texto }) => (
          <li key={titulo}>
            <span className="icone-marca">
              <Icone size={24} aria-hidden="true" />
            </span>
            <strong>{titulo}</strong>
            <small>{texto}</small>
          </li>
        ))}
      </ul>

      <section className="painel-bloco">
        <h2 className="titulo-icone">
          <span className="icone-marca pequeno">
            <MapPin size={20} aria-hidden="true" />
          </span>
          Onde estamos
        </h2>
        <p className="destaque-texto">{IGREJA.endereco}</p>
        <a className="botao principal grande" href={linkComoChegar(IGREJA.endereco)} target="_blank" rel="noreferrer">
          <MapPin size={20} aria-hidden="true" /> Como chegar (abrir o mapa)
        </a>
      </section>

      <nav className="atalhos-claros" aria-label="Conheça mais">
        <Link to="/cultos">
          <span className="icone-marca">
            <Clock size={24} aria-hidden="true" />
          </span>
          Cultos
        </Link>
        <Link to="/ministerios">
          <span className="icone-marca">
            <HeartHandshake size={24} aria-hidden="true" />
          </span>
          Ministérios
        </Link>
        <Link to="/oracao">
          <span className="icone-marca">
            <HandHeart size={24} aria-hidden="true" />
          </span>
          Oração
        </Link>
      </nav>

      {IGREJA.whatsapp && (
        <section className="painel-bloco">
          <h2 className="titulo-icone">
            <span className="icone-marca pequeno">
              <MessageCircle size={20} aria-hidden="true" />
            </span>
            Fale com a gente
          </h2>
          <a className="botao whatsapp grande" href={linkWhatsapp(IGREJA.whatsapp, 'Olá! ')} target="_blank" rel="noreferrer">
            WhatsApp da secretaria
          </a>
        </section>
      )}

      <section className="bloco-marca">
        <span className="bloco-marca-icone" aria-hidden="true">
          <UserPlus size={28} />
        </span>
        <h2>É sua primeira vez?</h2>
        <p>Deixe seu contato para a gente te conhecer melhor.</p>
        <Link to="/visitante" className="botao claro grande">
          Preencher cartão do visitante
        </Link>
      </section>
    </Publica>
  )
}
