import type { RepertoireMeta } from './types'

export function repertoireMeta(repertoire: RepertoireMeta): RepertoireMeta {
  return {
    id: repertoire.id,
    name: repertoire.name,
    color: repertoire.color,
    startSans: [...repertoire.startSans],
    total: repertoire.total,
  }
}
