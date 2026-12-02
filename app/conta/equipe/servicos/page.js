import { usuarioAtual } from '@/lib/usuario'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import { brl, textoDuracao } from '@/lib/profissional'
import { dataHora } from '@/lib/equipe'
import RevisarServico from './RevisarServico'

export const metadata = { title: 'Serviços para revisar | Vem Até Mim' }

export default async function PaginaRevisarServicos() {
  const { supabase } = await usuarioAtual()
  const [{ data: pendentes }, { data: categorias }, { data: recentes }] = await Promise.all([
    supabase.from('profissional_servicos')
      .select('profissional_id, servico_id, titulo, descricao, preco, duracao_min, criado_em, profissionais(bairros_atendidos, perfis(nome, telefone))')
      .eq('situacao', 'pendente').order('criado_em'),
    supabase.from('servicos').select('id, nome').eq('exige_revisao', false).eq('ativo', true).order('nome'),
    supabase.from('profissional_servicos')
      .select('servico_id, titulo, situacao, motivo_recusa, revisado_em, servicos(nome), profissionais(perfis(nome))')
      .not('revisado_em', 'is', null).order('revisado_em', { ascending: false }).limit(10),
  ])

  return (
    <div className="pagina-branca formulario">
      <CabecalhoBranco titulo="Serviços para revisar" voltar="/conta/equipe" rotuloVoltar="Voltar para os números" />
      <p className="fraco">
        Serviços que as profissionais cadastraram como &quot;Outro serviço&quot;. Serviços de saúde que não
        estão na lista, como enfermagem, ficam fora do piloto.
      </p>

      {!pendentes?.length ? (
        <div className="vazio"><p>Nenhum serviço esperando revisão.</p></div>
      ) : (
        <ul className="lista lista-larga">
          {pendentes.map((s) => (
            <li key={`${s.profissional_id}-${s.servico_id}`} className="item">
              <h2 className="h3">{s.titulo}</h2>
              <p>{s.descricao}</p>
              <p className="fraco">
                {brl(s.preco)}, {textoDuracao(s.duracao_min)}. Por {s.profissionais?.perfis?.nome}
                {s.profissionais?.bairros_atendidos?.length ? `, que atende ${s.profissionais.bairros_atendidos.join(', ')}` : ''}.
                Enviado em {dataHora(s.criado_em)}.
              </p>
              <RevisarServico
                profissionalId={s.profissional_id}
                servicoId={s.servico_id}
                titulo={s.titulo}
                categorias={categorias ?? []}
              />
            </li>
          ))}
        </ul>
      )}

      {recentes?.length > 0 && (
        <>
          <h2>Revisados recentemente</h2>
          <ul className="lista-simples">
            {recentes.map((r, i) => (
              <li key={i}>
                <strong>{r.titulo || r.servicos?.nome}</strong>, de {r.profissionais?.perfis?.nome}.{' '}
                {r.situacao === 'aprovado'
                  ? `Aprovado como ${r.servicos?.nome}.`
                  : `Recusado. ${(r.motivo_recusa || '').replace(/[.\s]+$/, '')}.`}
                <span className="fraco"> Revisado em {dataHora(r.revisado_em)}.</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
