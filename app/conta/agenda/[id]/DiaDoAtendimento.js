'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, LogIn, Star } from 'lucide-react'
import { criarClienteNavegador } from '@/lib/supabase/client'
import { traduzirErro } from '@/lib/erros'
import { horaCurta } from '@/lib/agendamentos'

const MIN = 60 * 1000

// Pega a localização do celular, se a pessoa permitir.
// Se não permitir (ou demorar), segue sem ela.
function pegarLocalizacao() {
  return new Promise((resolver) => {
    if (!navigator.geolocation) return resolver({ lat: null, lng: null })
    navigator.geolocation.getCurrentPosition(
      (p) => resolver({ lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) }),
      () => resolver({ lat: null, lng: null }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  })
}

// Ações do dia: "Cheguei", "Terminei", "Ninguém atendeu" (profissional);
// "Aconteceu?", "Não veio", "Tive um problema" e avaliação (cliente)
export default function DiaDoAtendimento({ agendamento: a, visao, avaliacao, ocorrencia }) {
  const router = useRouter()
  const [agora, setAgora] = useState(() => Date.now())
  const [mensagem, setMensagem] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmarAusente, setConfirmarAusente] = useState(false)
  const [contando, setContando] = useState(null) // 'nao_veio' ou 'problema'
  const [descricao, setDescricao] = useState('')
  const [nota, setNota] = useState(0)
  const [comentario, setComentario] = useState('')

  // Atualiza a cada 30 segundos para os botões aparecerem na hora certa
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  const inicio = new Date(a.inicio).getTime()
  const fim = new Date(a.fim).getTime()

  async function chamar(funcao, args, textoSucesso) {
    setMensagem(''); setEnviando(true)
    const { data, error } = await criarClienteNavegador().rpc(funcao, args)
    setEnviando(false)
    if (error) { setMensagem(traduzirErro(error)); return null }
    if (textoSucesso) setSucesso(typeof textoSucesso === 'function' ? textoSucesso(data) : textoSucesso)
    router.refresh()
    return data ?? true
  }

  async function cheguei() {
    setMensagem('Pegando a sua localização...')
    const { lat, lng } = await pegarLocalizacao()
    await chamar('registrar_chegada', { p_agendamento: a.id, p_lat: lat, p_lng: lng },
      lat ? 'Chegada registrada. A família foi avisada.' : 'Chegada registrada, mas sem localização. Se puder, permita a localização no celular.')
  }

  async function ninguemAtendeu() {
    const { lat, lng } = await pegarLocalizacao()
    await chamar('registrar_cliente_ausente', { p_agendamento: a.id, p_lat: lat, p_lng: lng },
      'Registrado. Como ninguém atendeu, você recebe pelo atendimento.')
    setConfirmarAusente(false)
  }

  async function responder(resposta) {
    const ok = await chamar('responder_atendimento', { p_agendamento: a.id, p_resposta: resposta, p_descricao: descricao.trim() || null }, (r) => ({
      concluido: 'Obrigado por confirmar! Agora você pode avaliar o atendimento.',
      estornado: 'Sentimos muito. Como a profissional não registrou a chegada, o valor foi devolvido para você.',
      em_analise: 'Recebemos o seu relato. A equipe vai analisar e falar com você.',
    })[r])
    if (ok) setContando(null)
  }

  async function avaliar() {
    if (!nota) return setMensagem('Escolha de 1 a 5 estrelas.')
    await chamar('avaliar_atendimento', { p_agendamento: a.id, p_nota: nota, p_comentario: comentario.trim() || null }, 'Obrigado pela avaliação!')
  }

  // ---------- O que mostrar ----------
  const blocos = []

  if (visao === 'profissional') {
    if (a.status === 'confirmado' && agora < inicio - 30 * MIN) {
      blocos.push(<p key="cedo" className="fraco">O botão &quot;Cheguei&quot; aparece 30 minutos antes do horário.</p>)
    }
    if (a.status === 'confirmado' && agora >= inicio - 30 * MIN && agora <= fim) {
      blocos.push(
        <button key="cheguei" type="button" className="botao verde largo grande" onClick={cheguei} disabled={enviando}>
          <LogIn size={22} aria-hidden="true" /> Cheguei
        </button>
      )
    }
    if (a.status === 'confirmado' && agora >= inicio + 15 * MIN && agora <= fim) {
      blocos.push(confirmarAusente ? (
        <div key="ausente" className="confirmar" role="group" aria-label="Confirmar que ninguém atendeu">
          <p>Confirma que você está no endereço e ninguém atendeu? A sua localização será registrada.</p>
          <div className="acoes" style={{ marginTop: 0 }}>
            <button type="button" className="botao perigo" onClick={ninguemAtendeu} disabled={enviando}>Sim, ninguém atendeu</button>
            <button type="button" className="botao secundario" onClick={() => setConfirmarAusente(false)} autoFocus>Voltar</button>
          </div>
        </div>
      ) : (
        <button key="ausente-b" type="button" className="botao perigo-contorno largo" onClick={() => setConfirmarAusente(true)}>
          Cheguei, mas ninguém atendeu
        </button>
      ))
    }
    if (a.status === 'em_atendimento') {
      blocos.push(
        <button key="terminei" type="button" className="botao largo grande" disabled={enviando}
          onClick={() => chamar('registrar_saida', { p_agendamento: a.id }, 'Atendimento finalizado. Agora o cliente confirma.')}>
          <CheckCircle2 size={22} aria-hidden="true" /> Terminei
        </button>
      )
    }
    if (a.status === 'aguardando_confirmacao') {
      blocos.push(<p key="esperando" className="fraco">Esperando o cliente confirmar. Se ele não responder em 48 horas, o atendimento é confirmado sozinho.</p>)
    }
  }

  if (visao === 'cliente') {
    const podeContar = (tipo) => (
      contando === tipo ? (
        <div key={tipo} className="confirmar neutro" role="group">
          <label htmlFor="descricao">
            {tipo === 'nao_veio' ? 'Quer contar mais alguma coisa?' : 'Conte em poucas palavras o que aconteceu'}
            {tipo === 'nao_veio' && <span className="opcional"> (opcional)</span>}
          </label>
          <textarea id="descricao" rows={3} maxLength={1000} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <div className="acoes">
            <button type="button" className="botao" onClick={() => responder(tipo)} disabled={enviando}>Enviar</button>
            <button type="button" className="botao secundario" onClick={() => setContando(null)}>Voltar</button>
          </div>
        </div>
      ) : null
    )

    if (a.status === 'aguardando_confirmacao') {
      blocos.push(
        <section key="pergunta" className="pergunta" aria-labelledby="titulo-pergunta">
          <h2 id="titulo-pergunta">O atendimento aconteceu?</h2>
          {contando ? podeContar(contando) : (
            <div className="acoes-fluxo">
              <button type="button" className="botao verde largo grande" onClick={() => responder('aconteceu')} disabled={enviando}>
                Sim, aconteceu
              </button>
              <button type="button" className="botao secundario largo" onClick={() => setContando('nao_veio')}>A profissional não veio</button>
              <button type="button" className="botao secundario largo" onClick={() => setContando('problema')}>Tive outro problema</button>
            </div>
          )}
        </section>
      )
    }
    if (a.status === 'confirmado' && agora >= inicio + 30 * MIN) {
      blocos.push(
        <section key="atraso" className="pergunta" aria-labelledby="titulo-atraso">
          <h2 id="titulo-atraso">A profissional não chegou?</h2>
          {contando ? podeContar(contando) : (
            <button type="button" className="botao secundario largo" onClick={() => setContando('nao_veio')}>A profissional não veio</button>
          )}
        </section>
      )
    }
    if (a.status === 'em_atendimento') {
      blocos.push(contando ? podeContar(contando) : (
        <button key="problema" type="button" className="botao secundario largo" onClick={() => setContando('problema')}>Tive um problema</button>
      ))
    }
    if (a.status === 'concluido' && !avaliacao) {
      blocos.push(
        <section key="avaliar" className="pergunta" aria-labelledby="titulo-avaliar">
          <h2 id="titulo-avaliar">Como foi o atendimento?</h2>
          <div className="estrelas" role="group" aria-label="Nota de 1 a 5 estrelas">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={nota === n} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} onClick={() => setNota(n)}>
                <Star size={34} aria-hidden="true" className={n <= nota ? 'cheia' : ''} />
              </button>
            ))}
          </div>
          <div className="campo">
            <label htmlFor="comentario">Comentário <span className="opcional">(opcional)</span></label>
            <textarea id="comentario" rows={3} maxLength={500} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          </div>
          <button type="button" className="botao largo" onClick={avaliar} disabled={enviando}>Enviar avaliação</button>
        </section>
      )
    }
  }

  if (a.status === 'em_analise') {
    blocos.push(
      <div key="analise" className="aviso info">
        <p><strong>A equipe está analisando este atendimento.</strong></p>
        {ocorrencia?.descricao && <p>Relato: {ocorrencia.descricao}</p>}
        <p>O dinheiro fica guardado até a decisão.</p>
      </div>
    )
  }

  if (avaliacao) {
    blocos.push(
      <div key="avaliacao" className="avaliacao-feita">
        <p className="estrelas-texto" aria-label={`Avaliação: ${avaliacao.nota} de 5 estrelas`}>
          {'★'.repeat(avaliacao.nota)}<span aria-hidden="true">{'☆'.repeat(5 - avaliacao.nota)}</span>
        </p>
        {avaliacao.comentario && <p>&ldquo;{avaliacao.comentario}&rdquo;</p>}
      </div>
    )
  }

  if (!blocos.length && !sucesso && !mensagem) return null

  return (
    <div className="acoes-agendamento">
      {sucesso && <div className="aviso sucesso" role="status"><p><strong>{sucesso}</strong></p></div>}
      {mensagem && <div className={`aviso ${mensagem.startsWith('Pegando') ? 'info' : 'erro'}`} role="alert"><p>{mensagem}</p></div>}
      {blocos}
      {a.chegada_em && <p className="fraco">Chegada registrada às {horaCurta(a.chegada_em)}{a.saida_em ? `, fim às ${horaCurta(a.saida_em)}` : ''}.</p>}
    </div>
  )
}
