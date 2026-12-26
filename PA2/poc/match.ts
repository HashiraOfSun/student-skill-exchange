// Input is a snapshot of active catalogue links, keyed by canonical skill ID.
export type Profile = {id:string, active:boolean, offers:string[], wants:string[]}
const common = (a:string[], b:string[]) => {
  const filter = new Set(b)
  return [...new Set(a)].filter(id => filter.has(id)).sort()
}
export function discover(me:Profile, people:Profile[], skill:string) {
  if (!me.active) throw Error('Inactive account')
  const peers = people.filter(p => p.active && p.id !== me.id)
  const manual = peers.filter(p => p.offers.includes(skill)).map(p => p.id).sort()
  const missing = (['offers','wants'] as const).filter(k => !me[k].length)
  const matches = peers.flatMap(p => {
    const give = common(me.offers,p.wants)
    const receive = common(p.offers,me.wants)
    return give.length && receive.length ? [{id:p.id,give,receive}] : []
  }).sort((a,b) => a.id.localeCompare(b.id))
  const status = missing.length ? 'complete-profile' : matches.length ? 'matched' : 'no-match'
  return {status, missing, matches, manual}
}
