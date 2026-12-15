import { today, addDays, ymd } from './store'
// Daily categories: user-pinned (settings.dailyCats) or auto = most used expense categories in last 30 days
export function dailyCatIds(data, n = 4) {
  const live = new Set(data.categories.filter((c) => !c.deleted && c.kind === 'expense').map((c) => c.id))
  const pinned = (data.settings.dailyCats || []).filter((id) => live.has(id))
  if (pinned.length) return pinned
  const from = ymd(addDays(new Date(), -30)), cnt = {}
  for (const t of data.txns) if (!t.deleted && t.type === 'expense' && t.date >= from && live.has(t.catId)) cnt[t.catId] = (cnt[t.catId] || 0) + 1
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, n)
  return top.length ? top : ['grocery', 'food', 'fuel', 'travel'].filter((id) => live.has(id)).slice(0, n)
}
export const isToday = (d) => d === today()
