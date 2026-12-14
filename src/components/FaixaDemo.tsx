import { MODO_DEMO } from '../config'
import { recomecarDemonstracao } from '../lib/demo'

export default function FaixaDemo() {
  if (!MODO_DEMO) return null
  function recomecar() {
    if (!confirm('Apagar o que você testou e voltar aos dados de exemplo?')) return
    recomecarDemonstracao()
    window.location.hash = '#/'
    window.location.reload()
  }
  return (
    <div className="faixa-demo" role="note">
      <strong>Modo demonstração</strong> · dados fictícios, nada é enviado
      <span className="faixa-links">
        <a href="#/visitante">Cartão do visitante</a>
        <a href="#/">Área da equipe</a>
        <button className="link" onClick={recomecar}>
          Recomeçar
        </button>
      </span>
    </div>
  )
}
