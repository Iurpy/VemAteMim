import { MapPin } from 'lucide-react'
import { usuarioAtual } from '@/lib/usuario'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import { brl } from '@/lib/profissional'
import { formatarTelefone } from '@/lib/formatos'
import { dataHoraLonga } from '@/lib/agendamentos'
import { DECISOES, TIPOS_OCORRENCIA, dataHora, linkMapa } from '@/lib/equipe'
import DecidirOcorrencia from './DecidirOcorrencia'

export const metadata = { title: 'Casos para decidir | Vem Até Mim' }

const CAMPOS = `id, tipo, descricao, situacao, decisao, observacao_equipe, criado_em, resolvida_em,
  agendamentos(id, inicio, fim, status, nome_atendido, logradouro, numero, bairro, cidade, uf,
    chegada_em, chegada_lat, chegada_lng, saida_em, cliente_ausente_em, ausente_lat, ausente_lng,
    valor_total, valor_repasse, servicos(nome), profissionais(perfis(nome, telefone)),
    cliente:perfis!agendamentos_cliente_id_fkey(nome, telefone))`

function Registro({ rotulo, quando, lat, lng }) {
  if (!quando) return <div><dt>{rotulo}</dt><dd>Não registrada</dd></div>
  const mapa = linkMapa(lat, lng)
  return (
    <div>
      <dt>{rotulo}</dt>
      <dd>
        {dataHora(quando)}
        {mapa ? (
          <><br /><a href={mapa} target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> ver no mapa<span className="so-leitor"> (abre em outra aba)</span></a></>
        ) : ', sem localização'}
      </dd>
    </div>
  )
}

export default async function PaginaOcorrencias() {
  const { supabase } = await usuarioAtual()
  const [{ data: abertas }, { data: resolvidas }] = await Promise.all([
    supabase.from('ocorrencias').select(CAMPOS).neq('situacao', 'resolvida').order('criado_em'),
    supabase.from('ocorrencias').select(CAMPOS).eq('situacao', 'resolvida').order('resolvida_em', { ascending: false }).limit(15),
  ])

  return (
    <div className="pagina-branca formulario">
      <CabecalhoBranco titulo="Casos para decidir" voltar="/conta/equipe" rotuloVoltar="Voltar para os números" />
      <p className="fraco">
        Atendimentos em que o cliente e a profissional contam histórias diferentes. Antes de decidir,
        falem com os dois pelo telefone.
      </p>

      <h2>Esperando decisão</h2>
      {!abertas?.length ? (
        <div className="vazio"><p>Nenhum caso esperando decisão.</p></div>
      ) : (
        <ul className="lista lista-larga">
          {abertas.map((o) => {
            const a = o.agendamentos
            const prof = a.profissionais?.perfis
            return (
              <li key={o.id} className="item">
                <span className="chip-status alerta">{TIPOS_OCORRENCIA[o.tipo]}</span>
                <h3 style={{ marginTop: '0.5rem' }}>{a.servicos?.nome}, {dataHoraLonga(a.inicio)}</h3>
                {o.descricao && <p className="relato">&ldquo;{o.descricao}&rdquo;</p>}
                <dl className="resumo">
                  <div><dt>Cliente</dt><dd>{a.cliente?.nome}{a.cliente?.telefone && <><br /><span className="nowrap">{formatarTelefone(a.cliente.telefone)}</span></>}</dd></div>
                  <div><dt>Atendido</dt><dd>{a.nome_atendido}</dd></div>
                  <div><dt>Endereço</dt><dd>{a.logradouro}, {a.numero}, {a.bairro}, {a.cidade} - {a.uf}</dd></div>
                  <div><dt>Profissional</dt><dd>{prof?.nome}{prof?.telefone && <><br /><span className="nowrap">{formatarTelefone(prof.telefone)}</span></>}</dd></div>
                  <Registro rotulo="Chegada" quando={a.chegada_em} lat={a.chegada_lat} lng={a.chegada_lng} />
                  <div><dt>Fim</dt><dd>{a.saida_em ? dataHora(a.saida_em) : 'Não registrado'}</dd></div>
                  <div><dt>Valor pago</dt><dd>{brl(a.valor_total)} (a profissional receberia {brl(a.valor_repasse)})</dd></div>
                  <div><dt>Aberta em</dt><dd>{dataHora(o.criado_em)}</dd></div>
                </dl>
                <DecidirOcorrencia ocorrenciaId={o.id} valorPago={Number(a.valor_total)} />
              </li>
            )
          })}
        </ul>
      )}

      {resolvidas?.length > 0 && (
        <>
          <h2>Decididos recentemente</h2>
          <ul className="lista-simples">
            {resolvidas.map((o) => (
              <li key={o.id}>
                <strong>{o.agendamentos?.servicos?.nome}</strong> de {o.agendamentos?.cliente?.nome}, com {o.agendamentos?.profissionais?.perfis?.nome}.{' '}
                {DECISOES[o.decisao]}.
                {o.observacao_equipe ? ` ${o.observacao_equipe.replace(/[.\s]+$/, '')}.` : ''}
                <span className="fraco"> Decidido em {dataHora(o.resolvida_em)}.</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
