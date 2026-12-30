import { useEffect, useId, useRef } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import { centavos, semSimbolo } from '../lib/dinheiro'
import { CORES, ICONES } from '../lib/categorias'

const ESTILOS = {
  forte: 'bg-marca text-sobre-marca font-semibold hover:brightness-110',
  leve: 'bg-suave text-texto font-medium hover:brightness-95',
  borda: 'border border-campo text-texto font-medium hover:bg-suave',
  perigo: 'text-ruim font-medium hover:bg-suave',
}
export function Botao({ estilo = 'forte', className = '', type = 'button', ...p }) {
  return <button type={type} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-center leading-tight transition disabled:opacity-50 ${ESTILOS[estilo]} ${className}`} {...p} />
}

export const Cartao = ({ className = '', ...p }) => <section className={`rounded-3xl bg-cartao p-5 ${className}`} {...p} />

export function Titulo({ children, acao }) {
  return (
    <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
      {acao}
    </div>
  )
}
export const Atalho = ({ className = '', ...p }) => <button type="button" className={`-my-2 min-h-11 shrink-0 rounded-lg px-1 text-[15px] font-medium text-marca-texto hover:underline ${className}`} {...p} />

// Quadradinho com o ícone e a cor da categoria
export function Selo({ icone, cor, tamanho = 44 }) {
  const I = ICONES[icone] || ICONES.pacote
  const c = CORES[cor] || CORES.cinza
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl" style={{ width: tamanho, height: tamanho, color: `color-mix(in oklab, ${c} 86%, var(--texto))`, background: `color-mix(in oklab, ${c} 17%, var(--cartao))` }}>
      <I size={tamanho * 0.48} strokeWidth={2.1} aria-hidden="true" />
    </span>
  )
}

export function Folha({ titulo, aoFechar, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [])
  return (
    <dialog ref={ref} className="folha" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); aoFechar() }} onMouseDown={(e) => e.target === ref.current && aoFechar()}>
      <div className="sticky top-0 z-10 flex items-center justify-between bg-cartao py-3 pr-3 pl-5">
        <h2 id={id} className="text-xl font-semibold tracking-tight">{titulo}</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="grid size-11 place-items-center rounded-full hover:bg-suave"><X size={22} /></button>
      </div>
      <div className="grid gap-5 px-5 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}

const CAMPO = 'min-h-12 w-full rounded-2xl border border-campo bg-cartao px-4'
export function Campo({ rotulo, className = 'text-base', ...p }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5">
      <span className="text-[15px] font-medium">{rotulo}</span>
      <input className={`${CAMPO} ${className}`} {...p} />
    </label>
  )
}
export function Escolha({ rotulo, opcoes, ...p }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5">
      <span className="text-[15px] font-medium">{rotulo}</span>
      <select className={`${CAMPO} text-base`} {...p}>{opcoes.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
    </label>
  )
}
export const EscolhaCor = ({ valor, aoMudar }) => (
  <fieldset>
    <legend className="mb-2 text-[15px] font-medium">Cor</legend>
    <div className="flex flex-wrap gap-1">
      {Object.entries(CORES).map(([k, v], i) => (
        <button key={k} type="button" aria-label={`Cor ${i + 1}`} aria-pressed={valor === k} onClick={() => aoMudar(k)} className={`grid size-11 place-items-center rounded-full border-2 ${valor === k ? 'border-texto' : 'border-transparent'}`}><i className="size-7 rounded-full" style={{ background: v }} /></button>
      ))}
    </div>
  </fieldset>
)
// Digita só números e a vírgula anda sozinha, como em app de banco
export function CampoValor({ rotulo, valor, aoMudar, grande, ...p }) {
  return <Campo rotulo={rotulo} inputMode="numeric" autoComplete="off" placeholder="0,00" value={semSimbolo(valor)} onChange={(e) => aoMudar(centavos(e.target.value))} className={grande ? 'min-h-18 text-4xl font-semibold tracking-tight' : 'text-base'} {...p} />
}

export function Abas({ nome, opcoes, valor, aoMudar }) {
  return (
    <div role="radiogroup" aria-label={nome} className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-suave p-1">
      {opcoes.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={valor === v} onClick={() => aoMudar(v)} className={`min-h-11 rounded-xl px-2 text-[15px] leading-tight font-medium transition-colors ${valor === v ? 'bg-marca text-sobre-marca' : 'text-fraco hover:text-texto'}`}>{t}</button>
      ))}
    </div>
  )
}

export const Barra = ({ parte, cor = 'var(--marca)', passou }) => (
  <div className="h-2 overflow-hidden rounded-full bg-suave">
    <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(parte > 0 ? 2 : 0, Math.min(100, parte * 100))}%`, background: passou ? 'var(--ruim)' : cor }} />
  </div>
)

export const Marcar = ({ marcado, ...p }) => (
  <button type="button" aria-pressed={marcado} className="grid size-11 shrink-0 place-items-center" {...p}>
    <span className={`grid size-7 place-items-center rounded-full border-2 transition-colors ${marcado ? 'border-bom bg-bom text-cartao' : 'border-campo'}`}>{marcado && <Check size={17} strokeWidth={3} />}</span>
  </button>
)

// Nome com o lápis ao lado: tudo que tem lápis abre para editar
export const NomeEditavel = ({ children }) => (
  <span className="flex min-w-0 items-center gap-1.5 font-medium">
    <span className="truncate">{children}</span>
    <Pencil size={14} className="shrink-0 text-fraco" role="img" aria-label="Editar" />
  </span>
)

export const Vazio = ({ titulo, texto, children }) => (
  <div className="grid justify-items-start gap-2 py-2">
    <p className="text-lg font-semibold tracking-tight">{titulo}</p>
    <p className="max-w-prose text-fraco">{texto}</p>
    {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
  </div>
)
