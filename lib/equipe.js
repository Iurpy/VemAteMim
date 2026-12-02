// Funções e textos da área da equipe

const fuso = 'America/Fortaleza'

// Premissas do estudo de viabilidade do projeto
export const PREMISSAS = { custoPorAtendimento: 2, custosFixosMes: 650, comissao: 0.15 }

export const PERIODOS = [
  { valor: 'mes', nome: 'Este mês' },
  { valor: '30', nome: 'Últimos 30 dias' },
  { valor: 'tudo', nome: 'Desde o início' },
]

// Converte a escolha de período em datas de início e fim (ou nulas = tudo)
export function intervaloDoPeriodo(periodo) {
  const agora = new Date()
  if (periodo === 'tudo') return { de: null, ate: null }
  if (periodo === '30') {
    const de = new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000)
    return { de: de.toISOString(), ate: new Date(agora.getTime() + 24 * 60 * 60 * 1000).toISOString() }
  }
  // Este mês, no horário de Fortaleza
  const [ano, mes] = agora.toLocaleDateString('en-CA', { timeZone: fuso }).split('-').map(Number)
  const de = `${ano}-${String(mes).padStart(2, '0')}-01T00:00:00-03:00`
  const proxAno = mes === 12 ? ano + 1 : ano
  const proxMes = mes === 12 ? 1 : mes + 1
  const ate = `${proxAno}-${String(proxMes).padStart(2, '0')}-01T00:00:00-03:00`
  return { de, ate }
}

export const dataHora = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: fuso }) : ''

export const DECISOES = {
  estorno_total: 'Devolver tudo ao cliente',
  estorno_parcial: 'Devolver uma parte',
  sem_estorno: 'Não devolver (a profissional recebe)',
}

export const TIPOS_OCORRENCIA = {
  profissional_nao_veio: 'Cliente diz que a profissional não veio',
  cliente_ausente: 'Ninguém atendeu no endereço',
  outro: 'Outro problema',
}

// Link para ver um ponto no mapa (OpenStreetMap, sem precisar de chave)
export const linkMapa = (lat, lng) =>
  lat != null && lng != null ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}` : null
