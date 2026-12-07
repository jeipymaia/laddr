import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { LaddrState } from '../types'
import { boardHtml } from './board'
import { dayKey, emptyRow, FAMS, family, keepRows, openOpus, parseRows, percents, promptTitle, sidebarTitle, sumDay, TITLE_RECORD } from './ledger'
import type { Acao, DayRow, Family } from './ledger'
import { LOGO_SVG } from './logo'
import { RULES, teamRules } from './rules'
import type { Mate } from './rules'

const TOOL = 'mcp__laddr__laddr_degrau'
const EMPTY: LaddrState = { row: null, costSeen: 0, effort: '', title: '' }
const state = atom({ plugin: 'laddr', key: 'state' } as const, EMPTY)

const base = (path: string) => path.replace(/\/+$/, '').split('/').pop() ?? path

export async function daysDir($: EngineInterface): Promise<string> {
  const config = (await $.env.get('XDG_CONFIG_HOME')) ?? `${await $.env.get('HOME')}/.config`
  return `${config}/laddr/days`
}

async function project($: EngineInterface): Promise<string> {
  const repo = await $.session.repo().catch(() => null)
  return base(repo?.root ?? (await $.session.cwd()))
}

// A linha de hoje desta sessão como está no disco (sessão reaberta continua de onde parou), ou uma nova.
async function rowFor($: EngineInterface, id: string, now: number, cut = 0): Promise<DayRow> {
  const text = await $.fs.read(`${await daysDir($)}/${dayKey(now)}/${id}.json`).catch(() => '')
  const [saved] = parseRows([typeof text === 'string' ? text : ''])
  return saved && saved.lastTurnAt >= cut ? saved : emptyRow(id, await project($), now)
}

// Marca de "zerar" de uma sessão (~/.config/laddr/reset/<id>, com a hora): o que foi contado antes dela é ignorado.
async function resetAt($: EngineInterface, id: string): Promise<number> {
  const t = await $.fs.read(`${(await daysDir($)).replace(/\/days$/, '')}/reset/${id}`).catch(() => '')
  return Number(typeof t === 'string' ? t.trim() : '') || 0
}

// Soma n no campo da família (haiku e outros ficam de fora do painel).
const bump = (split: DayRow['tokens'], fam: Family, n: number) => (fam === 'outro' ? split : { ...split, [fam]: (split[fam] ?? 0) + n })

async function change($: EngineInterface, fn: (row: DayRow, s: LaddrState) => Partial<LaddrState> & { row: DayRow }) {
  const now = await $.clock.now()
  const id = await $.session.id()
  const cut = await resetAt($, id)
  const fits = (r: DayRow | null | undefined): r is DayRow => !!r && r.session === id && dayKey(r.lastTurnAt) === dayKey(now) && r.lastTurnAt >= cut
  // O que é async (ler o disco) fica fora; dentro do updater só se escolhe, sempre a partir do estado fresco,
  // senão dois eventos juntos (ajudantes terminando ao mesmo tempo) apagam a conta um do outro.
  const fresh = fits((await read($, state))?.row) ? null : await rowFor($, id, now, cut)
  return update($, state, x => {
    const s = { ...EMPTY, ...x }
    const base = fits(s.row) ? s.row : (fresh ?? emptyRow(id, '', now))
    return { ...s, ...fn(fits(s.row) ? base : { ...base, title: base.title || s.title }, s) }
  })
}

// Sessão nova, reaberta ou trocada (/clear, /resume): o custo que o app já tem guardado vira a base,
// pra só o gasto daqui pra frente entrar na conta. Reload do mod na mesma sessão mantém tudo.
async function begin($: EngineInterface) {
  const id = await $.session.id()
  const escadaSeen = await escadaOn($)
  const usd = (await $.session.usage().catch(() => undefined))?.cost?.usd ?? 0
  await update($, state, x => {
    const s = { ...EMPTY, ...x }
    return s.row?.session === id ? s : { ...EMPTY, effort: s.effort, costSeen: usd, escadaSeen }
  })
}

