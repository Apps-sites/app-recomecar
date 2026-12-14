import { useEffect, useState, type FormEvent } from 'react'
import { Voltar } from '../../components/Blocos'
import { useAuth } from '../../lib/auth'
import { NOMES_SITUACAO, supabase, traduzErro } from '../../lib/supabase'

export default function MeusDados() {
  const { pessoa, recarregarPerfil } = useAuth()
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [bairro, setBairro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!pessoa) return
    setNome(pessoa.nome)
    setWhatsapp(pessoa.whatsapp ?? '')
    setNascimento(pessoa.nascimento ?? '')
    setBairro(pessoa.bairro ?? '')
  }, [pessoa])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!pessoa) return
    setErro('')
    setAviso('')
    if (nome.trim().length < 2) return setErro('Escreva o seu nome.')
    setSalvando(true)
    const { error } = await supabase
      .from('pessoas')
      .update({ nome: nome.trim(), whatsapp: whatsapp.trim() || null, nascimento: nascimento || null, bairro: bairro.trim() || null })
      .eq('id', pessoa.id)
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    setAviso('✓ Seus dados foram salvos.')
    recarregarPerfil()
  }

  if (!pessoa) return <p className="vazio">Seu cadastro ainda não foi encontrado. Fale com a secretaria.</p>

  return (
    <div className="tela">
      <Voltar para="/membro" texto="Início" />
      <h1>Meus dados</h1>
      <p className="suave">Confira e corrija o que for preciso. Depois toque em "Salvar".</p>

      <form onSubmit={salvar} className="form-grande">
        <label>
          Nome completo
          <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required />
        </label>
        <label>
          WhatsApp
          <input type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(31) 99999-9999" />
        </label>
        <label>
          Data de nascimento
          <input type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} max={new Date().toISOString().slice(0, 10)} />
        </label>
        <label>
          Bairro
          <input value={bairro} onChange={(e) => setBairro(e.target.value)} />
        </label>
        {erro && <p className="erro">{erro}</p>}
        {aviso && <p className="aviso">{aviso}</p>}
        <button className="botao principal grande" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
      </form>

      <section className="painel-bloco info-fixa">
        <h2>Cadastro na igreja</h2>
        <dl className="dados">
          <dt>Situação</dt>
          <dd>{NOMES_SITUACAO[pessoa.situacao]}</dd>
          {pessoa.membro_desde && (
            <>
              <dt>Membro desde</dt>
              <dd>{new Date(pessoa.membro_desde + 'T12:00').toLocaleDateString('pt-BR')}</dd>
            </>
          )}
          {pessoa.email && (
            <>
              <dt>E-mail</dt>
              <dd className="quebra">{pessoa.email}</dd>
            </>
          )}
        </dl>
        <p className="suave">Para mudar estes dados, fale com a secretaria.</p>
      </section>
    </div>
  )
}
