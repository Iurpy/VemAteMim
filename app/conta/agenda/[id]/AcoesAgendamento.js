'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, CreditCard, QrCode } from 'lucide-react'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'
import { MINUTOS_PARA_PAGAR } from '@/lib/agendamentos'
import { brl } from '@/lib/profissional'

const UM_DIA = 24 * 60 * 60 * 1000

// Botões do atendimento: pagar (demonstração) e cancelar
export default function AcoesAgendamento({ agendamento: a, visao, foiPago }) {
  const router = useRouter()
  const [metodo, setMetodo] = useState('pix')
  const [restante, setRestante] = useState(null)
  const [mensagem, setMensagem] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState('')

  // Contagem regressiva dos 15 minutos para pagar
  useEffect(() => {
    if (a.status !== 'aguardando_pagamento') return
    const limite = new Date(a.criado_em).getTime() + MINUTOS_PARA_PAGAR * 60 * 1000
    const tique = () => setRestante(Math.max(0, limite - Date.now()))
    tique()
    const t = setInterval(tique, 1000)
    return () => clearInterval(t)
  }, [a.status, a.criado_em])

  async function pagar() {
    setMensagem(''); setEnviando(true)
    const { error } = await criarClienteNavegador().rpc('pagar_agendamento', { p_agendamento: a.id, p_metodo: metodo })
    setEnviando(false)
    if (error) return setMensagem(traduzirErro(error))
    setSucesso('Pagamento aprovado! O atendimento está confirmado.')
    router.refresh()
  }

  async function cancelar() {
    setMensagem('')
    if (visao === 'profissional' && !motivo.trim()) return setMensagem('Explique ao cliente o motivo do cancelamento.')
    setEnviando(true)
    const { error } = await criarClienteNavegador().rpc('cancelar_agendamento', { p_agendamento: a.id, p_motivo: motivo.trim() || null })
    setEnviando(false)
    if (error) return setMensagem(traduzirErro(error))
    setCancelando(false)
    setSucesso(foiPago
      ? `Atendimento cancelado. ${visao === 'cliente' ? `Os ${brl(a.valor_total)} voltam para você.` : 'O cliente recebe o valor de volta.'}`
      : 'Reserva cancelada.')
    router.refresh()
  }

  const antes = new Date(a.inicio).getTime() - Date.now()
  const vencida = a.status === 'aguardando_pagamento' && restante === 0
  const podeCancelar =
    ['aguardando_pagamento', 'confirmado'].includes(a.status) && !vencida && antes > 0 &&
    (visao === 'profissional' || a.status === 'aguardando_pagamento' || antes >= UM_DIA)
  const minutos = restante != null ? `${Math.floor(restante / 60000)}:${String(Math.floor((restante % 60000) / 1000)).padStart(2, '0')}` : ''

  return (
    <div className="acoes-agendamento">
      {sucesso && <div className="aviso sucesso" role="status"><p><strong>{sucesso}</strong></p></div>}
      {mensagem && <div className="aviso erro" role="alert"><p>{mensagem}</p></div>}

      {/* ---------- Pagamento (demonstração) ---------- */}
      {visao === 'cliente' && a.status === 'aguardando_pagamento' && (
        vencida ? (
          <div className="aviso erro">
            <p>O tempo para pagar acabou e o horário foi liberado.</p>
            <p><Link href={`/agendar/${a.profissional_id}`}>Fazer uma nova reserva</Link></p>
          </div>
        ) : (
          <section className="pagamento" aria-labelledby="titulo-pagamento">
            <h2 id="titulo-pagamento">Pagamento</h2>
            <p className="tempo" aria-live="off">Tempo para pagar: <strong>{minutos}</strong></p>
            <fieldset className="opcoes-conta">
              <legend className="so-leitor">Forma de pagamento</legend>
              {[{ v: 'pix', nome: 'Pix', Icone: QrCode, texto: 'Aprovação na hora' }, { v: 'cartao', nome: 'Cartão de crédito', Icone: CreditCard, texto: 'À vista' }].map((m) => (
                <label key={m.v} className="opcao-conta">
                  <input type="radio" name="metodo" className="so-leitor" checked={metodo === m.v} onChange={() => setMetodo(m.v)} />
                  <span className="opcao-icone" aria-hidden="true"><m.Icone size={24} /></span>
                  <span className="opcao-texto"><strong>{m.nome}</strong><span>{m.texto}</span></span>
                  <span className="opcao-marca" aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
                </label>
              ))}
            </fieldset>
            <p className="fraco">Pagamento de demonstração do projeto: nenhum valor é cobrado de verdade.</p>
            <button type="button" className="botao verde largo" onClick={pagar} disabled={enviando}>
              {enviando ? 'Pagando...' : `Pagar ${brl(a.valor_total)}`}
            </button>
          </section>
        )
      )}

      {/* ---------- Cancelar ---------- */}
      {podeCancelar && !cancelando && (
        <button type="button" className="botao perigo-contorno largo" onClick={() => setCancelando(true)}>
          {a.status === 'aguardando_pagamento' ? 'Cancelar reserva' : 'Cancelar atendimento'}
        </button>
      )}
      {cancelando && (
        <div className="confirmar" role="group" aria-label="Confirmar cancelamento">
          <p>
            {visao === 'cliente'
              ? foiPago ? `Cancelar? Os ${brl(a.valor_total)} voltam para você.` : 'Cancelar esta reserva?'
              : 'Cancelar? O cliente recebe o valor inteiro de volta.'}
          </p>
          <div className="campo">
            <label htmlFor="motivo">
              Motivo {visao === 'cliente' && <span className="opcional">(opcional)</span>}
            </label>
            <textarea id="motivo" rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>
          <div className="acoes" style={{ marginTop: 0 }}>
            <button type="button" className="botao perigo" onClick={cancelar} disabled={enviando}>Sim, cancelar</button>
            <button type="button" className="botao secundario" onClick={() => setCancelando(false)} autoFocus>Não, manter</button>
          </div>
        </div>
      )}
      {visao === 'cliente' && a.status === 'confirmado' && antes > 0 && antes < UM_DIA && (
        <p className="fraco">Falta menos de 1 dia para o atendimento, então não dá mais para cancelar pelo site.</p>
      )}
    </div>
  )
}
