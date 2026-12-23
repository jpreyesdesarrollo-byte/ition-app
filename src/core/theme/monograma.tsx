/** El «iT» de ITION, el mismo del ícono de la app: letras blancas y el punto turquesa. */
export function Monograma({ alto = 32, className }: { alto?: number; className?: string }) {
  return (
    <svg height={alto} viewBox="0 0 62 48" aria-hidden className={className} style={{ width: 'auto', flex: 'none' }}>
      <g transform="skewX(-14) translate(10 2)">
        <circle cx="8.5" cy="6.5" r="5.2" fill="#3FC6D6" />
        <path d="M3 15.5h11v27.5H3z" fill="currentColor" />
        <path d="M18 9h37v9.5H42V43H31V18.5H18z" fill="currentColor" />
      </g>
    </svg>
  )
}
