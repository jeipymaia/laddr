// O board do laddr: uma página HTML sozinha, montada das linhas do dia (~/.config/laddr/days).
// Sem servidor e sem rede: CSS, SVG e script inline.
// Visual, CSS, curvas e botão de tema portados do board do ponytail:
// Copyright (c) 2026 DietrichGebert, licença MIT (texto completo em LICENSE-ponytail).

import { LOGO_SVG } from './logo'
import type { DayRow } from './ledger'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const PALETTE = ['#5fe08a', '#7c8cff', '#2fd4c0', '#ff8a3d', '#ff6fb5', '#ffd166', '#4cc3ff', '#b26bff']
// sonnet azul, opus laranja.
const FAM = { haiku: '#5fe08a', sonnet: '#4cc3ff', opus: '#ff8a3d', fable: '#b26bff' }

const LIGHT = 'color-scheme:light;--bg:#f5f5f3;--panel:#fff;--card:#fff;--line:#ebeae6;--line2:#dedcd6;--text:#1d1c1a;--muted:#77756f;--faint:#a9a7a0;--track:#f2f1ed;--segOn:#fff;--tip:#1d1c1a;--tipText:#fff;--ok:#2f7d3b;--okbg:#e8f5e9;--bad:#b4401b;--badbg:#fcebe4;--warn:#946200;--warnbg:#fbf2d7;--nonebg:#f2f1ed;--empty:#eeede9;--tint:.12;--glow:.45;--shadow:0 1px 2px rgba(25,25,15,.05)'
const MONO_CSS = '"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace'

