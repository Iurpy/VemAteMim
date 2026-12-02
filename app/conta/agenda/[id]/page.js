import { usuarioAtual } from '@/lib/usuario'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import { STATUS, dataHoraLonga, reservaVencida } from '@/lib/agendamentos'
import { brl, textoDuracao } from '@/lib/profissional'
import { formatarTelefone } from '@/lib/formatos'
import AcoesAgendamento from './AcoesAgendamento'
import DiaDoAtendimento from './DiaDoAtendimento'

export const metadata = { title: 'Atendimento | Vem Até Mim' }

const fuso = 'America/Fortaleza'
const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: fuso })
const METODO = { pix: 'Pix', cartao: 'cartão' }

export default async function PaginaAtendimento({ params, searchParams }) {
  const { id } = await params
  const { novo } = await searchParams
  const { supabase, user } = await usuarioAtual()

  await supabase.rpc('liberar_reservas_vencidas')
  const { data: a } = await supabase
    .from('agendamentos')
    .select('*, servicos(nome), profissionais(perfis(nome)), cliente:perfis!agendamentos_cliente_id_fkey(nome)')
    .eq('id', id)
    .maybeSingle()

  if (!a) {
    return (
      <div className="pagina-branca">
        <CabecalhoBranco titulo="Atendimento não encontrado" voltar="/conta/agenda" rotuloVoltar="Voltar para a agenda" />
        <p>Esse atendimento não existe ou não é seu.</p>
      </div>
    )
  }

  const [{ data: pagamentos }, { data: avaliacao }, { data: ocorrencias }] = await Promise.all([
    supabase.from('pagamentos').select('tipo, metodo, valor, criado_em').eq('agendamento_id', id).order('criado_em'),
    supabase.from('avaliacoes').select('nota, comentario').eq('agendamento_id', id).maybeSingle(),
    supabase.from('ocorrencias').select('tipo, descricao, situacao, decisao').eq('agendamento_id', id).order('criado_em', { ascending: false }).limit(1),
  ])

  const visao = a.profissional_id === user.id ? 'profissional' : 'cliente'
  const vencida = reservaVencida(a)
  const status = vencida ? { rotulo: 'Reserva expirada', classe: 'neutro' } : STATUS[a.status]
  const duracao = Math.round((new Date(a.fim) - new Date(a.inicio)) / 60000)
  const endereco = [
    `${a.logradouro}, ${a.numero}${a.complemento ? `, ${a.complemento}` : ''}`,
    `${a.bairro}, ${a.cidade} - ${a.uf}`,
  ]

  return (
    <div className="pagina-branca formulario">
      <CabecalhoBranco titulo={a.servicos?.nome ?? 'Atendimento'} voltar="/conta/agenda" rotuloVoltar="Voltar para a agenda" />

      <span className={`chip-status grande ${status.classe}`}>{status.rotulo}</span>

      {novo && a.status === 'aguardando_pagamento' && !vencida && (
        <div className="aviso info" style={{ marginTop: '1rem' }}>
          <p><strong>Horário reservado!</strong> Conclua o pagamento em até 15 minutos para confirmar.</p>
        </div>
      )}

      <dl className="resumo">
        <div><dt>Quando</dt><dd>{dataHoraLonga(a.inicio)} ({textoDuracao(duracao)})</dd></div>
        {visao === 'cliente'
          ? <div><dt>Com</dt><dd>{a.profissionais?.perfis?.nome}</dd></div>
          : <div><dt>Quem contratou</dt><dd>{a.cliente?.nome}</dd></div>}
        <div><dt>Para</dt><dd>{a.nome_atendido}{a.telefone_contato ? `, telefone ${formatarTelefone(a.telefone_contato)}` : ''}</dd></div>
        <div><dt>Onde</dt><dd>{endereco[0]}<br />{endereco[1]}{a.ponto_referencia ? <><br />Referência: {a.ponto_referencia}</> : null}</dd></div>
        {a.acesso_ao_imovel && <div><dt>Para chegar</dt><dd>{a.acesso_ao_imovel}</dd></div>}
        {a.observacoes && <div><dt>Observações</dt><dd>{a.observacoes}</dd></div>}
        {a.status === 'cancelado' && (
          <div>
            <dt>Cancelado</dt>
            <dd>
              {{ cliente: 'Por quem contratou', profissional: 'Pela profissional', equipe: 'Pela equipe', sistema: 'Automaticamente' }[a.cancelado_por]}
              {a.motivo_cancelamento ? `: ${a.motivo_cancelamento}` : ''}
            </dd>
          </div>
        )}
      </dl>

      <div className="resumo-preco">
        {visao === 'cliente' ? (
          <>
            {Number(a.taxa_conveniencia) > 0 && (
              <>
                <p>Serviço: {brl(a.preco_servico)}</p>
                <p>Taxa de conveniência: {brl(a.taxa_conveniencia)}</p>
              </>
            )}
            <p className="total">Total: <strong>{brl(a.valor_total)}</strong></p>
          </>
        ) : (
          <>
            <p>Preço do serviço: {brl(a.preco_servico)}</p>
            <p className="total">Você recebe: <strong>{brl(a.valor_repasse)}</strong></p>
          </>
        )}
        {pagamentos?.map((p, i) => (
          <p key={i} className="fraco">
            {p.tipo === 'cobranca' && `Pago com ${METODO[p.metodo]} em ${quando(p.criado_em)}.`}
            {p.tipo === 'estorno' && `${brl(p.valor)} devolvidos em ${quando(p.criado_em)}.`}
            {p.tipo === 'repasse' && `Repasse de ${brl(p.valor)} em ${quando(p.criado_em)}.`}
          </p>
        ))}
      </div>

      <DiaDoAtendimento
        agendamento={{
          id: a.id, status: a.status, inicio: a.inicio, fim: a.fim,
          chegada_em: a.chegada_em, saida_em: a.saida_em,
        }}
        visao={visao}
        avaliacao={avaliacao}
        ocorrencia={ocorrencias?.[0]}
      />

      <AcoesAgendamento
        agendamento={{
          id: a.id, status: a.status, inicio: a.inicio, criado_em: a.criado_em,
          valor_total: a.valor_total, profissional_id: a.profissional_id,
        }}
        visao={visao}
        foiPago={pagamentos?.some((p) => p.tipo === 'cobranca')}
      />
    </div>
  )
}
