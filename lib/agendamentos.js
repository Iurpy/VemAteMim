// Textos e formatos usados nas listas de agendamento

export const STATUS = {
  aguardando_pagamento: { rotulo: 'Aguardando pagamento', classe: 'alerta' },
  confirmado: { rotulo: 'Confirmado', classe: 'ok' },
  em_atendimento: { rotulo: 'Em atendimento', classe: 'ok' },
  aguardando_confirmacao: { rotulo: 'Confirme o atendimento', classe: 'alerta' },
  concluido: { rotulo: 'Concluído', classe: 'neutro' },
  cancelado: { rotulo: 'Cancelado', classe: 'neutro' },
  em_analise: { rotulo: 'Em análise', classe: 'alerta' },
}

const fuso = 'America/Fortaleza'

export function diaSemanaCurto(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: fuso }).replace('.', '').toUpperCase()
}
export function diaDoMes(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', timeZone: fuso })
}
export function dataHoraLonga(iso) {
  return new Date(iso).toLocaleString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: fuso,
  })
}

export const CAMPOS_AGENDAMENTO =
  'id, inicio, status, criado_em, cliente_id, profissional_id, nome_atendido, bairro, servicos(nome), profissionais(perfis(nome))'

// Reserva não paga em 15 minutos já não vale, mesmo que o banco ainda não a tenha liberado
export const MINUTOS_PARA_PAGAR = 15
export const reservaVencida = (a) =>
  a.status === 'aguardando_pagamento' &&
  Date.now() - new Date(a.criado_em).getTime() > MINUTOS_PARA_PAGAR * 60 * 1000

export function horaCurta(iso) {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: fuso })
}
export function diaISO(iso) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: fuso }) // AAAA-MM-DD
}
export function hojeISO() {
  return new Date().toLocaleDateString('en-CA', { timeZone: fuso })
}
export function somarDias(isoDia, n) {
  const d = new Date(`${isoDia}T12:00:00-03:00`)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA', { timeZone: fuso })
}

// Mesmo critério do banco: "Jereissati" e "Jereissati I" contam como o mesmo bairro
const normalizar = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function atendeBairro(bairros, bairro) {
  const b = normalizar(bairro)
  return (bairros || []).some((x) => { const n = normalizar(x); return n === b || n.includes(b) || b.includes(n) })
}
