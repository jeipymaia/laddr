// A conta do dia: cada sessão grava uma DayRow; o painel e o board somam.

import type { DayRow, Family, Split } from '../types'

export type { Acao, DayRow, Family, Split } from '../types'

const OPEN_FOR_MS = 2 * 3_600_000
// Os 4 degraus da escada, do mais barato pro mais caro.
export const FAMS = ['haiku', 'sonnet', 'opus', 'fable'] as const
const zero = (): Split => ({ sonnet: 0, opus: 0 })
const add = (a: Split, b: Split): Split => {
  const out: Split = { sonnet: a.sonnet + b.sonnet, opus: a.opus + b.opus }
  for (const f of ['haiku', 'fable'] as const) if (a[f] !== undefined || b[f] !== undefined) out[f] = (a[f] ?? 0) + (b[f] ?? 0)
  return out
}

export function family(model: string): Family {
  return FAMS.find(f => model.includes(f)) ?? 'outro'
}

export function emptyRow(session: string, project: string, now: number): DayRow {
  return { session, project, title: '', model: '', tokens: zero(), cost: zero(), changes: zero(), lastTurnAt: now }
}

export function parseRows(texts: string[]): DayRow[] {
  const rows: DayRow[] = []
  for (const text of texts) {
    try {
      const r = JSON.parse(text)
      if (r && typeof r.session === 'string' && r.tokens && r.cost && r.changes) rows.push(r)
    } catch {
      // outra sessão escrevendo ao mesmo tempo: pula essa linha
    }
  }
  return rows
}

export function sumDay(rows: DayRow[]): { tokens: Split; cost: Split; changes: Split } {
  return rows.reduce(
    (t, r) => ({ tokens: add(t.tokens, r.tokens), cost: add(t.cost, r.cost), changes: add(t.changes, r.changes) }),
    { tokens: zero(), cost: zero(), changes: zero() },
  )
}

// Porcentagens inteiras que somam 100 (maior resto), só nas famílias que vieram.
export function percents(s: Split): Split {
  const keys = FAMS.filter(f => s[f] !== undefined)
  const total = keys.reduce((t, f) => t + (s[f] ?? 0), 0)
  const out: Split = { sonnet: 0, opus: 0 }
  for (const f of keys) out[f] = 0
  if (total <= 0) return out
  const raw = keys.map(f => ({ f, v: ((s[f] ?? 0) / total) * 100 }))
  for (const r of raw) out[r.f] = Math.floor(r.v)
  let left = 100 - raw.reduce((t, r) => t + Math.floor(r.v), 0)
  for (const r of [...raw].sort((a, b) => (b.v % 1) - (a.v % 1))) if (left-- > 0) out[r.f] = (out[r.f] ?? 0) + 1
  return out
}

export function openOpus(rows: DayRow[], now: number): DayRow[] {
  return rows.filter(r => family(r.model) === 'opus' && r.last?.acao !== 'desceu' && now - r.lastTurnAt < OPEN_FOR_MS)
}

export function dayKey(now: number): string {
  const d = new Date(now)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Título de um pedido: sem os avisos do app, e só a tarefa quando veio de outra sessão ("Task:").
export function promptTitle(text: string): string {
  let t = text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
  const task = t.lastIndexOf('\nTask:\n')
  if (task >= 0) t = t.slice(task + 7)
  const line = t.split('\n').map(l => l.trim()).find(l => l !== '' && !l.startsWith('<') && !l.startsWith('Background (from'))
  return (line ?? '').slice(0, 40)
}

// O nome mais novo da sessão na barra lateral, nas linhas do histórico dela.
// Portado do ponytail (metrics.ts, sessionTitle): Copyright (c) 2026 DietrichGebert, MIT.
export const TITLE_RECORD = '"type":"custom-title"'
export function sidebarTitle(jsonl: string): string | undefined {
  for (const line of jsonl.split('\n').reverse()) {
    if (!line.includes(TITLE_RECORD)) continue
    try {
      const r = JSON.parse(line) as { type?: unknown; customTitle?: unknown }
      const title = r.type === 'custom-title' && typeof r.customTitle === 'string' ? r.customTitle.trim() : ''
      if (title !== '') return title.slice(0, 60)
    } catch {
      continue
    }
  }
  return undefined
}

// Minimizado, a faixa do ponytail sai de cima do chat (o laddr mostra o custo dela na linha dele).
export function keepRows<T extends { plugin: string }>(rows: readonly T[], mini: boolean): readonly T[] {
  return mini ? rows.filter(r => r.plugin !== 'ponytail') : rows
}
