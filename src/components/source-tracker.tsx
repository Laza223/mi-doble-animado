'use client'

import { useEffect } from 'react'
import { trackVisit } from '@/app/actions'
import { sourceFromSearch } from '@/lib/source'
import { readStoredSource, storeSource } from './use-source'

const VISIT_FLAG = 'mda_visita'

/**
 * Al entrar: guarda la marca de `?de=` (si trae una de las tres cuentas) y anota la visita una sola vez
 * por pestaña. No dibuja nada. Una marca nueva pisa a la anterior; entrar sin marca no borra la que había.
 */
export function SourceTracker() {
  useEffect(() => {
    const fromUrl = sourceFromSearch(window.location.search)
    if (fromUrl !== 'directo') storeSource(fromUrl)
    const source = fromUrl !== 'directo' ? fromUrl : readStoredSource()
    try {
      if (window.sessionStorage.getItem(VISIT_FLAG)) return
      window.sessionStorage.setItem(VISIT_FLAG, '1')
    } catch {
      /* sin sessionStorage se anota igual: mejor contar de más que perder la visita */
    }
    void trackVisit(source).catch(() => {})
  }, [])
  return null
}
