'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import type { PoseName } from '@/lib/site'

// El doble: las 8 poses salen de `estudio/personajes/laza/poses/` de la fábrica (SVG, 900 × 1320).
// `hero` entra apenas carga la página; el resto entra con un saltito cuando su sección aparece.
// Es decorativo salvo que se le pase `alt`.

const WIDTH = 900
const HEIGHT = 1320

export function Doble({ pose, className = '', hero = false, alt = '' }: { pose: PoseName; className?: string; hero?: boolean; alt?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (hero || !el) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          obs.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [hero])

  return (
    <Image
      ref={ref}
      src={`/doble/${pose}.svg`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={WIDTH}
      height={HEIGHT}
      unoptimized
      priority={hero}
      draggable={false}
      className={`pointer-events-none h-auto select-none ${hero ? 'doble-hero' : seen ? 'doble-in' : 'doble'} ${className}`}
    />
  )
}