// Dark is the default; light (chosen, or the system's when "system" is chosen) keeps the same layout.
const CSS = `:root{color-scheme:dark;--bg:#060606;--panel:#0c0c0c;--card:linear-gradient(180deg,#0f0f0f,#090909);--line:#1c1c1b;--line2:#262624;--text:#f3f2ee;--muted:#8d8b84;--faint:#5e5c55;--track:#141413;--segOn:#1f1f1d;--tip:#050505;--tipText:#f3f2ee;--ok:#5fe08a;--okbg:#122016;--bad:#ff6b5b;--badbg:#2a1210;--warn:#f1c96b;--warnbg:#2a2412;--nonebg:#161615;--empty:#151514;--tint:.2;--glow:1;--shadow:inset 0 1px 0 rgba(255,255,255,.035),0 20px 50px rgba(0,0,0,.35)}
:root[data-theme=light]{${LIGHT}}
@media (prefers-color-scheme:light){:root[data-theme=system]{${LIGHT}}}
*{box-sizing:border-box}html,body{margin:0}body{background:var(--bg);color:var(--text);font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.num{font-family:${MONO_CSS};font-variant-numeric:tabular-nums;letter-spacing:-.03em}
.sprite{position:absolute;width:0;height:0;overflow:hidden}
.app{display:grid;grid-template-columns:264px minmax(0,1fr);min-height:100vh}
.side{border-right:1px solid var(--line);padding:24px 16px;display:flex;flex-direction:column;gap:2px;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:10px;font:600 15px/1 ${MONO_CSS};padding:0 10px 24px}
.logo{width:28px;height:32px;flex:none}.logo svg{width:100%;height:100%;display:block}
.side-label{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);padding:6px 10px}
.nav-item{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;color:var(--muted);font:inherit;padding:8px 10px;border-radius:10px;cursor:pointer;text-align:left}
.nav-item .name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nav-item:hover,.nav-item.on{background:var(--track);color:var(--text)}
.nav-item .n{font:12px ${MONO_CSS};color:var(--faint)}
.dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--c);box-shadow:0 0 10px var(--c)}
.side-foot{margin-top:auto;display:flex;align-items:center;gap:10px;font-size:12px;color:var(--faint);padding:12px 2px 0 10px;border-top:1px solid var(--line)}.foot-text{flex:1;min-width:0}.foot-sep{width:1px;align-self:stretch;margin:4px 0;background:var(--line)}
.theme{display:grid;place-items:center;width:34px;height:34px;flex:none;border:0;border-radius:9px;background:transparent;color:var(--muted);cursor:pointer}.theme:hover{background:var(--track);color:var(--text)}.theme svg{display:none}.theme[data-choice=system] .i-system,.theme[data-choice=light] .i-light,.theme[data-choice=dark] .i-dark{display:block}
main{padding:26px 32px 56px;min-width:0;max-width:1400px;width:100%;margin:0 auto}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:22px;flex-wrap:wrap}
.crumb{color:var(--faint);font-size:13px}.crumb b{color:var(--muted);font-weight:500}
h1{margin:2px 0 0;font-size:26px;font-weight:650;letter-spacing:-.02em}.top p{margin:2px 0 0;color:var(--muted)}
.actions{display:flex;gap:10px;align-items:center}
.seg{display:inline-flex;background:var(--track);border:1px solid var(--line);border-radius:12px;padding:3px;flex:none}
.seg button{border:0;background:transparent;color:var(--muted);font:inherit;font-size:13px;padding:6px 12px;border-radius:9px;cursor:pointer}
.seg button.on{background:var(--segOn);color:var(--text);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 0 0 1px var(--line2)}
.btn{border:1px solid var(--line2);background:var(--track);color:var(--text);font:inherit;font-size:13px;padding:8px 14px;border-radius:11px;cursor:pointer}.btn:hover{border-color:var(--faint)}
.card{background:var(--card);border:1px solid var(--line);border-radius:22px;box-shadow:var(--shadow)}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}
.kpi{padding:18px 20px 0;position:relative;overflow:hidden}
.kpi::after{content:"";position:absolute;left:0;right:0;bottom:0;height:75%;background:radial-gradient(120% 100% at 50% 135%,var(--k),transparent 70%);opacity:var(--tint);pointer-events:none}
.kpi-label{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:13px}
.kpi-label::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--k);box-shadow:0 0 10px var(--k)}
.kpi-value{font-size:30px;margin-top:4px;white-space:nowrap}
.delta{font:12px ${MONO_CSS};margin-left:8px;vertical-align:6px}.up{color:var(--ok)}.down{color:var(--bad)}
.kpi-note{color:var(--faint);font-size:12px}
.spark{display:block;width:calc(100% + 40px);height:58px;margin:10px -20px 0;position:relative;z-index:1}
.glow-line{opacity:calc(var(--glow) * .8)}
.chart-card{padding:22px 24px 18px;margin-bottom:14px}
.chart-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
.label{color:var(--muted);font-size:13px}.big{font-size:40px;line-height:1.15;margin-top:2px}
.chart-wrap{position:relative;margin-top:6px}
#stream{display:block;width:100%;height:340px;overflow:visible}
.axis{fill:var(--faint);font:11px ${MONO_CSS}}.base{stroke:var(--line2)}.empty-chart{fill:var(--faint);font-size:13px}
.glow{opacity:calc(var(--glow) * .14)}.top-line{stroke:var(--text);stroke-opacity:.35;fill:none}
.hover-line{stroke:var(--text);stroke-opacity:.5}
.tip{position:absolute;pointer-events:none;background:var(--tip);color:var(--tipText);border:1px solid var(--line2);border-radius:12px;padding:7px 11px;font-size:12px;transform:translate(-50%,calc(-100% - 12px));white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.tip-date{opacity:.65}.tip-value{font:600 13px ${MONO_CSS}}
.legend{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.chip{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:var(--track);border:1px solid var(--line);color:var(--text);font:inherit;font-size:13px;cursor:pointer}
.chip .x{color:var(--faint)}.chip[aria-pressed=false]{opacity:.45}
.grid2{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start}
.list{padding:20px 0 6px}
.list-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:0 22px 14px}
h3{margin:0;font-size:15px;font-weight:600}h3 .n{color:var(--faint);font-weight:400;margin-left:4px}
.search{display:flex;align-items:center;gap:8px;background:var(--track);border:1px solid var(--line);border-radius:10px;padding:6px 10px;width:220px;color:var(--faint)}
.search input{border:0;outline:0;background:transparent;color:var(--text);font:inherit;font-size:13px;width:100%}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;font-weight:400;color:var(--faint);font-size:12px;padding:0 10px 10px;white-space:nowrap}
th:first-child,td:first-child{padding-left:22px}th:last-child,td:last-child{padding-right:22px}
td{padding:11px 10px;border-top:1px solid var(--line);white-space:nowrap;vertical-align:middle}
th.r,td.r{text-align:right}
td.name{white-space:normal;min-width:140px;width:100%;max-width:0}.task{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sub{font-size:12px;color:var(--faint)}
.bar{height:3px;border-radius:2px;margin-top:6px;background:linear-gradient(90deg,var(--c),transparent)}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:3px 9px;border-radius:999px;background:var(--nonebg);color:var(--muted)}
.pill i{width:6px;height:6px;border-radius:50%;background:currentColor}
.pill.ok{background:var(--okbg);color:var(--ok)}.pill.bad{background:var(--badbg);color:var(--bad)}.pill.warn{background:var(--warnbg);color:var(--warn)}
td.empty{text-align:center;color:var(--faint);padding:32px}
.heat{padding:20px 22px}.heat .sub{margin:2px 0 14px}
#heat{display:block;width:100%;height:auto}.cell-empty{fill:var(--empty)}.glow-cell{opacity:calc(var(--glow) * .45)}.day{fill:var(--faint);font:12px ${MONO_CSS}}
.heroes{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}.hero-label{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12px}.hero-label i{font-style:normal;font-size:11px}.hero-value{font-size:30px;margin-top:4px;white-space:nowrap}.hero-sub{font-size:12px;color:var(--faint);margin-top:2px}.hero-sub b{color:var(--ok);font-weight:500;margin-right:6px}
#facts{margin-top:16px}.fact{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--line);color:var(--muted)}.fact .num{color:var(--text)}
footer{color:var(--faint);font-size:12px;margin-top:22px}
dialog{border:1px solid var(--line);border-radius:18px;padding:0;background:var(--panel);color:var(--text);box-shadow:0 24px 70px rgba(0,0,0,.4);width:min(840px,92vw)}
dialog::backdrop{background:rgba(0,0,0,.55)}
.dlg-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid var(--line)}
.dlg-actions{display:flex;gap:8px}.dlg-body{padding:18px}.dlg-body svg{width:100%;height:auto;display:block;border-radius:12px}
@media (max-width:1360px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:1100px){.grid2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:860px){.app{grid-template-columns:minmax(0,1fr)}.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;border-right:0;border-bottom:1px solid var(--line)}
.side-label,.foot-text,.foot-sep{display:none}.side-foot{margin:0 0 0 auto;padding:0;border:0}.brand{padding:2px 10px}#projects{display:flex;gap:4px;flex-wrap:wrap}.nav-item{width:auto}
main{padding:16px}.search{width:160px}.big{font-size:32px}}
@media (max-width:520px){.kpis{grid-template-columns:minmax(0,1fr)}.top .actions{width:100%;justify-content:space-between}.list-head{flex-wrap:wrap}.search{width:100%}}`

