import { Star } from 'lucide-react'
import { usuarioAtual } from '@/lib/usuario'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import { formatarTelefone } from '@/lib/formatos'
import { dataHora } from '@/lib/equipe'
import AcoesProfissional from './AcoesProfissional'

export const metadata = { title: 'Profissionais parceiras | Vem Até Mim' }

export default async function PaginaProfissionais() {
  const { supabase } = await usuarioAtual()
  const agora = new Date().toISOString()
  const [{ data: profs }, { data: servicos }, { data: ags }, { data: avs }, { data: ocs }] = await Promise.all([
    supabase.from('profissionais').select('id, bloqueado, motivo_bloqueio, bloqueado_em, bairros_atendidos, criado_em, perfis(nome, telefone, bairro)'),
    supabase.from('profissional_servicos').select('profissional_id, situacao, ativo'),
    supabase.from('agendamentos').select('profissional_id, status, inicio'),
    supabase.from('avaliacoes').select('nota, agendamentos(profissional_id)'),
    supabase.from('ocorrencias').select('tipo, decisao, agendamentos(profissional_id)'),
  ])

  // Junta os números de cada profissional
  const lista = (profs ?? []).map((p) => {
    const meusServicos = (servicos ?? []).filter((s) => s.profissional_id === p.id && s.ativo && s.situacao === 'aprovado').length
    const meusAgs = (ags ?? []).filter((a) => a.profissional_id === p.id)
    const notas = (avs ?? []).filter((v) => v.agendamentos?.profissional_id === p.id).map((v) => v.nota)
    const reclamacoes = (ocs ?? []).filter((o) =>
      o.agendamentos?.profissional_id === p.id && o.tipo !== 'cliente_ausente' && o.decisao !== 'sem_estorno').length
    return {
      ...p,
      nome: p.perfis?.nome ?? 'Sem nome',
      servicos: meusServicos,
      concluidos: meusAgs.filter((a) => a.status === 'concluido').length,
      futuros: meusAgs.filter((a) => a.inicio >= agora && ['confirmado', 'aguardando_pagamento'].includes(a.status)).length,
      nota: notas.length ? (notas.reduce((t, n) => t + n, 0) / notas.length).toFixed(1).replace('.', ',') : null,
      avaliacoes: notas.length,
      reclamacoes,
      naBusca: !p.bloqueado && meusServicos > 0 && (p.bairros_atendidos?.length ?? 0) > 0,
    }
  }).sort((a, b) => Number(a.bloqueado) - Number(b.bloqueado) || b.reclamacoes - a.reclamacoes || a.nome.localeCompare(b.nome))

  return (
    <div className="pagina-branca formulario">
      <CabecalhoBranco titulo="Profissionais parceiras" voltar="/conta/equipe" rotuloVoltar="Voltar para os números" />
      <p className="fraco">
        Reclamações contam os casos em que a equipe deu razão ao cliente, total ou parcialmente.
      </p>

      {!lista.length ? (
        <div className="vazio"><p>Nenhuma profissional cadastrada ainda.</p></div>
      ) : (
        <ul className="lista lista-larga">
          {lista.map((p) => (
            <li key={p.id} className="item">
              <div className="prof-topo">
                <span className="prof-foto" aria-hidden="true">{p.nome.charAt(0)}</span>
                <div>
                  <h2 className="h3">{p.nome}</h2>
                  <span className={`chip-status ${p.bloqueado ? 'neutro' : p.naBusca ? 'ok' : 'alerta'}`}>
                    {p.bloqueado ? 'Suspensa' : p.naBusca ? 'Aparece na busca' : 'Cadastro incompleto'}
                  </span>
                  <p className="prof-info" style={{ marginTop: '0.3rem' }}>
                    {p.perfis?.telefone ? formatarTelefone(p.perfis.telefone) : 'Sem telefone'}
                    {p.perfis?.bairro ? `, mora no ${p.perfis.bairro}` : ''}
                  </p>
                </div>
              </div>
              <ul className="numeros-prof">
                <li>
                  <strong>{p.nota ? <><Star size={16} aria-hidden="true" className="estrela" /> {p.nota}</> : '–'}</strong>
                  <span>{p.avaliacoes} {p.avaliacoes === 1 ? 'avaliação' : 'avaliações'}</span>
                </li>
                <li><strong>{p.concluidos}</strong><span>concluídos</span></li>
                <li className={p.reclamacoes > 0 ? 'atencao' : ''}><strong>{p.reclamacoes}</strong><span>{p.reclamacoes === 1 ? 'reclamação' : 'reclamações'}</span></li>
                <li><strong>{p.servicos}</strong><span>serviços ativos</span></li>
              </ul>
              {p.bairros_atendidos?.length > 0 && <p className="fraco">Atende: {p.bairros_atendidos.join(', ')}</p>}
              {p.bloqueado && (
                <p className="motivo"><strong>Suspensa em {dataHora(p.bloqueado_em)}.</strong> Motivo: {p.motivo_bloqueio}</p>
              )}
              <AcoesProfissional id={p.id} nome={p.nome} bloqueado={p.bloqueado} futuros={p.futuros} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