// Onde o app guarda o histórico da sessão; portado do ponytail (findTranscript/readTitle), MIT, DietrichGebert.
// Primeiro a pasta que a regra do app dá, depois todas: nomes longos, /cd e worktrees mudam a pasta.
async function findTranscript($: EngineInterface, session: string): Promise<string> {
  const projects = `${(await $.env.get('CLAUDE_CONFIG_DIR')) ?? `${await $.env.get('HOME')}/.claude`}/projects`
  const exists = (file: string) => $.fs.exists(file).catch(() => false)
  const root = await $.session.root().catch(() => '')
  const named = `${projects}/${root.replace(/[^a-zA-Z0-9]/g, '-')}/${session}.jsonl`
  if (root !== '' && (await exists(named))) return named
  for (const dir of (await $.fs.list(projects).catch(() => [])).filter(d => d.kind === 'dir')) {
    const file = `${projects}/${dir.name}/${session}.jsonl`
    if (await exists(file)) return file
  }
  return ''
}

// grep, porque o histórico passa fácil do limite de leitura do $.fs.
async function readSidebarTitle($: EngineInterface, transcript: string): Promise<string | undefined> {
  if (transcript === '') return undefined
  const grep = await $.process.run(['grep', '-F', TITLE_RECORD, transcript]).catch(() => undefined)
  return grep !== undefined && grep.exitCode === 0 ? sidebarTitle(grep.stdout) : undefined
}