const LADDR_CSS = `.split{display:flex;height:6px;border-radius:3px;overflow:hidden;margin-top:10px;background:var(--track)}.split i{display:block;height:100%}
.split-legend{display:flex;justify-content:space-between;font:12px ${MONO_CSS};color:var(--muted);margin:6px 0 16px}.split-legend b{font-weight:500;color:var(--text)}
.logo{width:28px;height:28px}`

// A página se desenha do bloco JSON: projeto, período, gráfico e tabela sem recarregar.
// Nomes só entram como texto (textContent), nunca como HTML.
const APP = `(function () {
  var D = JSON.parse(document.getElementById('board-data').textContent)
  var rows = D.rows, now = D.now, DAY = 86400000, NS = 'http://www.w3.org/2000/svg'
  var state = { project: '', metric: 'tokens', q: '', period: 30, hidden: {} }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  var PALETTE = ${JSON.stringify(PALETTE)}, FAM = ${JSON.stringify(FAM)}, FAMS = ['haiku', 'sonnet', 'opus', 'fable']
  function byId(id) { return document.getElementById(id) }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.append(e); return e }
  function two(n) { return (n < 10 ? '0' : '') + n }
  function dayKey(ms) { var d = new Date(ms); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) }
  function shortDate(key) { return MONTHS[+key.slice(5, 7) - 1] + ' ' + +key.slice(8, 10) }
  function fam(m) { for (var i = 0; i < FAMS.length; i++) if (m.indexOf(FAMS[i]) >= 0) return FAMS[i]; return '' }
  function tok(n) { return n < 1000 ? String(Math.round(n)) : n < 1e6 ? +(n / 1e3).toFixed(1) + 'k' : +(n / 1e6).toFixed(1) + 'M' }
  function money(n) { return '~$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
  function add(a, b) { return a + b }
  var METRICS = {
    tokens: { label: 'tokens', fmt: tok, pick: function (r, f) { return r.tokens[f] || 0 } },
    cost: { label: 'cost', fmt: money, pick: function (r, f) { return r.cost[f] || 0 } },
    changes: { label: 'changes', fmt: String, pick: function (r, f) { return r.changes[f] || 0 } },
    sessions: { label: 'sessions', fmt: String, pick: function (r, f) { return fam(r.model) === f ? 1 : 0 } }
  }
  function total(list, M, f) { return list.map(function (r) { return f ? M.pick(r, f) : FAMS.map(function (x) { return M.pick(r, x) }).reduce(add, 0) }).reduce(add, 0) }
  function latest(name) { return rows.filter(function (r) { return r.project === name }).reduce(function (m, r) { return r.day > m ? r.day : m }, '') }
  var names = Array.from(new Set(rows.map(function (r) { return r.project }))).sort(function (a, b) { return latest(b).localeCompare(latest(a)) })
  function colorOf(name) { return PALETTE[names.indexOf(name) % PALETTE.length] }
  function scope() { return state.project ? rows.filter(function (r) { return r.project === state.project }) : rows }
  function first(list) { return list.reduce(function (m, r) { return !m || r.day < m ? r.day : m }, '') }
  function span() {
    if (state.period) return state.period
    var f = first(scope())
    return f ? Math.max(7, Math.round((now - new Date(f + 'T00:00').getTime()) / DAY) + 1) : 30
  }
  function days(n) { var out = []; for (var i = n - 1; i >= 0; i--) out.push(dayKey(now - i * DAY)); return out }
  function inDays(list, keys) { return list.filter(function (r) { return keys.indexOf(r.day) >= 0 }) }
  function perDay(list, keys, M, f) { return keys.map(function (k) { return total(list.filter(function (r) { return r.day === k }), M, f) }) }
  // porcentagens inteiras que somam 100 (maior resto)
  function pct(vals) {
    var t = vals.reduce(add, 0); if (!t) return vals.map(function () { return 0 })
    var raw = vals.map(function (v) { return v / t * 100 }), out = raw.map(Math.floor), left = 100 - out.reduce(add, 0)
    raw.map(function (v, i) { return [v % 1, i] }).sort(function (a, b) { return b[0] - a[0] }).forEach(function (x) { if (left-- > 0) out[x[1]]++ })
    return out
  }
  // Monotone cubic through the points (as d3's curveMonotoneX): flat at peaks and valleys, never past a point.
  function smooth(p) {
    var n = p.length, m = [], d = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1)
    function slope(i) { return (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]) }
    if (n < 3) return n < 2 ? d : d + 'L' + p[1][0].toFixed(1) + ',' + p[1][1].toFixed(1)
    for (var i = 1; i < n - 1; i++) {
      var s0 = slope(i - 1), s1 = slope(i)
      m[i] = (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), Math.abs(s0 + s1) / 4) || 0
    }
    m[0] = (3 * slope(0) - m[1]) / 2; m[n - 1] = (3 * slope(n - 2) - m[n - 2]) / 2
    for (i = 0; i < n - 1; i++) {
      var dx = (p[i + 1][0] - p[i][0]) / 3
      d += 'C' + (p[i][0] + dx).toFixed(1) + ',' + (p[i][1] + m[i] * dx).toFixed(1) + ' ' + (p[i + 1][0] - dx).toFixed(1) + ',' + (p[i + 1][1] - m[i + 1] * dx).toFixed(1) + ' ' + p[i + 1][0].toFixed(1) + ',' + p[i + 1][1].toFixed(1)
    }
    return d
  }
  function gradient(parent, id, x2, y2, stops) {
    var g = svg('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: x2, y2: y2 }, parent)
    stops.forEach(function (s) { svg('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, g) })
  }
  function blur(parent, id, sd) { svg('feGaussianBlur', { stdDeviation: sd }, svg('filter', { id: id, x: '-20%', y: '-50%', width: '140%', height: '200%' }, parent)) }

  function sidebar() {
    var nav = byId('projects'); nav.textContent = ''
    ;[['', 'All projects', rows.length]].concat(names.map(function (n) { return [n, n, rows.filter(function (r) { return r.project === n }).length] })).forEach(function (p) {
      var b = h('button', 'nav-item' + (state.project === p[0] ? ' on' : '')); b.type = 'button'; b.title = p[1]
      if (p[0]) { var d = h('span', 'dot'); d.style.setProperty('--c', colorOf(p[0])); b.append(d) }
      b.append(h('span', 'name', p[1]), h('span', 'n', String(p[2])))
      b.addEventListener('click', function () { state.project = p[0]; render() })
      nav.append(b)
    })
  }

  function header() {
    var list = scope(), name = state.project || 'All projects', f = first(list)
    byId('crumb').textContent = name
    byId('title').textContent = name
    byId('subtitle').textContent = list.length + (list.length === 1 ? ' session' : ' sessions') + (f ? ' since ' + shortDate(f) + ', ' + f.slice(0, 4) : '')
  }

  // Cada card com seu par de cores (como no ponytail); a barra sonnet/opus fica azul/laranja.
  var KPI = { tokens: ['#ff6fb5', '#b26bff'], cost: ['#ffd166', '#ff8a3d'], changes: ['#2fd4c0', '#5fe08a'], sessions: ['#4cc3ff', '#7c8cff'] }
  function sparkline(values, i, k) {
    var W = 300, H = 58, s = svg('svg', { viewBox: '0 0 300 58', preserveAspectRatio: 'none', 'class': 'spark', 'aria-hidden': 'true' })
    var max = Math.max.apply(null, values.concat([0]))
    if (max <= 0) return s
    var defs = svg('defs', {}, s)
    gradient(defs, 'kl' + i, W, 0, [[0, k[0], 1], [1, k[1], 1]])
    gradient(defs, 'kf' + i, 0, H, [[0, k[1], .38], [1, k[0], 0]])
    var line = smooth(values.map(function (v, j) { return [j * W / Math.max(1, values.length - 1), H - 6 - v / max * (H - 16)] }))
    svg('path', { d: line + 'L' + W + ',' + H + 'L0,' + H + 'Z', fill: 'url(#kf' + i + ')' }, s)
    svg('path', { d: line, fill: 'none', stroke: 'url(#kl' + i + ')', 'stroke-width': 1.8, 'vector-effect': 'non-scaling-stroke' }, s)
    return s
  }

  // Cada card: o total e a divisão sonnet/opus em barra e em %.
  function kpis() {
    var list = inDays(scope(), days(span())), wrap = byId('kpis'); wrap.textContent = ''
    ;['tokens', 'cost', 'changes', 'sessions'].forEach(function (key, i) {
      var M = METRICS[key], vals = FAMS.map(function (f) { return total(list, M, f) }), p = pct(vals)
      var card = h('div', 'card kpi'); card.style.setProperty('--k', KPI[key][1])
      var bar = h('div', 'split'), leg = h('div', 'split-legend')
      FAMS.forEach(function (f, j) {
        var seg = h('i'); seg.style.width = p[j] + '%'; seg.style.background = FAM[f]; bar.append(seg)
        var l = h('span'); l.style.color = FAM[f]; l.append(document.createTextNode(f + ' '), h('b', '', p[j] + '%')); leg.append(l)
      })
      card.append(h('div', 'kpi-label', M.label), h('div', 'kpi-value num', M.fmt(vals.reduce(add, 0))), h('div', 'kpi-note', state.period ? 'last ' + span() + ' days' : 'all time'), bar, leg, sparkline(perDay(scope(), days(span()), M), i, KPI[key]))
      wrap.append(card)
    })
  }

  // Duas camadas empilhadas: sonnet embaixo, opus em cima.
  function chart() {
    var list = scope(), n = span(), keys = days(n), M = METRICS[state.metric], box = byId('stream'), tip = byId('tip'); tip.hidden = true
    var W = Math.max(320, Math.round(box.getBoundingClientRect().width) || 900), H = 340, top = 66, base = 282
    box.setAttribute('viewBox', '0 0 ' + W + ' ' + H); box.textContent = ''
    var defs = svg('defs', {}, box); blur(defs, 'sglow', 10)
    var cur = inDays(list, keys)
    byId('chart-sub').textContent = M.label + (state.period ? ', last ' + n + ' days' : ', all time')
    byId('chart-total').textContent = M.fmt(total(cur, M))
    legend()
    var x = function (i) { return n > 1 ? i * W / (n - 1) : W / 2 }
    svg('line', { x1: 0, x2: W, y1: base + 22, y2: base + 22, 'class': 'base' }, box)
    for (var w = 0, step = Math.max(1, Math.ceil(n / 6)); w < n; w += step) svg('text', { x: x(w), y: H - 6, 'class': 'axis', 'text-anchor': w ? 'middle' : 'start' }, box).textContent = shortDate(keys[w])
    var shown = FAMS.filter(function (f) { return !state.hidden[f] })
    var raw = shown.map(function (f) { return perDay(cur, keys, M, f) })
    var totals = keys.map(function (_, i) { return raw.reduce(function (a, r) { return a + r[i] }, 0) })
    var max = Math.max.apply(null, totals.concat([0]))
    if (max <= 0) { svg('text', { x: W / 2, y: (top + base) / 2, 'text-anchor': 'middle', 'class': 'empty-chart' }, box).textContent = 'Nothing in this period'; return }
    var y = function (v) { return base - v / max * (base - top) }, acc = keys.map(function () { return 0 }), shapes = []
    raw.forEach(function (r, li) {
      var lower = acc, upper = acc.map(function (a, i) { return a + r[i] }), c = FAM[shown[li]]; acc = upper
      gradient(defs, 'sf' + li, 0, base, [[0, c, .9], [1, c, .35]])
      var up = smooth(upper.map(function (v, i) { return [x(i), y(v)] })), low = smooth(lower.map(function (v, i) { return [x(i), y(v)] }).reverse())
      shapes.push({ d: up + 'L' + low.slice(1) + 'Z', fill: 'url(#sf' + li + ')', top: up })
    })
    var last = shapes[shapes.length - 1]
    svg('path', { d: last.top + 'L' + W + ',' + base + 'L0,' + base + 'Z', fill: FAM.opus, filter: 'url(#sglow)', 'class': 'glow' }, box)
    shapes.forEach(function (s) { svg('path', { d: s.d, fill: s.fill }, box) })
    svg('path', { d: last.top, 'class': 'top-line', 'stroke-width': 1.2 }, box)
    var hover = svg('line', { y1: top - 12, y2: base, 'class': 'hover-line', visibility: 'hidden' }, box)
    box.onmousemove = function (e) {
      var r = box.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left) / r.width * (n - 1))))
      hover.setAttribute('x1', x(i)); hover.setAttribute('x2', x(i)); hover.setAttribute('visibility', 'visible')
      tip.textContent = ''; tip.append(h('div', 'tip-date', shortDate(keys[i])))
      shown.forEach(function (f, li) { tip.append(h('div', 'tip-value', f + ' ' + M.fmt(raw[li][i]))) })
      tip.style.left = x(i) / W * r.width + 'px'; tip.style.top = y(totals[i]) / H * r.height + 'px'; tip.hidden = false
    }
    box.onmouseleave = function () { hover.setAttribute('visibility', 'hidden'); tip.hidden = true }
  }

  function legend() {
    var box = byId('legend'); box.textContent = ''
    FAMS.forEach(function (f) {
      var b = h('button', 'chip'), d = h('span', 'dot'); b.type = 'button'; b.setAttribute('aria-pressed', String(!state.hidden[f])); d.style.setProperty('--c', FAM[f])
      b.append(d, document.createTextNode(f), h('span', 'x', state.hidden[f] ? '+' : '×'))
      b.addEventListener('click', function () { state.hidden[f] = !state.hidden[f]; chart() })
      box.append(b)
    })
  }

  function pill(last) {
    var kind = !last ? '' : last.acao === 'subiu' ? 'warn' : last.acao === 'desceu' ? 'ok' : ''
    var p = h('span', 'pill ' + kind); p.append(h('i'), document.createTextNode(last ? last.acao + ' · ' + last.motivo : '—')); return p
  }

  function table() {
    var body = byId('rows'), q = state.q.trim().toLowerCase(); body.textContent = ''
    var list = inDays(scope(), days(span())).filter(function (r) { return !q || (r.title + ' ' + r.project + ' ' + r.model).toLowerCase().indexOf(q) >= 0 })
      .sort(function (a, b) { return b.day.localeCompare(a.day) || b.lastTurnAt - a.lastTurnAt })
    byId('count').textContent = String(list.length)
    if (!list.length) {
      var tr = h('tr'), td = h('td', 'empty', q ? 'No session matches.' : rows.length ? 'No sessions in this period.' : 'No sessions yet. laddr records a session after its first turn.')
      td.colSpan = 5; tr.append(td); body.append(tr); return
    }
    list.forEach(function (r) {
      var tr = h('tr'), name = h('td', 'name'), task = h('div', 'task', r.title || 'Untitled session'), bar = h('div', 'bar'), dec = h('td')
      task.title = r.title; bar.style.setProperty('--c', colorOf(r.project)); bar.style.width = '100%'
      name.append(task, h('div', 'sub', (state.project ? '' : r.project + ' · ') + shortDate(r.day) + (fam(r.model) ? ' · ' + fam(r.model) : '')), bar)
      dec.append(pill(r.last))
      tr.append(name, h('td', 'r num', tok(total([r], METRICS.tokens))), h('td', 'r num', money(total([r], METRICS.cost))), h('td', 'r num', String(total([r], METRICS.changes))), dec)
      body.append(tr)
    })
  }

  function render() { sidebar(); header(); kpis(); chart(); table() }

  byId('q').addEventListener('input', function (e) { state.q = e.target.value; table() })
  document.querySelectorAll('[data-metric]').forEach(function (b) {
    b.addEventListener('click', function () { state.metric = b.getAttribute('data-metric'); document.querySelectorAll('[data-metric]').forEach(function (x) { x.classList.toggle('on', x === b) }); chart() })
  })
  document.querySelectorAll('[data-period]').forEach(function (b) {
    b.addEventListener('click', function () { state.period = +b.getAttribute('data-period'); document.querySelectorAll('[data-period]').forEach(function (x) { x.classList.toggle('on', x === b) }); render() })
  })
  var resizing; window.addEventListener('resize', function () { clearTimeout(resizing); resizing = setTimeout(chart, 120) })
  var THEMES = ['dark', 'light', 'system']
  function applyTheme(choice) {
    document.documentElement.setAttribute('data-theme', choice)
    var b = byId('theme'), next = THEMES[(THEMES.indexOf(choice) + 1) % THEMES.length]
    b.setAttribute('data-choice', choice)
    b.setAttribute('aria-label', 'Theme: ' + choice + ', switch to ' + next)
    b.title = 'Theme: ' + choice
  }
  var saved = 'dark'
  try { saved = localStorage.getItem('laddr-board-theme') || 'dark' } catch (e) {}
  applyTheme(THEMES.indexOf(saved) >= 0 ? saved : 'dark')
  byId('theme').addEventListener('click', function () {
    var next = THEMES[(THEMES.indexOf(byId('theme').getAttribute('data-choice')) + 1) % THEMES.length]
    applyTheme(next)
    try { localStorage.setItem('laddr-board-theme', next) } catch (e) {}
  })

  render()
})()`

