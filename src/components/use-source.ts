'use client'

import { useSyncExternalStore } from 'react'
import { parseSource, SOURCE_STORAGE_KEY, type Source } from '@/lib/source'

// La marca de la cuenta (`?de=`) vive en localStorage para que siga ahí cuando la persona deja el mail
// o compra, aunque ya no esté en la URL. `SourceTracker` la escribe; los formularios la leen con este hook.

const EVENT = 'mda:source'

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function readStoredSource(): Source {
  try {
    return parseSource(window.localStorage.getItem(SOURCE_STORAGE_KEY))
  } catch {
    return 'directo'
  }
}

export function storeSource(source: Source): void {
  try {
    window.localStorage.setItem(SOURCE_STORAGE_KEY, source)
  } catch {
    /* navegación privada o almacenamiento bloqueado: la visita cuenta igual como directa */
  }
  window.dispatchEvent(new Event(EVENT))
}

/** La cuenta de la que vino esta persona (`directo` en el servidor y hasta que se lea el navegador). */
export function useSource(): Source {
  return useSyncExternalStore(subscribe, readStoredSource, () => 'directo')
}