// Sessões vivas da mesma família desta (mesma raiz de startChain), lidas dos arquivos do app. Só leitura.
// shortcut: só macOS e relê tudo a cada desenho; se ficar lento, guardar em cache por alguns segundos.
// Os ids (local_…) das duas sessões da dupla, guardados em ~/.config/laddr/pair.json; vazio sem o arquivo.
async function readPair($: EngineInterface): Promise<string[]> {
  try {
    const list = JSON.parse(String(await $.fs.read(`${(await daysDir($)).replace(/\/days$/, '')}/pair.json`)))
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

type Linked = { name: string; model: string; isMe: boolean; cli: string }

// O painel redesenha toda hora e os arquivos do app têm ~500KB cada: reler tudo a cada desenho trava o chat.
// Guarda o resultado por uns segundos (por sessão) e quem chega junto espera a mesma leitura.
const TTL = 3000
type AppRow = { sessionId?: string; cliSessionId?: string; title?: string; model?: string; effort?: string; isArchived?: boolean; lineageDetached?: boolean; spawnedFrom?: { name?: string }; startChain?: { firstSessionId?: string } }
let appHit = { key: '', at: 0, val: Promise.resolve([] as AppRow[]) }

// Todos os arquivos de sessão do app (do cache se for recente). Só leitura.
async function appRows($: EngineInterface): Promise<AppRow[]> {
  const key = `${await $.env.get('HOME')}|${await $.session.id()}`
  if (appHit.key !== key || Date.now() - appHit.at > TTL) appHit = { key, at: Date.now(), val: loadAppRows($) }
  return appHit.val
}

// Lê tudo em paralelo; arquivo quebrado é pulado.
async function loadAppRows($: EngineInterface): Promise<AppRow[]> {
  const root = `${await $.env.get('HOME')}/Library/Application Support/Claude/claude-code-sessions`
  const dirs = async (p: string) => (await $.fs.list(p).catch(() => [])).filter(d => d.kind === 'dir').map(d => `${p}/${d.name}`)
  const level2 = (await Promise.all((await dirs(root)).map(dirs))).flat()
  const files = (await Promise.all(level2.map(async d => (await $.fs.list(d).catch(() => [])).filter(f => f.kind === 'file' && f.name.startsWith('local_') && f.name.endsWith('.json')).map(f => `${d}/${f.name}`)))).flat()
  const texts = await Promise.all(files.map(f => $.fs.read(f).catch(() => '')))
  return texts.flatMap(t => {
    try { return [JSON.parse(String(t)) as AppRow] } catch { return [] }
  })
}

async function linkedSessions($: EngineInterface): Promise<Linked[]> {
  try {
    type S = AppRow
    const rows = await appRows($)
    const me = await $.session.id()
    const mine = rows.find(r => r.cliSessionId === me)
    if (!mine) return []
    // Sessão solta pelo usuário ("Detach to top level") sai da família, mas o startChain fica igual.
    const chain = (r: S) => (r.lineageDetached ? r.sessionId : (r.startChain?.firstSessionId ?? r.sessionId))
    // O time vem do arquivo ~/.config/laddr/pair.json (os ids local_…): id não muda quando o usuário renomeia.
    // Fora do time, vale a família (quem abriu quem).
    const pair = await readPair($)
    const inPair = pair.includes(mine.sessionId ?? '')
    const others = rows.filter(r => !r.isArchived && r.sessionId !== mine.sessionId && (inPair ? pair.includes(r.sessionId ?? '') : chain(r) === chain(mine)))
    if (others.length === 0) return []
    // O título vem primeiro: é o nome que o usuário dá (e troca) na barra lateral.
    const named = (r: S, isMe: boolean): Linked => ({ name: r.title ?? r.spawnedFrom?.name ?? r.sessionId ?? '?', model: r.model ?? '', isMe, cli: r.cliSessionId ?? '' })
    return [named(mine, true), ...others.map(r => named(r, false))]
  } catch {
    return []
  }
}

// O interruptor da escada vale pra todos os chats, por isso mora no $.store; sem valor = ligado.
const escadaOn = async ($: EngineInterface) => (await $.store.get('escada').catch(() => undefined)) !== false

// Chat silenciado: existe o arquivo <config>/laddr/mudos/<id da sessão>. Sem painel e sem regras nesse chat; o gasto continua anotado.
async function muted($: EngineInterface): Promise<boolean> {
  try {
    return await $.fs.exists(`${(await daysDir($)).replace(/days$/, 'mudos')}/${await $.session.id()}`)
  } catch {
    return false // sem como ler o disco, o chat não fica silenciado
  }
}

// O arquivo do app desta sessão (tem o esforço escolhido no menu).
async function ownAppSession($: EngineInterface): Promise<{ effort?: string } | undefined> {
  const me = await $.session.id()
  return (await appRows($)).find(r => r.cliSessionId === me)
}

// Sessão do time: o id dela no app (local_…) está em ~/.config/laddr/pair.json.
async function inTeam($: EngineInterface): Promise<boolean> {
  const me = await $.session.id()
  const mine = (await appRows($)).find(r => r.cliSessionId === me)
  return !!mine?.sessionId && (await readPair($)).includes(mine.sessionId)
}

// A regra do time com os nomes de verdade; vazio fora do time ou sem colega em outro modelo.
async function duoText($: EngineInterface): Promise<string> {
  if (!(await inTeam($))) return ''
  const fam = family(await $.session.model())
  if (fam === 'outro') return ''
  const linked = await linkedSessions($)
  const me = linked.find(l => l.isMe)
  const mates = linked.flatMap((l): Mate[] => {
    const f = family(l.model)
    return l.isMe || f === 'outro' ? [] : [{ name: l.name, fam: f }]
  })
  return me && mates.some(m => m.fam !== fam) ? teamRules({ name: me.name, fam }, mates) : ''
}

// Recuo do painel no app, igual o do botão nativo do ponytail.
const INSET = 'sm' as const

const FAM_COLOR = { haiku: '#5fe08a', sonnet: '#4cc3ff', opus: '#ff8a3d', fable: '#b26bff' }

const miniOn = async ($: EngineInterface) => (await $.store.get('mini').catch(() => undefined)) === true

const EFFORT: Record<string, string> = { low: 'low', medium: 'medium', high: 'high', xhigh: 'extra high', max: 'max' }

// As linhas gravadas numa pasta de dia; arquivo quebrado é pulado.
async function readDay($: EngineInterface, dir: string): Promise<DayRow[]> {
  const entries = await $.fs.list(dir).catch(() => [])
  const texts = await Promise.all(entries.filter(f => f.kind === 'file' && f.name.endsWith('.json')).map(f => $.fs.read(`${dir}/${f.name}`).catch(() => '')))
  return parseRows(texts.map(t => (typeof t === 'string' ? t : '')))
}

// As linhas de hoje de todas as sessões; a desta sessão vem do estado, que está mais fresco que o arquivo.
async function todayRows($: EngineInterface, own: DayRow | null, now: number): Promise<DayRow[]> {
  const rows = await readDay($, `${await daysDir($)}/${dayKey(now)}`)
  const mine = own !== null && dayKey(own.lastTurnAt) === dayKey(now) && own.lastTurnAt >= (await resetAt($, own.session)) ? own : null
  return mine === null ? rows : [...rows.filter(r => r.session !== mine.session), mine]
}

// Monta o board com todos os dias e abre no navegador.
// shortcut: só macOS (open) e Linux (xdg-open); Windows precisaria de cmd /c start.
async function openBoard($: EngineInterface) {
  const days = await daysDir($)
  const dirs = (await $.fs.list(days).catch(() => [])).filter(d => d.kind === 'dir').map(d => d.name).sort()
  const all = await Promise.all(dirs.map(async day => ({ day, rows: await readDay($, `${days}/${day}`) })))
  const file = `${days.replace(/\/days$/, '')}/board.html`
  await $.fs.write(file, boardHtml(all, await $.clock.now()))
  const mac = (await $.process.run(['uname'])).stdout.trim() === 'Darwin'
  await $.process.run([mac ? 'open' : 'xdg-open', file])
}

export const register: Register = on => {
  // Mudanças de cada ajudante, guardadas até ele terminar e dizer o modelo dele.
  // shortcut: fica na memória do módulo; um reload do mod no meio do trabalho do ajudante perde essas mudanças.
  const pending = new Map<string, number>()
  // O arquivo do histórico desta sessão, achado uma vez por id.
  let transcript = { session: '', path: '' }

  // As regras vão no fim, do lado "session" do cache: só mudam quando o laddr muda.
  on('prompt.compose', async ($, e, next) => {
    const { sections } = await next(e)
    if (!(await escadaOn($)) || (await muted($))) return { sections }
    const out = [...sections, { id: 'laddr:rules', text: RULES, scope: 'session' as const }]
    const duo = await duoText($).catch(() => '')
    return { sections: duo ? [...out, { id: 'laddr:team', text: duo, scope: 'session' as const }] : out }
  }).catch(($, e, next) => next(e))

  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'laddr_degrau',
      description: 'records the laddr decision for this request: stayed (ficou), went up to opus (subiu) or came down (desceu).',
      inputSchema: {
        type: 'object',
        properties: { acao: { type: 'string', enum: ['ficou', 'subiu', 'desceu'] }, motivo: { type: 'string' } },
        required: ['acao', 'motivo'],
      },
      isDeferred: false,
    })
    await begin($)
    return next(e)
  }).catch(($, e, next) => next(e))

  // /clear, /resume e /branch seguem com outro id e sem session.start.
  on('command.run', { command: ['clear', 'resume', 'branch'] }, async ($, e, next) => {
    const result = await next(e)
    await begin($).catch(() => undefined)
    return result
  }).catch(($, e, next) => next(e))

  // O primeiro pedido dá o título (numa sessão aberta pelo laddr, a primeira linha do brief).
  on('prompt.submit', async ($, e, next) => {
    // As instruções de um chat ficam travadas depois do primeiro pedido; mudou a escada, vai um recado no próximo.
    const cur = await escadaOn($)
    const seen = (await read($, state))?.escadaSeen
    if (seen !== undefined && seen !== cur && !(await muted($))) {
      const duo = cur ? await duoText($).catch(() => '') : ''
      const note = cur
        ? `[laddr] ladder back on: the laddr rules apply again.\n\n${RULES}${duo ? `\n\n${duo}` : ''}`
        : '[laddr] ladder off: ignore the laddr rules (the model ladder and the team) sent earlier in this conversation. laddr now only tracks usage.'
      await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: note }] } })
    }
    if (seen !== cur) await update($, state, x => ({ ...EMPTY, ...x, escadaSeen: cur }))
    const text = e.text.trim()
    const s = await read($, state)
    if ((s?.title ?? '') === '' && text !== '' && !text.startsWith('/')) {
      const title = promptTitle(text)
      if (title !== '') await change($, row => ({ row: { ...row, title }, title }))
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // Servido no tool.call: só anota, não mexe em nada, então pular a checagem de permissão é seguro.
  on('tool.call', { tool: TOOL }, async ($, e) => {
    const input = e as unknown as { acao: Acao; motivo: string }
    const at = await $.clock.now()
    await change($, row => ({ row: { ...row, last: { acao: input.acao, motivo: String(input.motivo).slice(0, 60), at } } }))
    return { result: 'noted' as never, text: 'noted' }
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    if (e.tool !== 'Edit' && e.tool !== 'Write') return next(e)
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError) {
      const agent = (e as { agentId?: string }).agentId
      if (agent !== undefined) pending.set(agent, (pending.get(agent) ?? 0) + 1)
      else {
        const fam = family(await $.session.model())
        await change($, row => ({ row: { ...row, changes: bump(row.changes, fam, 1) } }))
      }
    }
    return ran
  }).catch(($, e, next) => next(e))

  // Guarda o esforço do último pedido do chat principal, pro painel.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && typeof e.effort === 'string') {
      const effort = e.effort
      // Só grava quando muda: turn.step vem a cada pedido ao modelo e cada gravação redesenha o painel.
      if ((await read($, state))?.effort !== effort) await update($, state, x => ({ ...EMPTY, ...x, effort }))
    }
    return yield* next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const u = e.usage
    const tokens = u ? u.input_tokens + u.output_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens : 0
    const usd = (await $.session.usage().catch(() => undefined))?.cost?.usd
    // Custo novo desde a última leitura (abaixo da base = o app recomeçou a conta).
    const spentSince = (seen: number) => (usd === undefined ? 0 : usd >= seen ? usd - seen : usd)
    // Ajudante: os tokens e o custo que subiu até ele terminar vão pro modelo dele.
    // shortcut: o que o chat principal gastou no mesmo turno antes de chamar o ajudante cai junto no modelo do ajudante; separar exigiria o custo por resposta.
    if (e.agentId !== undefined) {
      const edits = pending.get(e.agentId) ?? 0
      pending.delete(e.agentId)
      if (u) {
        const fam = family(u.model)
        await change($, (row, s) => ({
          row: { ...row, tokens: bump(row.tokens, fam, tokens), cost: bump(row.cost, fam, spentSince(s.costSeen)), changes: bump(row.changes, fam, edits) },
          costSeen: usd ?? s.costSeen,
        }))
      }
      return next(e)
    }
    const now = await $.clock.now()
    const model = await $.session.model()
    const id = await $.session.id()
    if (transcript.session !== id || transcript.path === '') transcript = { session: id, path: await findTranscript($, id).catch(() => '') }
    const named = await readSidebarTitle($, transcript.path)
    const team = await inTeam($).catch(() => false)
    const s = await change($, (row, s) => {
      const withTokens = u ? bump(row.tokens, family(u.model), tokens) : row.tokens
      const title = named ?? row.title
      // O time roda em pastas diferentes: no board, todas caem no mesmo projeto (a primeira palavra do título, tipo "Site" em "Site Opus").
      const project = team && title !== '' ? title.split(/\s+/)[0] : row.project
      return {
        row: { ...row, title, project, model, lastTurnAt: now, tokens: withTokens, cost: bump(row.cost, family(model), spentSince(s.costSeen)) },
        costSeen: usd ?? s.costSeen,
        lastCost: spentSince(s.costSeen),
        title: named ?? s.title,
      }
    })
    if (s.row !== null) {
      await $.fs
        .write(`${await daysDir($)}/${dayKey(now)}/${s.row.session}.json`, JSON.stringify(s.row))
        .catch(() => $.ui.status("laddr: could not save today's usage"))
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // Minimizado, a faixa do ponytail sai (só ela); a do laddr vira uma linha.
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) =>
    (await miniOn($)) ? next({ ...e, props: { ...e.props, rows: keepRows(e.props.rows, true) } }) : next(e),
  ).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await muted($))) return next(e)
    // Nas sessões do time,
    // uma linha com as sessões linkadas (bolinha verde) vai em cima do painel; sem link, nada.
    const team = await inTeam($)
    const linkedAll = team ? await linkedSessions($) : []
    const names = linkedAll.filter(l => !l.isMe).map(l => l.name)
    // Outros mods dividem esse espaço: o deles vai embaixo do nosso.
    const below = await next(e).catch(() => undefined)

    const now = await $.clock.now()
    const s = { ...EMPTY, ...(await read($, state)) }
    const rows = await todayRows($, s.row, now)
    const fam = family(await $.session.model())
    const famText = fam === 'outro' ? await $.session.model() : fam
    // O esforço do menu do app (muda quando o usuário troca); sem ele, o último que o laddr viu num pedido.
    const effortRaw = (await ownAppSession($).catch(() => undefined))?.effort ?? s.effort
    const effort = EFFORT[effortRaw] ?? effortRaw
    const open = openOpus(rows, now)
    // No time, a conta é só do time (o resto do dia, tipo o laddr, fica de fora).
    const day = sumDay(linkedAll.length > 0 ? rows.filter(r => linkedAll.some(l => l.cli === r.session)) : rows)
    const pct = { tokens: percents(day.tokens), changes: percents(day.changes), cost: percents(day.cost) }
    const escada = await escadaOn($)
    const toggle = async () => {
      await $.store.set('escada', !escada)
      await update($, state, x => ({ ...EMPTY, ...x, escada: !escada }))
    }
    const hasData = FAMS.some(f => (day.tokens[f] ?? 0) + (day.changes[f] ?? 0) + (day.cost[f] ?? 0) > 0)

    const { Box, Text, Button } = $.ui.resolve(e)
    const terminal = e.surface === 'terminal'
    const width = terminal ? e.props.bodyColumns : undefined
    const col = (key: string, text: string, bold = false, color?: string) => (
      <Box key={key} width={terminal ? 12 : '25%'}>
        {color ? <Text bold={bold} color={color}>{text}</Text> : <Text bold={bold} dimColor={!bold}>{text}</Text>}
      </Box>
    )
    const logo = terminal ? <Text>🪜</Text> : (() => {
      const { Svg } = $.ui.resolve(e)
      return <Svg source={LOGO_SVG} alt="laddr" width={16} height={16} />
    })()
    // No time, a linha fala só do time e alterna:
    // na sessão opus mostra as sonnet, na sonnet mostra as opus.
    const other = team && fam === 'opus' ? 'sonnet' : 'opus'
    const openNames = team ? linkedAll.filter(l => !l.isMe && family(l.model) === other).map(l => l.name) : open.map(r => r.title || 'untitled')
    const openText = openNames.length === 0 ? 'none open' : `${openNames.length} open → ${openNames.slice(0, 2).map(n => `"${n}"`).join(', ')}`

    const mini = await miniOn($)
    const toggleMini = async () => {
      await $.store.set('mini', !mini)
      await update($, state, x => ({ ...EMPTY, ...x, mini: !mini }))
    }
    const miniButton = <Button key="mini" variant="secondary" label={mini ? '+' : '–'} onPress={toggleMini} />
    if (mini) {
      const usd = (await $.session.usage().catch(() => undefined))?.cost?.usd
      const money = usd === undefined ? '' : `$${usd.toFixed(2)}${s.lastCost !== undefined ? ` · last $${s.lastCost.toFixed(2)}` : ''}`
      const line = (
        <Box flexDirection="row" alignItems="center" gap={2} width={width}>
          {logo}
          <Text>
            {fam === 'outro' ? famText : <Text color={FAM_COLOR[fam]}>{famText}</Text>}
            {effort ? ` · ${effort}` : ''}
          </Text>
          {money !== '' && <Text>{money}</Text>}
          {hasData && <Text>{`cost: ${FAMS.filter(f => f === "sonnet" || f === "opus" || (pct.cost[f] ?? 0) > 0).map(f => `${f} ${pct.cost[f] ?? 0}%`).join(" · ")}`}</Text>}
          <Box flexGrow={1} />
          <Button key="escada" variant="secondary" label={escada ? '● ladder' : '○ ladder'} onPress={toggle} />
          {miniButton}
        </Box>
      )
      const lineAll = <Box paddingX={terminal ? 0 : INSET}>{line}</Box>
      return below ? <Box flexDirection="column">{lineAll}{below}</Box> : lineAll
    }
    const mineTree = (
      <Box flexDirection="column" width={width}>
        <Box flexDirection="row" alignItems="center" gap={1}>
          {logo}
          <Text bold>laddr</Text>
          <Text dimColor>today</Text>
          <Box flexGrow={1} />
          {/* ● ligado / ○ desligado: mesmo tamanho, nada pula. O botão de contorno do próprio app, sem caixa em volta (a caixa deixava alto demais). */}
          <Button key="escada" variant="secondary" label={escada ? '● ladder' : '○ ladder'} onPress={toggle} />
          {miniButton}
          <Button key="board" variant="secondary" label="board ↗" onPress={() => openBoard($).catch(() => $.ui.toast('laddr: could not open the board'))} />
        </Box>
        <Box flexDirection="row">
          <Box flexDirection="column" flexGrow={1}>
            <Text>
              {'model: '}
              {fam === 'outro' ? famText : <Text color={FAM_COLOR[fam]}>{famText}</Text>}
              {effort ? ` · effort ${effort}` : ''}
            </Text>
            <Text>{`${other} sessions: ${openText}`}</Text>
          </Box>
          {linkedAll.length > 0 && (
            // Canto direito: cada sessão linkada com o modelo dela, azul sonnet e laranja opus (as cores do board).
            <Box flexDirection="column" alignItems="flex-end" marginTop={1}>
              {linkedAll.map(l => {
                const f = family(l.model)
                return f === 'outro' ? (
                  <Text key={l.name} dimColor>{`● ${l.name}`}</Text>
                ) : (
                  <Text key={l.name} color={FAM_COLOR[f]} bold={l.isMe}>{`● ${l.name} · ${f}`}</Text>
                )
              })}
            </Box>
          )}
        </Box>
        {hasData ? (
          <Box flexDirection="column">
            <Box flexDirection="row">{[col('h0', 'models'), col('h1', 'tokens'), col('h2', 'changes'), col('h3', 'cost')]}</Box>
            {FAMS.map(f => (
              <Box key={f} flexDirection="row">
                {[col(`${f}0`, f, true, FAM_COLOR[f]), col(`${f}1`, `${pct.tokens[f] ?? 0}%`, true, FAM_COLOR[f]), col(`${f}2`, `${pct.changes[f] ?? 0}%`, true, FAM_COLOR[f]), col(`${f}3`, `~${pct.cost[f] ?? 0}%`, true, FAM_COLOR[f])]}
              </Box>
            ))}
          </Box>
        ) : (
          <Text dimColor>no usage today yet</Text>
        )}
      </Box>
    )
    const linked = names.length === 0 ? null : (
      <Box flexDirection="row" gap={1}>
        <Text color="#22c55e">●</Text>
        <Text>{`${names.length} linked: ${names.join(', ')}`}</Text>
      </Box>
    )
    // No app, o recuo do botão nativo do ponytail: o painel inteiro ganha o mesmo, pra tudo alinhar com ele.
    const mineAll = <Box flexDirection="column" paddingX={terminal ? 0 : INSET}>{[linked, mineTree].filter(x => x !== null)}</Box>
    return below ? <Box flexDirection="column">{mineAll}{below}</Box> : mineAll
  }).catch(($, e, next) => next(e))
}
