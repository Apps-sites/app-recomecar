import { QRCodeSVG } from 'qrcode.react'
import logo from '../assets/logo.png'
import { Voltar } from '../components/Blocos'

export function urlCartaoVisitante(): string {
  return window.location.origin + window.location.pathname + '#/visitante'
}

export default function QrCode() {
  const url = urlCartaoVisitante()
  return (
    <div className="tela">
      <div className="nao-imprimir">
        <Voltar para="/equipe" texto="Área da equipe" />
      </div>
      <div className="nao-imprimir painel-bloco">
        <h1>QR Code da recepção</h1>
        <p className="suave">
          Imprima e deixe na recepção, nos bancos ou no telão. O visitante aponta a câmera do celular e preenche o
          cartão.
        </p>
        <button className="botao principal" onClick={() => window.print()}>
          Imprimir
        </button>
        <p className="suave pequeno">
          Endereço do cartão: <a href={url}>{url}</a>
        </p>
      </div>

      <div className="folha-qr">
        <img src={logo} alt="Igreja Batista Recomeçar" className="folha-logo" />
        <h2>Seja bem-vindo(a)!</h2>
        <p>Queremos conhecer você.</p>
        <div className="qr">
          <QRCodeSVG value={url} size={260} level="M" marginSize={2} />
        </div>
        <p className="folha-instrucao">Aponte a câmera do celular e preencha seu cartão de visitante</p>
      </div>
    </div>
  )
}
