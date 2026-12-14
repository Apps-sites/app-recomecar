import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Carregando, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { diaEMes, idade } from '../../lib/datas'
import {
  NOMES_PARENTESCO,
  NOMES_SITUACAO,
  supabase,
  traduzErro,
  type Familia,
  type MembroMinisterio,
  type Ministerio,
  type Parentesco,
  type Pessoa,
  type Situacao,
} from '../../lib/supabase'
import { formatarTelefone, linkWhatsapp, primeiroNome } from '../../lib/whatsapp'

const NOVA_FAMILIA = '__nova'

type Form = {
  nome: string
  whatsapp: string
  email: string
  nascimento: string
  bairro: string
  situacao: Situacao
  membro_desde: string
  familia_id: string
  parentesco: Parentesco | ''
}

const VAZIO: Form = {
  nome: '',
  whatsapp: '',
  email: '',
  nascimento: '',
  bairro: '',
  situacao: 'congregado',
  membro_desde: '',
  familia_id: '',
  parentesco: '',
}

export default function FichaPessoa() {
  const { id } = useParams()
  const nova = id === 'nova'
  const navigate = useNavigate()
  const acessos = useAcessos()
  const { pessoa: eu, recarregarPerfil } = useAuth()
  const [pessoa, setPessoa] = useState<Pessoa | null>(null)
  const [form, setForm] = useState<Form>(VAZIO)
  const [novaFamilia, setNovaFamilia] = useState('')
  const [familias, setFamilias] = useState<Familia[]>([])
  const [parentes, setParentes] = useState<Pessoa[]>([])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [addMin, setAddMin] = useState('')
  const [addFuncao, setAddFuncao] = useState('')
  const [addLider, setAddLider] = useState(false)

  const carregar = useCallback(async () => {
    const [f, m] = await Promise.all([
      supabase.from('familias').select('*').order('nome'),
      supabase.from('ministerios').select('*').order('ordem'),
    ])
    setFamilias((f.data as Familia[]) ?? [])
    setMinisterios((m.data as Ministerio[]) ?? [])
    if (!nova && id) {
      const [p, v] = await Promise.all([
        supabase.from('pessoas').select('*').eq('id', id).maybeSingle(),
        supabase.from('ministerio_membros').select('*').eq('pessoa_id', id),
      ])
      const pe = (p.data as Pessoa | null) ?? null
      setPessoa(pe)
      setVinculos((v.data as MembroMinisterio[]) ?? [])
      if (pe) {
        setForm({
          nome: pe.nome,
          whatsapp: pe.whatsapp ?? '',
          email: pe.email ?? '',
          nascimento: pe.nascimento ?? '',
          bairro: pe.bairro ?? '',
          situacao: pe.situacao,
          membro_desde: pe.membro_desde ?? '',
          familia_id: pe.familia_id ?? '',
          parentesco: pe.parentesco ?? '',
        })
        if (pe.familia_id) {
          const r = await supabase.from('pessoas').select('*').eq('familia_id', pe.familia_id).order('nome')
          setParentes(((r.data as Pessoa[]) ?? []).filter((x) => x.id !== pe.id))
        } else setParentes([])
      }
    }
    setCarregando(false)
  }, [id, nova])

  useEffect(() => {
    carregar()
  }, [carregar])

  const campo = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setAviso('')
    if (form.nome.trim().length < 2) return setErro('Escreva o nome.')
    setSalvando(true)
    let familia_id: string | null = form.familia_id || null
    if (form.familia_id === NOVA_FAMILIA) {
      if (novaFamilia.trim().length < 2) {
        setSalvando(false)
        return setErro('Escreva o nome da nova família.')
      }
      const r = await supabase.from('familias').insert({ nome: novaFamilia.trim() }).select().maybeSingle()
      if (r.error || !r.data) {
        setSalvando(false)
        return setErro(traduzErro(r.error?.message))
      }
      familia_id = (r.data as Familia).id
    }
    const dados = {
      nome: form.nome.trim(),
      whatsapp: form.whatsapp.trim() || null,
      email: form.email.trim().toLowerCase() || null,
      nascimento: form.nascimento || null,
      bairro: form.bairro.trim() || null,
      situacao: form.situacao,
      membro_desde: form.membro_desde || null,
      familia_id,
      parentesco: familia_id ? form.parentesco || null : null,
    }
    if (nova) {
      const r = await supabase.from('pessoas').insert(dados).select().maybeSingle()
      setSalvando(false)
      if (r.error || !r.data) return setErro(traduzErro(r.error?.message))
      navigate(`/equipe/pessoas/${(r.data as Pessoa).id}`, { replace: true })
      return
    }
    const { error } = await supabase.from('pessoas').update(dados).eq('id', id!)
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    setNovaFamilia('')
    setAviso('✓ Cadastro salvo.')
    if (pessoa?.id === eu?.id) recarregarPerfil()
    carregar()
  }

  async function adicionarMinisterio() {
    if (!addMin || !id) return
    setErro('')
    const { error } = await supabase
      .from('ministerio_membros')
      .insert({ ministerio_id: addMin, pessoa_id: id, funcao: addFuncao || null, lider: addLider })
    if (error) return setErro(traduzErro(error.message))
    setAddMin('')
    setAddFuncao('')
    setAddLider(false)
    carregar()
  }

  async function alterarVinculo(v: MembroMinisterio, campos: Partial<MembroMinisterio>) {
    setErro('')
    const { error } = await supabase.from('ministerio_membros').update(campos).eq('ministerio_id', v.ministerio_id).eq('pessoa_id', v.pessoa_id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  async function tirarDoMinisterio(v: MembroMinisterio, nomeMin: string) {
    if (!confirm(`Tirar ${pessoa?.nome} do ministério ${nomeMin}?`)) return
    const { error } = await supabase.from('ministerio_membros').delete().eq('ministerio_id', v.ministerio_id).eq('pessoa_id', v.pessoa_id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  async function excluir() {
    if (!pessoa) return
    if (!confirm(`Excluir definitivamente o cadastro de ${pessoa.nome}? Isso não pode ser desfeito.`)) return
    const { error } = await supabase.from('pessoas').delete().eq('id', pessoa.id)
    if (error) return setErro(traduzErro(error.message))
    navigate('/equipe/pessoas', { replace: true })
  }

  if (carregando) return <Carregando />
  if (!nova && !pessoa)
    return (
      <div className="tela">
        <Voltar para="/equipe/pessoas" texto="Pessoas" />
        <p className="vazio">Cadastro não encontrado.</p>
      </div>
    )

  const minDisponiveis = ministerios.filter((m) => !vinculos.some((v) => v.ministerio_id === m.id))
  const funcoesDe = (mid: string) => ministerios.find((m) => m.id === mid)?.funcoes ?? []

  return (
    <div className="tela">
      <Voltar para="/equipe/pessoas" texto="Pessoas" />
      <h1>{nova ? 'Cadastrar pessoa' : pessoa!.nome}</h1>
      {!nova && pessoa && (
        <div className="etiquetas">
          <span className={`situacao situacao-${pessoa.situacao}`}>{NOMES_SITUACAO[pessoa.situacao]}</span>
          {pessoa.nascimento && <span className="suave">🎂 {diaEMes(pessoa.nascimento)} · {idade(pessoa.nascimento)} anos</span>}
          {pessoa.whatsapp && (
            <a className="botao whatsapp" href={linkWhatsapp(pessoa.whatsapp, `Olá, ${primeiroNome(pessoa.nome)}! `)} target="_blank" rel="noreferrer">
              WhatsApp {formatarTelefone(pessoa.whatsapp)}
            </a>
          )}
        </div>
      )}

      {aviso && <p className="aviso bloco-aviso">{aviso}</p>}
      {erro && <p className="erro bloco-aviso">{erro}</p>}

      <form onSubmit={salvar} className="painel-bloco form-grande">
        <h2>Dados pessoais</h2>
        <label>
          Nome completo
          <input value={form.nome} onChange={(e) => campo('nome', e.target.value)} required />
        </label>
        <div className="campos-lado">
          <label>
            WhatsApp
            <input type="tel" inputMode="tel" value={form.whatsapp} onChange={(e) => campo('whatsapp', e.target.value)} placeholder="(31) 99999-9999" />
          </label>
          <label>
            Data de nascimento
            <input type="date" value={form.nascimento} onChange={(e) => campo('nascimento', e.target.value)} />
          </label>
        </div>
        <div className="campos-lado">
          <label>
            Bairro
            <input value={form.bairro} onChange={(e) => campo('bairro', e.target.value)} />
          </label>
          <label>
            E-mail <span className="suave pequeno">(o mesmo que vai usar no app)</span>
            <input type="email" value={form.email} onChange={(e) => campo('email', e.target.value)} />
          </label>
        </div>

        <h2>Na igreja</h2>
        <div className="campos-lado">
          <label>
            Situação
            <select value={form.situacao} onChange={(e) => campo('situacao', e.target.value as Situacao)}>
              {(Object.keys(NOMES_SITUACAO) as Situacao[]).map((s) => (
                <option key={s} value={s}>
                  {NOMES_SITUACAO[s]}
                </option>
              ))}
            </select>
          </label>
          {form.situacao === 'membro' && (
            <label>
              Membro desde
              <input type="date" value={form.membro_desde} onChange={(e) => campo('membro_desde', e.target.value)} />
            </label>
          )}
        </div>

        <h2>Família</h2>
        <div className="campos-lado">
          <label>
            Família
            <select value={form.familia_id} onChange={(e) => campo('familia_id', e.target.value)}>
              <option value="">— Sem família —</option>
              {familias.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
              <option value={NOVA_FAMILIA}>+ Criar nova família</option>
            </select>
          </label>
          {form.familia_id && (
            <label>
              Parentesco
              <select value={form.parentesco} onChange={(e) => campo('parentesco', e.target.value as Parentesco)}>
                <option value="">— Escolha —</option>
                {(Object.keys(NOMES_PARENTESCO) as Parentesco[]).map((p) => (
                  <option key={p} value={p}>
                    {NOMES_PARENTESCO[p]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {form.familia_id === NOVA_FAMILIA && (
          <label>
            Nome da nova família
            <input value={novaFamilia} onChange={(e) => setNovaFamilia(e.target.value)} placeholder="Ex.: Família Oliveira" />
          </label>
        )}
        {parentes.length > 0 && form.familia_id === pessoa?.familia_id && (
          <p className="suave">
            Na mesma família:{' '}
            {parentes.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ', '}
                <Link to={`/equipe/pessoas/${p.id}`}>{p.nome}</Link>
              </span>
            ))}
          </p>
        )}

        <button className="botao principal grande" disabled={salvando}>
          {salvando ? 'Salvando…' : nova ? 'Cadastrar' : 'Salvar alterações'}
        </button>
      </form>

      {!nova && pessoa && (
        <>
          <section className="painel-bloco">
            <h2>Ministérios</h2>
            {vinculos.length === 0 && <p className="suave">Ainda não serve em nenhum ministério.</p>}
            <ul className="lista-vinculos">
              {vinculos.map((v) => {
                const m = ministerios.find((x) => x.id === v.ministerio_id)
                if (!m) return null
                return (
                  <li key={v.ministerio_id}>
                    <strong>
                      {m.icone} {m.nome}
                    </strong>
                    <div className="vinculo-campos">
                      <select value={v.funcao ?? ''} onChange={(e) => alterarVinculo(v, { funcao: e.target.value || null })} aria-label="Função">
                        <option value="">— Sem função —</option>
                        {[...new Set([...m.funcoes, ...(v.funcao ? [v.funcao] : [])])].map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                      <label className="check">
                        <input type="checkbox" checked={v.lider} onChange={(e) => alterarVinculo(v, { lider: e.target.checked })} />
                        Líder
                      </label>
                      <button className="link perigo-link" onClick={() => tirarDoMinisterio(v, m.nome)}>
                        Tirar
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {minDisponiveis.length > 0 && (
              <div className="adicionar">
                <h3>Colocar em um ministério</h3>
                <select
                  value={addMin}
                  onChange={(e) => {
                    setAddMin(e.target.value)
                    setAddFuncao('')
                  }}
                  aria-label="Ministério"
                >
                  <option value="">— Escolha o ministério —</option>
                  {minDisponiveis.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.icone} {m.nome}
                    </option>
                  ))}
                </select>
                {addMin && (
                  <>
                    <select value={addFuncao} onChange={(e) => setAddFuncao(e.target.value)} aria-label="Função">
                      <option value="">— Função (opcional) —</option>
                      {funcoesDe(addMin).map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    <label className="check">
                      <input type="checkbox" checked={addLider} onChange={(e) => setAddLider(e.target.checked)} />
                      É líder deste ministério (vai ver a equipe)
                    </label>
                    <button className="botao principal grande" onClick={adicionarMinisterio}>
                      Adicionar
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          <section className="painel-bloco">
            <h2>Acesso ao app</h2>
            {pessoa.perfil_id ? (
              <p>✓ Esta pessoa já usa o app.</p>
            ) : (
              <p className="suave">
                Ainda não usa o app.{' '}
                {pessoa.email
                  ? `Quando criar a conta com ${pessoa.email} e for autorizada, este cadastro é ligado à conta dela.`
                  : 'Coloque o e-mail dela acima para ligar o cadastro quando ela criar a conta.'}
              </p>
            )}
            {pessoa.visitante_id && acessos.visitantes && (
              <Link to={`/equipe/visitantes/${pessoa.visitante_id}`}>Ver o cartão de visitante dela →</Link>
            )}
          </section>

          {acessos.admin && pessoa.id !== eu?.id && (
            <section className="painel-bloco perigo">
              <h2>Excluir cadastro</h2>
              <p className="suave">Use só se a pessoa pedir para apagar os dados dela (LGPD).</p>
              <button className="botao perigo" onClick={excluir}>
                Excluir definitivamente
              </button>
            </section>
          )}
        </>
      )}
    </div>
  )
}
