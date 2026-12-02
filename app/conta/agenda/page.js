import Link from 'next/link'
import { criarClienteServidor } from '@/lib/supabase/server'
import CabecalhoBranco from '@/components/CabecalhoBranco'
import CartaoAgendamento from '@/components/CartaoAgendamento'
import { CAMPOS_AGENDAMENTO } from '@/lib/agendamentos'

export const metadata = { title: 'Agenda | Vem Até Mim' }

// Filtros da agenda. "Agendados" é tudo o que ainda não terminou.
const FILTROS = [
  { valor: 'tudo', nome: 'Tudo', status: null },
  { valor: 'agendados', nome: 'Agendados', status: ['aguardando_pagamento', 'confirmado', 'em_atendimento', 'aguardando_confirmacao', 'em_analise'] },
  { valor: 'concluidos', nome: 'Concluídos', status: ['concluido'] },
  { valor: 'cancelados', nome: 'Cancelados', status: ['cancelado'] },
]

const VAZIO = {
  tudo: 'Você ainda não tem atendimentos.',
  agendados: 'Nenhum atendimento agendado.',
  concluidos: 'Nenhum atendimento concluído ainda.',
  cancelados: 'Nenhum atendimento cancelado.',
}

export default async function PaginaAgenda({ searchParams }) {
  const { filtro: escolhido } = await searchParams
  const filtro = FILTROS.find((f) => f.valor === escolhido) ?? FILTROS[0]

  const supabase = await criarClienteServidor()
  const { data: { user } } = await supabase.auth.getUser()
  await supabase.rpc('liberar_reservas_vencidas')
  const agora = new Date().toISOString()
  const visao = (a) => (a.profissional_id === user.id ? 'profissional' : 'cliente')

  const { data } = await supabase.from('agendamentos').select(CAMPOS_AGENDAMENTO)
    .or(`cliente_id.eq.${user.id},profissional_id.eq.${user.id}`)
    .order('inicio', { ascending: false }).limit(200)
  const todos = data ?? []

  const contar = (f) => (f.status ? todos.filter((a) => f.status.includes(a.status)).length : todos.length)
  const lista = filtro.status ? todos.filter((a) => filtro.status.includes(a.status)) : todos
  const cartoes = (itens) => (
    <ul className="lista-agendamentos">{itens.map((a) => <CartaoAgendamento key={a.id} a={a} visao={visao(a)} />)}</ul>
  )

  // Em "Tudo", separa o que vem pela frente (do mais perto ao mais longe) do que já passou
  const proximos = lista.filter((a) => a.fim >= agora).sort((x, y) => x.inicio.localeCompare(y.inicio))
  const anteriores = lista.filter((a) => a.fim < agora)

  return (
    <div className="pagina-branca">
      <CabecalhoBranco titulo="Minha agenda" />

      <nav className="chips quebra" aria-label="Filtrar atendimentos">
        {FILTROS.map((f) => (
          <Link key={f.valor} href={f.valor === 'tudo' ? '/conta/agenda' : `/conta/agenda?filtro=${f.valor}`}
            aria-current={f.valor === filtro.valor ? 'page' : undefined} className="chip-link">
            {f.nome} <span className="chip-contagem">{contar(f)}</span>
          </Link>
        ))}
      </nav>

      {lista.length === 0 ? (
        <div className="vazio">
          <p>{VAZIO[filtro.valor]}</p>
          {filtro.valor !== 'cancelados' && <Link href="/buscar" className="botao">Buscar profissionais</Link>}
        </div>
      ) : filtro.valor === 'agendados' ? (
        cartoes(proximos.concat(anteriores))
      ) : filtro.valor === 'tudo' ? (
        <>
          <h2>Próximos</h2>
          {proximos.length ? cartoes(proximos) : <p className="fraco">Nenhum atendimento marcado.</p>}
          {anteriores.length > 0 && (<><h2>Anteriores</h2>{cartoes(anteriores)}</>)}
        </>
      ) : (
        cartoes(lista)
      )}
    </div>
  )
}
