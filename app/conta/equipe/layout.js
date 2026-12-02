import { redirect } from 'next/navigation'
import { usuarioAtual } from '@/lib/usuario'

// Só contas da equipe (tipo admin) entram aqui
export default async function LayoutEquipe({ children }) {
  const { tipo } = await usuarioAtual()
  if (tipo !== 'admin') redirect('/conta')
  return children
}
