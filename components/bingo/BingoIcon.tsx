'use client'

import { DynamicIcon, iconNames, type IconName } from 'lucide-react/dynamic'

const KNOWN = new Set<string>(iconNames)

/** Icône Lucide choisie par son nom à l'import : aucune liste liée aux objectifs dans le code. */
export function BingoIcon({ name, className }: { name: string; className?: string }) {
  return <DynamicIcon name={(KNOWN.has(name) ? name : 'target') as IconName} aria-hidden="true" className={className} />
}
