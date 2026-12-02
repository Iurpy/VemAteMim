'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'

// Botões de decisão para um "Outro serviço" pendente
export default function RevisarServico({ profissionalId, servicoId, titulo, categorias }) {
  const router = useRouter()
  const [modo, setModo] = useState(null) // 'recusar' | 'encaixar'
  const [motivo, setMotivo] = useState('')
  const [categoria, setCategoria] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)
  const id = `${profissionalId}-${servicoId}`

  async function decidir(decisao) {
    setMensagem('')
    if (decisao === 'recusar' && !motivo.trim()) return setMensagem('Escreva o motivo da recusa. A profissional vai ver.')
    if (decisao === 'encaixar' && !categoria) return setMensagem('Escolha a categoria.')
    setEnviando(true)
    const { error } = await criarClienteNavegador().rpc('revisar_servico', {
      p_profissional: profissionalId,
      p_servico: servicoId,
      p_decisao: decisao,
      p_motivo: motivo.trim() || null,
      p_categoria: categoria ? Number(categoria) : null,
    })
    setEnviando(false)
    if (error) return setMensagem(traduzirErro(error))
    router.refresh()
  }

  return (
    <div className="decisao">
      {mensagem && <p className="erro-campo" role="alert">{mensagem}</p>}

      {!modo && (
        <div className="acoes-item">
          <button type="button" className="botao pequeno verde" onClick={() => decidir('aprovar')} disabled={enviando}>
            Aprovar<span className="so-leitor"> {titulo}</span>
          </button>
          <button type="button" className="botao pequeno secundario" onClick={() => setModo('encaixar')}>
            Encaixar numa categoria
          </button>
          <button type="button" className="botao pequeno perigo-contorno" onClick={() => setModo('recusar')}>
            Recusar
          </button>
        </div>
      )}

      {modo === 'encaixar' && (
        <div className="confirmar neutro">
          <label htmlFor={`cat-${id}`}>Esse serviço é, na verdade</label>
          <p className="ajuda">Ele passa a aparecer na busca dentro dessa categoria, com o nome que a profissional deu.</p>
          <select id={`cat-${id}`} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Escolha a categoria</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <div className="acoes">
            <button type="button" className="botao" onClick={() => decidir('encaixar')} disabled={enviando}>Encaixar e aprovar</button>
            <button type="button" className="botao secundario" onClick={() => setModo(null)}>Voltar</button>
          </div>
        </div>
      )}

      {modo === 'recusar' && (
        <div className="confirmar">
          <label htmlFor={`motivo-${id}`}>Motivo da recusa (a profissional vê)</label>
          <textarea id={`motivo-${id}`} rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: Serviços de saúde ainda não fazem parte do piloto." />
          <div className="acoes">
            <button type="button" className="botao perigo" onClick={() => decidir('recusar')} disabled={enviando}>Recusar</button>
            <button type="button" className="botao secundario" onClick={() => setModo(null)}>Voltar</button>
          </div>
        </div>
      )}
    </div>
  )
}
