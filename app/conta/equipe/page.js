import Link from 'next/link'
import { ChevronRight, ClipboardCheck, ShieldAlert } from 'lucide-react'
import { usuarioAtual } from '@/lib/usuario'
import TopoAzul from '@/components/TopoAzul'
import BotaoLeitura from '@/components/BotaoLeitura'
import { brl } from '@/lib/profissional'
import { PERIODOS, PREMISSAS, intervaloDoPeriodo } from '@/lib/equipe'

export const metadata = { title: 'Números do piloto | Vem Até Mim' }

const num = (v) => Number(v ?? 0)

export default async function PainelEquipe({ searchParams }) {
  const { periodo: escolhido } = await searchParams
  const periodo = PERIODOS.some((p) => p.valor === escolhido) ? escolhido : 'mes'
  const { supabase } = await usuarioAtual()

  await supabase.rpc('liberar_reservas_vencidas')
  const { de, ate } = intervaloDoPeriodo(periodo)
  const { data: n, error } = await supabase.rpc('painel_numeros', { p_de: de, p_ate: ate })

  if (error || !n) {
    return (
      <div className="pagina-branca">
        <h1>Números do piloto</h1>
        <div className="aviso erro" role="alert">
          <p>Não foi possível carregar os números. Confira se o arquivo v2_07_area_da_equipe.sql foi rodado no Supabase.</p>
        </div>
      </div>
    )
  }

  // Comparação com o estudo: quantos atendimentos pagam os custos fixos do mês
  const ticket = num(n.ticket_medio) || 60
  const margem = ticket * PREMISSAS.comissao - PREMISSAS.custoPorAtendimento
  const equilibrio = margem > 0 ? Math.ceil(PREMISSAS.custosFixosMes / margem) : null
  const custoVariavel = num(n.concluidos) * PREMISSAS.custoPorAtendimento
  const resultadoMes = num(n.receita_plataforma) - custoVariavel - PREMISSAS.custosFixosMes
  const progresso = equilibrio ? Math.min(100, Math.round((num(n.concluidos) / equilibrio) * 100)) : 0
  const maiorServico = Math.max(1, ...n.por_servico.map((s) => s.atendimentos))

  return (
    <>
      <TopoAzul>
        <div className="topo-linha">
          <div>
            <span className="saudacao-pequena">Área da equipe</span>
            <h1 style={{ margin: 0 }}>Números do piloto</h1>
          </div>
          <BotaoLeitura />
        </div>
        <nav className="periodos" aria-label="Período">
          {PERIODOS.map((p) => (
            <Link key={p.valor} href={`/conta/equipe?periodo=${p.valor}`} aria-current={p.valor === periodo ? 'page' : undefined}>
              {p.nome}
            </Link>
          ))}
        </nav>
      </TopoAzul>

      <div className="folha painel">
        {(num(n.servicos_pendentes) > 0 || num(n.em_analise) > 0) && (
          <ul className="pendencias">
            {num(n.em_analise) > 0 && (
              <li>
                <Link href="/conta/equipe/ocorrencias" className="cartao-link alerta">
                  <span className="tile-icone" aria-hidden="true"><ShieldAlert size={24} /></span>
                  <span className="cartao-link-texto">
                    <strong>{n.em_analise} {num(n.em_analise) === 1 ? 'caso' : 'casos'} para decidir</strong>
                    <span>O dinheiro fica parado até a decisão</span>
                  </span>
                  <ChevronRight size={22} aria-hidden="true" className="cartao-link-seta" />
                </Link>
              </li>
            )}
            {num(n.servicos_pendentes) > 0 && (
              <li>
                <Link href="/conta/equipe/servicos" className="cartao-link alerta">
                  <span className="tile-icone" aria-hidden="true"><ClipboardCheck size={24} /></span>
                  <span className="cartao-link-texto">
                    <strong>{n.servicos_pendentes} {num(n.servicos_pendentes) === 1 ? 'serviço' : 'serviços'} para revisar</strong>
                    <span>Só aparecem na busca depois da revisão</span>
                  </span>
                  <ChevronRight size={22} aria-hidden="true" className="cartao-link-seta" />
                </Link>
              </li>
            )}
          </ul>
        )}

        <h2>Atendimentos</h2>
        <ul className="kpis">
          <li><span>Concluídos</span><strong>{n.concluidos}</strong></li>
          <li><span>Marcados</span><strong>{n.marcados}</strong></li>
          <li><span>Cancelados depois de pagos</span><strong>{n.cancelados}</strong></li>
          <li><span>Reservas não pagas</span><strong>{n.reservas_expiradas}</strong></li>
        </ul>

        <h2>Dinheiro (demonstração)</h2>
        <div className="kpi-destaque">
          <span>Receita da plataforma</span>
          <strong>{brl(n.receita_plataforma)}</strong>
          <p className="fraco">O que ficou com a plataforma nos atendimentos já resolvidos, depois dos repasses e devoluções.</p>
        </div>
        <ul className="kpis dinheiro">
          <li><span>Pago pelos clientes</span><strong>{brl(n.pago_pelos_clientes)}</strong></li>
          <li><span>Repassado às profissionais</span><strong>{brl(n.repassado)}</strong></li>
          <li><span>Devolvido aos clientes</span><strong>{brl(n.devolvido)}</strong></li>
          <li><span>Guardado (atendimentos em andamento)</span><strong>{brl(n.guardado)}</strong></li>
        </ul>

        {periodo === 'mes' && equilibrio && (
          <section className="estudo" aria-labelledby="titulo-estudo">
            <h2 id="titulo-estudo">Comparando com o estudo</h2>
            <p className="fraco">
              Com o preço médio de {brl(ticket)}, cada atendimento deixa {brl(margem)} depois do custo de {brl(PREMISSAS.custoPorAtendimento)}.
              Para pagar os {brl(PREMISSAS.custosFixosMes)} de custos fixos do mês, são precisos {equilibrio} atendimentos.
            </p>
            <div className="medidor">
              <div className="medidor-topo">
                <span>Atendimentos concluídos no mês</span>
                <strong>{n.concluidos} de {equilibrio}</strong>
              </div>
              <div className="medidor-trilho" role="img" aria-label={`${n.concluidos} de ${equilibrio} atendimentos, ${progresso}% do ponto de equilíbrio`}>
                <div className="medidor-barra" style={{ width: `${progresso}%` }} />
              </div>
            </div>
            <dl className="resumo">
              <div><dt>Receita</dt><dd>{brl(n.receita_plataforma)}</dd></div>
              <div><dt>Custo por atendimento</dt><dd>− {brl(custoVariavel)}</dd></div>
              <div><dt>Custos fixos</dt><dd>− {brl(PREMISSAS.custosFixosMes)}</dd></div>
              <div><dt>Resultado do mês</dt><dd className={resultadoMes < 0 ? 'negativo' : ''}>{brl(resultadoMes)}</dd></div>
            </dl>
          </section>
        )}

        <h2>Serviços mais feitos</h2>
        {n.por_servico.length === 0 ? (
          <p className="fraco">Nenhum atendimento concluído neste período.</p>
        ) : (
          <ul className="barras">
            {n.por_servico.map((s) => (
              <li key={s.servico}>
                <span className="barra-nome">{s.servico}</span>
                <span className="barra-trilho" aria-hidden="true">
                  <span className="barra-valor" style={{ width: `${(s.atendimentos / maiorServico) * 100}%` }} />
                </span>
                <strong>{s.atendimentos}</strong>
              </li>
            ))}
          </ul>
        )}

        <h2>Qualidade e base</h2>
        <ul className="kpis">
          <li><span>Nota média</span><strong>{n.nota_media ? `${String(n.nota_media).replace('.', ',')} ★` : '–'}</strong><small>{n.avaliacoes} {num(n.avaliacoes) === 1 ? 'avaliação' : 'avaliações'}</small></li>
          <li><span>Profissionais na busca</span><strong>{n.profissionais_ativas}</strong>{num(n.profissionais_suspensas) > 0 && <small>{n.profissionais_suspensas} suspensas</small>}</li>
          <li><span>Clientes cadastrados</span><strong>{n.clientes}</strong></li>
        </ul>
      </div>
    </>
  )
}
