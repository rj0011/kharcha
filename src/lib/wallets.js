// ---------- Wallets: Paytm / Bank / Cash balances ----------
// Every entry has a payment "method" (Paytm, UPI, Cash, Card, Bank). Each method belongs to a wallet.
// Transfers and balance adjustments are entries too: type 'transfer' (from -> to) and type 'adjust' (+/- amount).
import { sum, cycleRange, inRange, today, daysBetween } from './store'
import { billStatus } from '../features/billsCore'

export const WALLETS = [
  { id: 'paytm', name: 'Paytm', icon: '💙', color: '#0ea5e9' },
  { id: 'bank', name: 'Bank', icon: '🏦', color: '#6366f1' },
  { id: 'cash', name: 'Cash', icon: '💵', color: '#10b981' },
]
export const WMAP = Object.fromEntries(WALLETS.map((w) => [w.id, w]))
export const DEF_METHOD_WALLET = { Paytm: 'paytm', UPI: 'paytm', Cash: 'cash', Card: 'bank', Bank: 'bank' }

export const walletOfTxn = (t, map) => t.wallet || map[t.method] || 'paytm'
const ALL_MAIN = { Paytm: 'paytm', UPI: 'paytm', Cash: 'paytm', Card: 'paytm', Bank: 'paytm' }

function compute(data, map, before) {
  const s = data.settings
  const bal = Object.fromEntries(WALLETS.map((w) => [w.id, 0]))
  bal[map[s.defaultMethod] || 'paytm'] += +s.openingBalance || 0
  for (const t of data.txns) {
    if (t.deleted || t.noWallet || t.imported) continue // imported old records: history only
    if (s.walletFrom && t.date < s.walletFrom) continue // old records: history only
    if (before && t.date >= before) continue
    const a = +t.amount || 0
    if (t.type === 'income') bal[walletOfTxn(t, map)] += a
    else if (t.type === 'expense') bal[walletOfTxn(t, map)] -= a
    else if (t.type === 'adjust') bal[walletOfTxn(t, map)] += a
    else if (t.type === 'transfer') { bal[t.from] = (bal[t.from] || 0) - a; bal[t.to] = (bal[t.to] || 0) + a }
  }
  return bal
}

// Which wallet each payment method uses. Until the user sets it, use the natural split
// (Paytm/UPI -> Paytm, Card/Bank -> Bank, Cash -> Cash) unless that makes a wallet negative —
// then keep everything in the main (Paytm) wallet, like older versions did.
export function methodWallet(data) {
  const s = data.settings
  return ALL_MAIN // single wallet mode: everything counts in Paytm
  if (s.walletMap) return { ...DEF_METHOD_WALLET, ...s.walletMap }
  const bal = compute(data, DEF_METHOD_WALLET)
  return Object.values(bal).some((v) => v < -0.5) ? ALL_MAIN : DEF_METHOD_WALLET
}

// Balance carried forward into this salary cycle (everything before cycle start)
export function carryForward(data) {
  const map = methodWallet(data)
  const start = cycleRange(new Date(), data.settings.salaryDay).start
  const b = compute(data, map, start)
  return Object.values(b).reduce((x, y) => x + y, 0)
}

export function walletBalances(data) {
  const map = methodWallet(data)
  const bal = compute(data, map)
  const total = Object.values(bal).reduce((x, y) => x + y, 0)
  return { bal, total, map }
}

// Bills still to pay this month
export const unpaidBills = (data) => (data.bills || []).filter((b) => !b.deleted && !billStatus(b).paid)

// Money kept aside in savings goals
export const goalsSaved = (data) => (data.goals || []).filter((g) => !g.deleted && !g.done).reduce((x, g) => x + (+g.saved || 0), 0)

// Everything the Home card needs about the current salary cycle
export function cycleSummary(data) {
  const s = data.settings
  const td = today()
  const cyc = cycleRange(new Date(), s.salaryDay)
  const live = data.txns.filter((t) => !t.deleted && !t.imported && !t.noWallet && inRange(t.date, cyc))
  const spent = sum(live.filter((t) => t.type === 'expense'))
  const income = sum(live.filter((t) => t.type === 'income'))
  const { bal } = walletBalances(data)
  const old = data.txns.filter((t) => !t.deleted && !t.imported && !t.noWallet && t.date < cyc.start && (!s.walletFrom || t.date >= s.walletFrom))
  const carry = sum(old.filter((t) => t.type === 'income')) - sum(old.filter((t) => t.type === 'expense')) // last months' leftover
  const allInc = sum(old.filter((t) => t.type === 'income')) + income, allExp = sum(old.filter((t) => t.type === 'expense')) + spent
  const total = carry + income - spent // Left = leftover + this month's salary − this month's spending
  const bills = sum(unpaidBills(data))
  const goals = goalsSaved(data)
  const daysLeft = Math.max(1, daysBetween(td, cyc.end))
  const free = total - bills - goals
  let perDay = Math.max(0, free / daysLeft)
  if (+s.monthlyBudget > 0) perDay = Math.min(perDay, Math.max(0, (+s.monthlyBudget - spent) / daysLeft))
  const base = carry + income > 0 ? carry + income : +s.monthlyBudget > 0 ? +s.monthlyBudget : spent
  return { cyc, spent, income, carry, allInc, allExp, bal, total, bills, goals, free, perDay, base, daysLeft }
}
