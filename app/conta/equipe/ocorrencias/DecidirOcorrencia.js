'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'
import { DECISOES } from '@/lib/equipe'
import { brl, lerPreco } from '@/lib/profissional'

export default function DecidirOcorrencia({ ocorrenciaId, valorPago }) {
  const router = useRouter()
  const [decisao, setDecisao] = useState('')
  const [valor, setValor] = useState('')
  const [observacao, setObservacao] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const devolvido = decisao === 'estorno_total' ? valorPago : decisao === 'estorno_parcial' ? lerPreco(valor) ?? 0 : 0

  function revisar() {
    setMensagem('')
    if (!decisao) return setMensagem('Escolha uma decisão.')
    if (decisao === 'estorno_parcial' && !(devolvido > 0 && devolvido < valorPago))
      return setMensagem(`Digite um valor maior que zero e menor que ${brl(valorPago)}.`)
    if (!observacao.trim()) return setMensagem('Escreva uma observação explicando a decisão.')
    setConfirmando(true)
  }

  async function decidir() {
    setEnviando(true)
    const { error } = await criarClienteNavegador().rpc('decidir_ocorrencia', {
      p_ocorrencia: ocorrenciaId,
      p_decisao: decisao,
      p_valor: decisao === 'estorno_parcial' ? devolvido : null,
      p_observacao: observacao.trim(),
    })
    setEnviando(false)
    setConfirmando(false)
    if (error) return setMensagem(traduzirErro(error))
    router.refresh()
  }

  const idBase = `oc-${ocorrenciaId}`

  return (
    <div className="decisao">
      <fieldset className="grupo" style={{ marginBottom: '1rem' }}>
        <legend>Decisão</legend>
        {Object.entries(DECISOES).map(([v, nome]) => (
          <label key={v} className="opcao">
            <input type="radio" name={`${idBase}-decisao`} value={v} checked={decisao === v}
              onChange={() => { setDecisao(v); setConfirmando(false) }} />
            <span>{nome}</span>
          </label>
        ))}
      </fieldset>

      {decisao === 'estorno_parcial' && (
        <div className="campo">
          <label htmlFor={`${idBase}-valor`}>Quanto devolver ao cliente (R$)</label>
          <p className="ajuda">A profissional recebe a parte dela sobre o que não for devolvido.</p>
          <input id={`${idBase}-valor`} type="text" inputMode="decimal" value={valor}
            onChange={(e) => { setValor(e.target.value); setConfirmando(false) }} style={{ maxWidth: '12rem' }} />
        </div>
      )}

      <div className="campo">
        <label htmlFor={`${idBase}-obs`}>Observação da equipe</label>
        <p className="ajuda">O que vocês apuraram. Fica registrado no atendimento.</p>
        <textarea id={`${idBase}-obs`} rows={3} maxLength={1000} value={observacao}
          onChange={(e) => { setObservacao(e.target.value); setConfirmando(false) }} />
      </div>

      {mensagem && <p className="erro-campo" role="alert">{mensagem}</p>}

      {confirmando ? (
        <div className="confirmar" role="group" aria-label="Confirmar decisão">
          <p>
            {devolvido > 0 ? `${brl(devolvido)} voltam para o cliente.` : 'O cliente não recebe nada de volta.'}{' '}
            Essa decisão não pode ser desfeita pelo site.
          </p>
          <div className="acoes" style={{ marginTop: 0 }}>
            <button type="button" className="botao" onClick={decidir} disabled={enviando}>
              {enviando ? 'Registrando...' : 'Confirmar decisão'}
            </button>
            <button type="button" className="botao secundario" onClick={() => setConfirmando(false)} autoFocus>Voltar</button>
          </div>
        </div>
      ) : (
        <button type="button" className="botao largo" onClick={revisar}>Decidir</button>
      )}
    </div>
  )
}
