'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

/**
 * Barra fija abajo (zona del pulgar) con la acción principal y la cabeza del doble.
 * Aparece cuando el botón del hero ya no se ve y se esconde mientras hay otro botón de acción en
 * pantalla (precio, final), para que nunca haya dos rellenos a la vez.
 */
export function StickyCta({ label, sublabel, cta, href }: { label: string; sublabel: string; cta: string; href: string }) {
  const [heroGone, setHeroGone] = useState(false)
  const [otherCtaVisible, setOtherCtaVisible] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('hero-cta')
    const others = Array.from(document.querySelectorAll('[data-cta-zone]'))
    if (!hero) return
    const heroObs = new IntersectionObserver(([e]) => setHeroGone(e ? !e.isIntersecting && e.boundingClientRect.top < 0 : false))
    const visible = new Set<Element>()
    const zoneObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
      }
      setOtherCtaVisible(visible.size > 0)
    })
    heroObs.observe(hero)
    for (const el of others) zoneObs.observe(el)
    return () => {
      heroObs.disconnect()
      zoneObs.disconnect()
    }
  }, [])

  const show = heroGone && !otherCtaVisible
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-200 ${show ? 'translate-y-0' : 'translate-y-[230%]'}`}
      aria-hidden={!show}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        {/* La cabeza del doble, adentro de la barra: no tapa el texto de la página. */}
        <span className="relative block size-11 shrink-0 overflow-hidden rounded-xl border-2 border-ink bg-sky" aria-hidden="true">
          <Image src="/doble/normal.svg" alt="" width={900} height={1320} unoptimized className="absolute top-[-0.7rem] left-[-1.9rem] h-auto w-[6.5rem] max-w-none" />
        </span>
        <p className="flex-1 text-sm leading-tight text-ink/70">
          {sublabel}
          <span className="block font-display text-xl font-extrabold text-ink">{label}</span>
        </p>
        <Link
          href={href}
          tabIndex={show ? 0 : -1}
          className="inline-flex min-h-12 flex-[1.3] items-center justify-center rounded-xl border-2 border-ink bg-action px-4 text-center font-display text-lg leading-tight font-bold text-white shadow-sticker-sm hover:bg-action-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          {cta}
        </Link>
      </div>
    </div>
  )
}
