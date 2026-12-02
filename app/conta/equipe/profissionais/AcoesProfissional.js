'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'

export default function AcoesProfissional({ id, nome, bloqueado, futuros }) {
  const router = useRouter()
  const [suspendendo, setSuspendendo] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function chamar(funcao, args) {
    setMensagem(''); setEnviando(true)
    const { error } = await criarClienteNavegador().rpc(funcao, args)
    setEnviando(false)
    if (error) return setMensagem(traduzirErro(error))
    setSuspendendo(false)
    router.refresh()
  }

  function suspender() {
    if (!motivo.trim()) return setMensagem('Escreva o motivo da suspensão.')
    chamar('suspender_profissional', { p_profissional: id, p_motivo: motivo.trim() })
  }

  if (bloqueado) {
    return (
      <div className="acoes-item">
        <button type="button" className="botao pequeno secundario" disabled={enviando}
          onClick={() => chamar('reativar_profissional', { p_profissional: id })}>
          Reativar<span className="so-leitor"> {nome}</span>
        </button>
        {mensagem && <p className="erro-campo" role="alert">{mensagem}</p>}
      </div>
    )
  }

  return suspendendo ? (
    <div className="confirmar" role="group" aria-label={`Suspender ${nome}`}>
      <p>Suspender {nome}? Ela some da busca na hora.</p>
      {futuros > 0 && (
        <p className="fraco">
          Ela tem {futuros} {futuros === 1 ? 'atendimento marcado' : 'atendimentos marcados'}, que continuam valendo.
          Se precisar, fale com os clientes.
        </p>
      )}
      <label htmlFor={`motivo-${id}`}>Motivo</label>
      <textarea id={`motivo-${id}`} rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
      {mensagem && <p className="erro-campo" role="alert">{mensagem}</p>}
      <div className="acoes">
        <button type="button" className="botao perigo" onClick={suspender} disabled={enviando}>Suspender</button>
        <button type="button" className="botao secundario" onClick={() => setSuspendendo(false)} autoFocus>Voltar</button>
      </div>
    </div>
  ) : (
    <div className="acoes-item">
      <button type="button" className="botao pequeno perigo-contorno" onClick={() => setSuspendendo(true)}>
        Suspender<span className="so-leitor"> {nome}</span>
      </button>
    </div>
  )
}