// JSON dentro de script: "<" escapado, assim nenhum nome fecha o bloco.
const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

const THEME_BUTTON = '<button type="button" class="theme" id="theme" data-choice="dark" aria-label="Theme: dark" title="Theme: dark"><svg class="i-system" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg><svg class="i-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="i-dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>'

const FAVICON = `data:image/svg+xml,${encodeURIComponent(LOGO_SVG)}`

const SEARCH_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'

export function boardHtml(days: { day: string; rows: DayRow[] }[], now: number): string {
  const rows = days.flatMap(d => d.rows.map(r => ({ ...r, day: d.day })))
  const d = new Date(now)
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const seg = (attr: string, items: [string, string][], on: string) =>
    items.map(([value, label]) => `<button type="button" data-${attr}="${value}"${value === on ? ' class="on"' : ''}>${label}</button>`).join('')
  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>laddr board</title><link rel="icon" href="${FAVICON}"><style>${CSS}\n${LADDR_CSS}</style></head>
<body><div class="app">
<aside class="side"><div class="brand"><span class="logo">${LOGO_SVG}</span>laddr</div><div class="side-label">Projects</div><nav id="projects"></nav><div class="side-foot"><div class="foot-text">Local board<br>${esc(today)}</div><span class="foot-sep"></span>${THEME_BUTTON}</div></aside>
<main>
<div class="top"><div><div class="crumb">Board / <b id="crumb"></b></div><h1 id="title"></h1><p id="subtitle"></p></div>
<div class="actions"><div class="seg" role="group" aria-label="Period">${seg('period', [['7', '7d'], ['30', '30d'], ['90', '90d'], ['0', 'All']], '30')}</div></div></div>
<section class="kpis" id="kpis"></section>
<section class="card chart-card"><div class="chart-head"><div><div class="label" id="chart-sub"></div><div class="big num" id="chart-total"></div></div>
<div class="seg" role="group" aria-label="Metric">${seg('metric', [['tokens', 'tokens'], ['cost', 'cost'], ['changes', 'changes']], 'tokens')}</div></div>
<div class="chart-wrap"><svg id="stream" role="img" aria-label="Sonnet and opus per day"></svg><div class="tip" id="tip" hidden></div></div><div class="legend" id="legend"></div></section>
<section class="card list"><div class="list-head"><h3>Sessions<span class="n" id="count"></span></h3><label class="search">${SEARCH_ICON}<input id="q" type="search" placeholder="Search sessions" aria-label="Search sessions"></label></div>
<div class="table-wrap"><table><thead><tr><th>Session</th><th class="r">Tokens</th><th class="r">Cost</th><th class="r">Changes</th><th>Decision</th></tr></thead><tbody id="rows"></tbody></table></div></section>
<footer>Measured by laddr in Claude Code. Cost is the estimate the app itself reports (/cost), not a bill. Look based on ponytail's board, by DietrichGebert (MIT).</footer>
</main></div>
<script type="application/json" id="board-data">${json({ now, rows })}</script>
<script>${APP}</script></body></html>`
}
