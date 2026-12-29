import {
  Baby, BookOpen, Briefcase, Car, Coins, Dumbbell, Fuel, Gamepad2, Gift, GraduationCap, HandCoins, HeartPulse, House, Lightbulb,
  Music, Package, PawPrint, PiggyBank, Plane, Shirt, ShoppingCart, Smartphone, Tv, Utensils, Wallet, Wrench,
} from 'lucide-react'

export const ICONES = {
  casa: House, mercado: ShoppingCart, luz: Lightbulb, carro: Car, comida: Utensils, saude: HeartPulse, escola: GraduationCap,
  jogo: Gamepad2, tv: Tv, roupa: Shirt, divida: HandCoins, pacote: Package, carteira: Wallet, ferramenta: Wrench, moedas: Coins,
  cofre: PiggyBank, pet: PawPrint, viagem: Plane, presente: Gift, treino: Dumbbell, celular: Smartphone, combustivel: Fuel,
  bebe: Baby, musica: Music, trabalho: Briefcase, livro: BookOpen,
}

export const CORES = {
  azul: '#2f84e6', laranja: '#ee6c2b', agua: '#00a98c', amarelo: '#cf8c08', rosa: '#e5659a', verde: '#0f9d27',
  violeta: '#7a62e6', vermelho: '#e64c4d', petroleo: '#0e7c93', marrom: '#a5692f', vinho: '#b0355f', cinza: '#7d8696',
}

// Categorias que já vêm prontas. O que a pessoa muda fica salvo por cima, com o mesmo id.
const PRONTAS = [
  ['c-moradia', 'Moradia', 'out', 'casa', 'azul'],
  ['c-mercado', 'Mercado', 'out', 'mercado', 'laranja'],
  ['c-contas', 'Luz, água e internet', 'out', 'luz', 'amarelo'],
  ['c-transporte', 'Transporte', 'out', 'carro', 'agua'],
  ['c-lanche', 'Restaurante e lanche', 'out', 'comida', 'vermelho'],
  ['c-saude', 'Saúde', 'out', 'saude', 'rosa'],
  ['c-educacao', 'Educação', 'out', 'escola', 'violeta'],
  ['c-lazer', 'Lazer', 'out', 'jogo', 'verde'],
  ['c-assinaturas', 'Assinaturas', 'out', 'tv', 'petroleo'],
  ['c-roupas', 'Roupas', 'out', 'roupa', 'vinho'],
  ['c-dividas', 'Dívidas', 'out', 'divida', 'marrom'],
  ['c-outros', 'Outros gastos', 'out', 'pacote', 'cinza'],
  ['c-salario', 'Salário', 'in', 'carteira', 'verde'],
  ['c-servicos', 'Serviços prestados', 'in', 'ferramenta', 'petroleo'],
  ['c-outras', 'Outras receitas', 'in', 'moedas', 'agua'],
]

export function lerCategorias(itens) {
  const cats = {}
  for (const [id, name, type, icone, cor] of PRONTAS) cats[id] = { id, name, type, icone, cor, limit: 0, off: false }
  for (const id in itens) {
    const d = itens[id]
    if (d.kind !== 'cat') continue
    const base = cats[id] || { icone: d.type === 'in' ? 'moedas' : 'pacote', cor: 'cinza' }
    cats[id] = { ...base, id, name: d.name, type: d.type, limit: d.limit || 0, off: !!d.off, icone: d.icone || base.icone, cor: d.cor || base.cor }
  }
  return cats
}
export const SEM_CATEGORIA = { id: '', name: 'Sem categoria', type: 'out', icone: 'pacote', cor: 'cinza', limit: 0 }
