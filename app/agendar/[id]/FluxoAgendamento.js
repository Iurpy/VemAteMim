'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, HeartHandshake, Plus, User } from 'lucide-react'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'
import { atendeBairro, dataHoraLonga, diaISO, hojeISO, horaCurta, somarDias } from '@/lib/agendamentos'
import { brl, textoDuracao } from '@/lib/profissional'
import { infoServico } from '@/components/IconeServico'

const PASSOS = ['Para quem', 'Serviço', 'Dia e horário', 'Conferir']
const fuso = 'America/Fortaleza'

// Agendamento em 4 passos. Os horários vêm do banco (horarios_livres)
// e a reserva é criada pela função criar_agendamento.
export default function FluxoAgendamento({ profissionalId, ofertas, perfil, familiares }) {
  const router = useRouter()
  const bairros = ofertas[0].bairros_atendidos || []
  const [passo, setPasso] = useState(0)
  const [paraQuem, setParaQuem] = useState(null) // 'eu' ou id do familiar
  const [servicoId, setServicoId] = useState(ofertas.length === 1 ? ofertas[0].servico_id : null)
  const [horarios, setHorarios] = useState(null)
  const [erroHorarios, setErroHorarios] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [dia, setDia] = useState(null)
  const [inicio, setInicio] = useState(null)
  const [observacoes, setObservacoes] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Opções de "para quem", com o aviso se a profissional não atende aquele bairro
  const pessoas = useMemo(() => {
    const lista = []
    const temEndereco = perfil?.cep && perfil?.logradouro && perfil?.bairro
    lista.push({
      id: 'eu', nome: 'Para mim', detalhe: temEndereco ? `${perfil.logradouro}, ${perfil.numero}, ${perfil.bairro}` : 'Falta o seu endereço no perfil',
      bairro: perfil?.bairro, Icone: User, semEndereco: !temEndereco,
    })
    for (const f of familiares) {
      lista.push({
        id: f.id, nome: f.nome, detalhe: `${f.parentesco ? `${f.parentesco}, ` : ''}${f.bairro}`,
        bairro: f.bairro, Icone: HeartHandshake,
      })
    }
    return lista.map((p) => ({ ...p, atendido: !p.semEndereco && atendeBairro(bairros, p.bairro) }))
  }, [perfil, familiares, bairros])

  const pessoa = pessoas.find((p) => p.id === paraQuem)
  const oferta = ofertas.find((o) => o.servico_id === servicoId)

  // Ao chegar no passo 3, busca os horários livres dos próximos 30 dias
  useEffect(() => {
    if (passo !== 2 || !servicoId) return
    setHorarios(null); setDia(null); setInicio(null); setErroHorarios('')
    const hoje = hojeISO()
    criarClienteNavegador()
      .rpc('horarios_livres', { p_profissional: profissionalId, p_servico: servicoId, p_de: hoje, p_ate: somarDias(hoje, 30) })
      .then(({ data, error }) => {
        if (error) { setErroHorarios(traduzirErro(error)); return }
        const lista = (data ?? []).map((h) => h.inicio)
        setHorarios(lista)
        if (lista.length) setDia(diaISO(lista[0]))
      })
  }, [passo, servicoId, profissionalId, tentativa])

  const dias = useMemo(() => [...new Set((horarios ?? []).map(diaISO))], [horarios])
  const horariosDoDia = (horarios ?? []).filter((h) => diaISO(h) === dia)

  const podeContinuar = [
    !!pessoa && pessoa.atendido,
    !!servicoId,
    !!inicio,
    true,
  ][passo]

  function avancar() {
    setMensagem('')
    if (podeContinuar) { setPasso(passo + 1); window.scrollTo(0, 0) }
  }

  // Cria a reserva e leva para a tela do agendamento, onde está o pagamento
  async function reservar() {
    setMensagem('')
    setEnviando(true)
    const { data, error } = await criarClienteNavegador().rpc('criar_agendamento', {
      p_profissional: profissionalId,
      p_servico: servicoId,
      p_inicio: inicio,
      p_familiar: paraQuem === 'eu' ? null : paraQuem,
      p_observacoes: observacoes.trim() || null,
    })
    setEnviando(false)
    if (error) {
      setMensagem(traduzirErro(error))
      // Se o horário foi pego por outra pessoa, volta para escolher outro
      if ((error.message || '').includes('horário')) setPasso(2)
      return
    }
    router.push(`/conta/agenda/${data}?novo=1`)
  }

  return (
    <div className="fluxo">
      <ol className="passos-fluxo" aria-label="Etapas do agendamento">
        {PASSOS.map((p, i) => (
          <li key={p} className={i === passo ? 'atual' : i < passo ? 'feito' : ''} aria-current={i === passo ? 'step' : undefined}>
            <span className="passo-num" aria-hidden="true">{i < passo ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
            <span className="passo-nome">{p}</span>
          </li>
        ))}
      </ol>

      {mensagem && <div className="aviso erro" role="alert"><p>{mensagem}</p></div>}

      {/* ---------- 1. Para quem ---------- */}
      {passo === 0 && (
        <fieldset className="opcoes-conta">
          <legend>Para quem é o atendimento?</legend>
          {pessoas.map((p) => (
            <label key={p.id} className={`opcao-conta${!p.atendido ? ' indisponivel' : ''}`}>
              <input type="radio" name="para-quem" className="so-leitor" value={p.id}
                checked={paraQuem === p.id} disabled={!p.atendido} onChange={() => setParaQuem(p.id)} />
              <span className="opcao-icone" aria-hidden="true"><p.Icone size={24} /></span>
              <span className="opcao-texto">
                <strong>{p.nome}</strong>
                <span>{p.detalhe}</span>
                {p.semEndereco ? (
                  <span className="opcao-alerta"><Link href="/conta/perfil">Completar meu endereço</Link></span>
                ) : !p.atendido && (
                  <span className="opcao-alerta">Essa profissional não atende no bairro {p.bairro}</span>
                )}
              </span>
              {p.atendido && <span className="opcao-marca" aria-hidden="true"><Check size={18} strokeWidth={3} /></span>}
            </label>
          ))}
          <Link href="/conta/familia/nova" className="botao secundario largo">
            <Plus size={20} aria-hidden="true" /> Cadastrar alguém da família
          </Link>
        </fieldset>
      )}

      {/* ---------- 2. Serviço ---------- */}
      {passo === 1 && (
        <fieldset className="opcoes-conta">
          <legend>Qual serviço?</legend>
          {ofertas.map((o) => {
            const { Icone } = infoServico(o.categoria)
            return (
              <label key={o.servico_id} className="opcao-conta">
                <input type="radio" name="servico" className="so-leitor" value={o.servico_id}
                  checked={servicoId === o.servico_id} onChange={() => setServicoId(o.servico_id)} />
                <span className="opcao-icone" aria-hidden="true"><Icone size={24} /></span>
                <span className="opcao-texto">
                  <strong>{o.titulo}</strong>
                  <span>{textoDuracao(o.duracao_min)}, {brl(o.preco_total)}</span>
                  {o.descricao && <span>{o.descricao}</span>}
                </span>
                <span className="opcao-marca" aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
              </label>
            )
          })}
        </fieldset>
      )}

      {/* ---------- 3. Dia e horário ---------- */}
      {passo === 2 && (
        <div>
          <h2 className="titulo-passo">Escolha o dia e o horário</h2>
          {erroHorarios ? (
            <div className="aviso erro" role="alert">
              <p>{erroHorarios}</p>
              <button type="button" className="botao secundario" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
            </div>
          ) : horarios === null ? (
            <p className="carregando" role="status">Procurando horários livres...</p>
          ) : horarios.length === 0 ? (
            <div className="vazio">
              <p>Essa profissional não tem horários livres nos próximos 30 dias para esse serviço.</p>
              <Link href="/buscar" className="botao">Procurar outra profissional</Link>
            </div>
          ) : (
            <>
              <div className="dias-escolha" role="group" aria-label="Dia">
                {dias.map((d) => {
                  const data = new Date(`${d}T12:00:00-03:00`)
                  return (
                    <button key={d} type="button" aria-pressed={dia === d}
                      onClick={() => { setDia(d); setInicio(null) }}
                      aria-label={data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: fuso })}>
                      <span>{data.toLocaleDateString('pt-BR', { weekday: 'short', timeZone: fuso }).replace('.', '')}</span>
                      <strong>{data.toLocaleDateString('pt-BR', { day: '2-digit', timeZone: fuso })}</strong>
                      <span>{data.toLocaleDateString('pt-BR', { month: 'short', timeZone: fuso }).replace('.', '')}</span>
                    </button>
                  )
                })}
              </div>
              <div className="horas-escolha" role="group" aria-label="Horário">
                {horariosDoDia.map((h) => (
                  <button key={h} type="button" aria-pressed={inicio === h} onClick={() => setInicio(h)}>
                    {horaCurta(h)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------- 4. Conferir ---------- */}
      {passo === 3 && oferta && pessoa && (
        <div>
          <h2 className="titulo-passo">Confira antes de reservar</h2>
          <dl className="resumo">
            <div><dt>Serviço</dt><dd>{oferta.titulo} ({textoDuracao(oferta.duracao_min)})</dd></div>
            <div><dt>Com</dt><dd>{oferta.profissional}</dd></div>
            <div><dt>Quando</dt><dd>{dataHoraLonga(inicio)}</dd></div>
            <div><dt>Para</dt><dd>{pessoa.id === 'eu' ? `${perfil.nome} (você)` : pessoa.nome}</dd></div>
            <div><dt>Onde</dt><dd>{pessoa.detalhe}</dd></div>
          </dl>
          <div className="resumo-preco">
            <p className="total">Total: <strong>{brl(oferta.preco_total)}</strong></p>
            <p className="fraco">Sem taxas extras. O valor é o preço da profissional.</p>
          </div>
          <div className="campo">
            <label htmlFor="observacoes">Algo que a profissional precisa saber? <span className="opcional">(opcional)</span></label>
            <p className="ajuda" id="observacoes-ajuda">Ex.: prefiro esmalte claro. Não escreva informações de saúde.</p>
            <textarea id="observacoes" rows={3} maxLength={500} aria-describedby="observacoes-ajuda"
              value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
          </div>
          <p className="fraco">
            O horário fica reservado por 15 minutos enquanto você paga. Dá para cancelar sem custo até 1 dia antes.
          </p>
        </div>
      )}

      <div className="acoes-fluxo">
        {passo < 3 ? (
          <button type="button" className="botao largo" onClick={avancar} disabled={!podeContinuar}>Continuar</button>
        ) : (
          <button type="button" className="botao largo" onClick={reservar} disabled={enviando}>
            {enviando ? 'Reservando...' : 'Reservar e ir para o pagamento'}
          </button>
        )}
        {passo > 0 && (
          <button type="button" className="botao secundario largo" onClick={() => { setMensagem(''); setPasso(passo - 1) }}>
            Voltar
          </button>
        )}
      </div>
    </div>
  )
}
