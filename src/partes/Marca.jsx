import { useId } from 'react'

// O recibo pago, símbolo do Fechou
export function Recibo({ className }) {
  const corte = useId()
  return (
    <svg viewBox="112 84 346 340" className={className} aria-hidden="true">
      <mask id={corte} maskUnits="userSpaceOnUse" x="100" y="70" width="380" height="370">
        <rect x="100" y="70" width="380" height="370" fill="#fff" />
        <circle cx="352" cy="338" r="98" fill="#000" />
      </mask>
      <g mask={`url(#${corte})`}>
        <path d="M150 92h180a30 30 0 0 1 30 30v292l-40-32-40 32-40-32-40 32-40-32-40 32V122a30 30 0 0 1 30-30z" transform="translate(0 0)" fill="#fff" />
        <rect x="164" y="156" width="152" height="30" rx="15" style={{ fill: 'var(--recibo-linha)' }} />
        <rect x="164" y="218" width="98" height="30" rx="15" opacity="0.45" style={{ fill: 'var(--recibo-linha)' }} />
      </g>
      <circle cx="352" cy="338" r="76" style={{ fill: 'var(--certo)' }} />
      <path d="M318 340l24 25 45-50" fill="none" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--recibo-linha)' }} />
    </svg>
  )
}

export const Logo = () => (
  <span className="flex items-center gap-3">
    <span className="grid size-11 place-items-center rounded-2xl" style={{ background: 'var(--logo)' }}><Recibo className="size-7" /></span>
    <span className="text-2xl font-semibold tracking-tight">Fechou</span>
  </span>
)
