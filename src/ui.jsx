import { useEffect, useState, useSyncExternalStore } from 'react'
import { BRAND } from './data.js'

const subs = new Set()
export const go = (to) => { history.pushState(null, '', to); subs.forEach((f) => f()); window.scrollTo(0, 0) }
window.addEventListener('popstate', () => subs.forEach((f) => f()))
export const usePath = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => location.pathname)
export function A({ to, children, ...p }) {
  return <a href={to} {...p} onClick={(e) => { p.onClick?.(e); if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to) }}>{children}</a>
}
export const useTitle = (t) => useEffect(() => { document.title = t ? `${t} | ${BRAND.name}` : `${BRAND.name} | Top up game` }, [t])
export function useNow(ms = 1000, on = true) {
  const [n, set] = useState(Date.now)
  useEffect(() => { if (!on) return; const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t) }, [ms, on])
  return n
}
const PATHS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.2 16.2 21 21', bag: 'M5 8h14l-1 12H6L5 8Zm4 0V6.5a3 3 0 0 1 6 0V8', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6',
  trophy: 'M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H4c0 3 1.5 5 4 5m8-5h4c0 3-1.500 5-4 5m-4 3v3m-4 3h8m-6-3h4', calc: 'M6 3h12v18H6V3Zm3 4h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  shield: 'M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6l7-3ZM12 8v7M8.500 11.500h7', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1V5Zm8 1v14', bolt: 'M13 3 5 14h6l-1 7 8-11h-6l1-7Z', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', check: 'M5 12.5 10 17 19 7', copy: 'M9 9h11v11H9V9Zm-4 6H4V4h11v1', x: 'M6 6l12 12M18 6 6 18',
}
export const Icon = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
export const Gem = ({ s = 26 }) => <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true"><path d="M9 4h14l7 9-14 16L2 13z" fill="#dfb163" /><path d="M9 4h14l-3 9h-8z" fill="#f6dba6" /><path d="M12 13h8l-4 16z" fill="#c08a35" /></svg>
export function GameIcon({ g, s = 64 }) {
  const [bad, set] = useState(!g.icon)
  return <span className="gi" style={{ width: s, height: s, background: g.tone, fontSize: s * .42 }}><b>{g.name[0]}</b>{!bad && <img src={g.icon} alt="" width={s} height={s} loading="lazy" onError={() => set(true)} />}</span>
}
export function Copy({ text, children = 'Salin' }) {
  const [ok, set] = useState(false)
  return <button type="button" className="copy" onClick={async () => { try { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1500) } catch { /* izin clipboard ditolak */ } }}><Icon n={ok ? 'check' : 'copy'} s={16} />{ok ? 'Tersalin' : children}</button>
}
