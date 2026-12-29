import { useState } from 'react'
import { CORES } from '../lib/categorias'
import { maiuscula, moeda, moedaCurta, nomeMes } from '../lib/dinheiro'

// Rosca dos gastos. Mostra as 5 maiores categorias e junta o resto em "Outras".
export function Rosca({ partes, total }) {
  const [foco, setFoco] = useState(null)
  const maiores = partes.slice(0, 5)
  const resto = partes.slice(5).reduce((s, p) => s + p.valor, 0)
  const fatias = resto ? [...maiores, { id: 'resto', nome: 'Outras', valor: resto, cor: 'cinza' }] : maiores
  const R = 78
  const volta = 2 * Math.PI * R
  const folga = fatias.length > 1 ? 3 : 0
  let inicio = 0
  const atual = fatias.find((f) => f.id === foco)
  return (
    <div className="relative mx-auto aspect-square w-full max-w-56">
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" role="img" aria-label={`Gastos do mês: ${moeda(total)}. ${fatias.map((f) => `${f.nome} ${moeda(f.valor)}`).join(', ')}`}>
        {fatias.map((f) => {
          const tam = (f.valor / total) * volta
          const traco = (
            <circle key={f.id} cx="100" cy="100" r={R} fill="none" stroke={CORES[f.cor] || CORES.cinza} strokeWidth={foco === f.id ? 27 : 22} strokeDasharray={`${Math.max(1, tam - folga)} ${volta}`} strokeDashoffset={-inicio}
              className="cursor-pointer transition-[stroke-width] duration-150" onPointerEnter={(e) => e.pointerType === 'mouse' && setFoco(f.id)} onPointerLeave={(e) => e.pointerType === 'mouse' && setFoco(null)} onClick={() => setFoco(foco === f.id ? null : f.id)} />
          )
          inicio += tam
          return traco
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center px-12 text-center">
        <span className="text-sm leading-tight text-fraco">{atual ? atual.nome : 'Gastos'}</span>
        <span className="text-xl font-semibold tracking-tight">{moeda(atual ? atual.valor : total)}</span>
        {atual && <span className="text-sm text-fraco">{Math.round((atual.valor / total) * 100)}%</span>}
      </div>
    </div>
  )
}

// Entrou e gastou, mês a mês. Tocar em um mês abre aquele mês.
export function SeisMeses({ meses, mes, aoEscolher }) {
  const [foco, setFoco] = useState(null)
  const maior = Math.max(1, ...meses.flatMap((m) => [m.entrou, m.gastou]))
  const passo = [10000, 25000, 50000, 100000, 200000, 250000, 500000, 1000000, 2000000, 5000000, 10000000].find((p) => maior / p <= 3) || maior
  const topo = Math.ceil(maior / passo) * passo
  const linhas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo)
  const visto = meses.find((m) => m.mes === (foco || mes)) || meses.at(-1)
  return (
    <div>
      <div className="mb-9 flex flex-wrap items-end gap-x-5 gap-y-2 text-sm">
        <span className="flex-1 text-base font-medium">{maiuscula(nomeMes(visto.mes))}</span>
        {[['Entrou', visto.entrou, 'entrou'], ['Gastos', visto.gastou, 'gastos']].map(([t, v, c]) => (
          <span key={t} className="grid">
            <span className="flex items-center gap-1.5 text-fraco"><i className="size-2.5 rounded-full" style={{ background: `var(--grafico-${c})` }} />{t}</span>
            <b className="text-base font-semibold">{moeda(v)}</b>
          </span>
        ))}
      </div>
      <div className="relative h-44">
        {linhas.map((v) => (
          <div key={v} className="absolute inset-x-0 border-t border-linha" style={{ bottom: `${(v / topo) * 100}%` }}>
            {v > 0 && <span className="absolute -top-5 right-0 text-[13px] text-fraco">{moedaCurta(v)}</span>}
          </div>
        ))}
        <div className="absolute inset-0 grid grid-cols-6 pr-14">
          {meses.map((m) => (
            <button key={m.mes} type="button" onClick={() => aoEscolher(m.mes)} onPointerEnter={(e) => e.pointerType === 'mouse' && setFoco(m.mes)} onPointerLeave={() => setFoco(null)}
              aria-label={`${nomeMes(m.mes)}: entrou ${moeda(m.entrou)}, gastos ${moeda(m.gastou)}`} className={`flex h-full items-end justify-center gap-0.5 rounded-xl transition-opacity ${m.mes === visto.mes ? '' : 'opacity-50'}`}>
              <i className="w-3 rounded-t-[4px] sm:w-4" style={{ height: `${(m.entrou / topo) * 100}%`, background: 'var(--grafico-entrou)' }} />
              <i className="w-3 rounded-t-[4px] sm:w-4" style={{ height: `${(m.gastou / topo) * 100}%`, background: 'var(--grafico-gastos)' }} />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-6 pr-14 text-center text-sm">
        {meses.map((m) => <span key={m.mes} className={m.mes === mes ? 'font-semibold' : 'text-fraco'}>{nomeMes(m.mes).slice(0, 3)}</span>)}
      </div>
    </div>
  )
}
