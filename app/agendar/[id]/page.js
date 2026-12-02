import { redirect } from 'next/navigation'
import { usuarioAtual } from '@/lib/usuario'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import NavInferior from '@/components/NavInferior'
import FluxoAgendamento from './FluxoAgendamento'

export const metadata = { title: 'Agendar | Vem Até Mim' }

export default async function PaginaAgendar({ params }) {
  const { id } = await params
  const { supabase, user, tipo } = await usuarioAtual()
  if (!user) redirect(`/entrar?voltar=/agendar/${id}`)

  const [{ data: ofertas }, { data: perfil }, { data: familiares }, { data: pendentes }] = await Promise.all([
    supabase.from('vitrine').select('*').eq('profissional_id', id).order('preco'),
    supabase.from('perfis').select('nome, cep, logradouro, numero, complemento, bairro, cidade, uf').eq('id', user.id).single(),
    supabase.from('familiares').select('id, nome, parentesco, logradouro, numero, bairro, cidade, uf').order('nome'),
    supabase.from('agendamentos').select('id').eq('cliente_id', user.id).eq('status', 'aguardando_confirmacao').limit(1),
  ])

  const nome = ofertas?.[0]?.profissional

  return (
    <div className="com-nav">
      <div className="pagina-branca formulario">
        <CabecalhoBranco titulo={nome ? `Agendar com ${nome}` : 'Agendar'} voltar="/buscar" rotuloVoltar="Voltar para a busca" />

        {!ofertas?.length ? (
          <div className="vazio"><p>Essa profissional não está disponível no momento.</p></div>
        ) : pendentes?.length ? (
          <div className="aviso info">
            <p>
              <strong>Antes de marcar outro atendimento</strong>, confirme se o último aconteceu.
            </p>
            <p><a href={`/conta/agenda/${pendentes[0].id}`}>Ir para o atendimento</a></p>
          </div>
        ) : id === user.id ? (
          <div className="vazio"><p>Esse é o seu próprio perfil de profissional.</p></div>
        ) : (
          <FluxoAgendamento
            profissionalId={id}
            ofertas={ofertas}
            perfil={perfil}
            familiares={familiares ?? []}
          />
        )}
      </div>
      <NavInferior tipo={tipo} />
    </div>
  )
}
