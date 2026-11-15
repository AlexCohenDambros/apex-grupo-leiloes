import { useMemo } from 'react'
import type { PropertyType } from '@/data/types'
import { typeIcon } from './typeIcon'


/** PRNG determinístico: o mesmo lote gera sempre o mesmo desenho. */
function seeded(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

interface Props {
  seed: string
  type: PropertyType
  rural?: boolean
  className?: string
}

/**
 * Imagem substituta do imóvel (o plano não usa fotos de terceiros no MVP):
 * um mapa escuro abstrato, gerado a partir do id do lote, com o ícone do tipo em dourado.
 * Não representa a localização real.
 */
export function LotVisual({ seed, type, rural = false, className = '' }: Props) {
  const Icon = typeIcon[type]
  const art = useMemo(() => {
    const rand = seeded(seed)
    const W = 320
    const H = 200
    const streets: { d: string; w: number }[] = []
    const rows = rural ? 2 : 3 + Math.floor(rand() * 3)
    const cols = rural ? 2 : 4 + Math.floor(rand() * 3)
    const tilt = (rand() - 0.5) * 18
    for (let i = 1; i <= rows; i++) {
      const y = (H / (rows + 1)) * i + (rand() - 0.5) * 14
      streets.push({ d: `M -20 ${y} L ${W + 20} ${y + tilt}`, w: rand() > 0.8 ? 5 : 2 })
    }
    for (let i = 1; i <= cols; i++) {
      const x = (W / (cols + 1)) * i + (rand() - 0.5) * 18
      streets.push({ d: `M ${x} -20 L ${x + tilt * 0.6} ${H + 20}`, w: rand() > 0.85 ? 5 : 2 })
    }
    const avenueY = 40 + rand() * 120
    const avenue = `M -20 ${avenueY} C ${W * 0.3} ${avenueY - 40 + rand() * 80}, ${W * 0.7} ${avenueY - 40 + rand() * 80}, ${W + 20} ${avenueY + (rand() - 0.5) * 60}`
    const parks = Array.from({ length: rural ? 5 : 2 }, () => ({
      x: rand() * W * 0.85,
      y: rand() * H * 0.8,
      w: 26 + rand() * (rural ? 90 : 40),
      h: 18 + rand() * (rural ? 60 : 26),
    }))
    const pin = { x: 38 + rand() * 24, y: 40 + rand() * 18 }
    return { streets, avenue, parks, pin }
  }, [seed, rural])

  return (
    <div className={`overflow-hidden bg-[#100f0d] ${className}`} aria-hidden="true">
      <svg className="zoom absolute inset-0 h-full w-full" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="200" fill="#12110f" />
        {art.parks.map((p, i) => (
          <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="3" fill={rural ? '#1a1c16' : '#181915'} />
        ))}
        {art.streets.map((s, i) => (
          <path key={i} d={s.d} stroke="#2c2925" strokeWidth={s.w} fill="none" strokeLinecap="round" />
        ))}
        <path d={art.avenue} stroke="#3b362f" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d={art.avenue} stroke="#b58d4f" strokeOpacity="0.35" strokeWidth="1" fill="none" />
      </svg>
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(120% 90% at 50% 45%, transparent 40%, rgb(5 5 5 / 0.7) 100%)' }}
      />
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${art.pin.x}%`, top: `${art.pin.y}%` }}>
        <span className="pin-ring absolute inset-0 rounded-full border border-gold/60" />
        <span className="relative grid size-12 place-items-center rounded-full border border-gold/70 bg-apex-black/85 text-gold shadow-[0_0_0_6px_rgb(5_5_5/0.35)]">
          <Icon size={22} strokeWidth={1.5} />
        </span>
      </div>
    </div>
  )
}
