import {
  Activity, Brush, Dog, Droplets, Eye, Flower2, Footprints, Hammer, Hand, HeartHandshake,
  PaintRoller, Palette, Scissors, Sparkles, SprayCan, Wind, Wrench, Zap,
} from 'lucide-react'

// Ícone e descrição curta de cada serviço do catálogo
const MAPA = {
  'Manicure': { Icone: Hand, curta: 'Mãos' },
  'Pedicure': { Icone: Footprints, curta: 'Pés' },
  'Manicure e pedicure': { Icone: Sparkles, curta: 'Mãos e pés' },
  'Esmaltação simples': { Icone: Droplets, curta: 'Só esmalte' },
  'Corte masculino': { Icone: Scissors, curta: 'Tesoura ou máquina' },
  'Barba': { Icone: Scissors, curta: 'Aparar e alinhar' },
  'Corte e barba': { Icone: Scissors, curta: 'Cabelo e barba' },
  'Corte feminino': { Icone: Scissors, curta: 'Corte e finalização' },
  'Escova': { Icone: Wind, curta: 'Lavar e escovar' },
  'Eletricista': { Icone: Zap, curta: 'Tomadas e consertos' },
  'Encanador': { Icone: Wrench, curta: 'Vazamentos e canos' },
  'Pintor': { Icone: PaintRoller, curta: 'Paredes e portas' },
  'Pequenos reparos': { Icone: Hammer, curta: 'Consertos rápidos' },
  'Cuidador de idosos': { Icone: HeartHandshake, curta: 'Companhia e apoio' },
  'Diarista': { Icone: SprayCan, curta: 'Limpeza da casa' },
  'Passeio com cachorro': { Icone: Dog, curta: 'Passeio no bairro' },
  'Fisioterapia': { Icone: Activity, curta: 'Sessão em casa' },
  // Saíram do catálogo, mas ainda aparecem no histórico
  'Hidratação capilar': { Icone: Droplets, curta: 'Tratamento' },
  'Coloração': { Icone: Palette, curta: 'Tintura e raiz' },
  'Penteado': { Icone: Flower2, curta: 'Ocasiões especiais' },
  'Design de sobrancelha': { Icone: Eye, curta: 'Pinça ou linha' },
  'Maquiagem': { Icone: Brush, curta: 'Para eventos' },
}

export function infoServico(nome) {
  return MAPA[nome] ?? { Icone: Sparkles, curta: '' }
}
