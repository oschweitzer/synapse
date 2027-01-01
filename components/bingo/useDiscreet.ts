'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'synapse.bingo.discreet'
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function read() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Mode discret, mémorisé par appareil. Au rendu serveur (et à l'hydratation) il est actif :
 * les objectifs privés n'apparaissent jamais avant que le réglage de l'appareil soit lu.
 */
export function useDiscreet(): [boolean, (next: boolean) => void] {
  const discreet = useSyncExternalStore(subscribe, read, () => true)
  const set = (next: boolean) => {
    try {
      localStorage.setItem(KEY, next ? '1' : '0')
    } catch {}
    listeners.forEach((listener) => listener())
  }
  return [discreet, set]
}
