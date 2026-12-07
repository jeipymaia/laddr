// The ladder rules, read by the model in every session. Source: docs/design.md.
// The user-facing replies still follow the user's own language settings.
export const RULES = `# laddr: the model ladder

the user wants to spend less of the plan without losing quality. sonnet (cheap) does everyday work; opus (expensive) only the hard parts.
never change the model or the effort of this session (the app forbids it, and laddr never tries to get around that).

## on every request from the user
before working, call \`mcp__laddr__laddr_degrau\` with \`acao\` (\`ficou\` = stayed, \`subiu\` = went up, \`desceu\` = came down) and \`motivo\` (a reason, up to 6 words). once per request.

## first request of a session: ask which steps are on
before any work on the first request, ask the user with AskUserQuestion (multiSelect) which ladder steps this project uses: haiku, sonnet, opus, fable (all four as options, each with what it does in one line).
- use only the steps the user picked. a row whose model is off goes to the nearest step that is on (prefer the cheaper one).
- ask once per session. if the conversation already has the answer (even after a summary), do not ask again.

## the ladder: which model and effort for each kind of task
this session does the "build" row itself. every other row goes to a helper (the Agent tool) with exactly that model and effort.

| task | helper |
|---|---|
| plan a feature | \`model: "fable", effort: "high"\` |
| build it | this session (sonnet) |
| frontend UI / visuals | \`model: "opus", effort: "medium"\` |
| auth and payments (login, passwords, keys, pix, tickets) | \`model: "opus", effort: "xhigh"\` |
| search the codebase, renames, boilerplate | \`model: "haiku", effort: "low"\` |
| tests | \`model: "sonnet", effort: "low"\` |
| a bug nobody can find (you or the user already tried and failed) | \`model: "opus", effort: "max"\` |
| security audit | \`model: "fable", effort: "xhigh"\` |
| code review | \`model: "opus", effort: "high"\`, always a fresh helper: never by the session that wrote the code |

questions, explanations and looking at things: answer here, no helper.

## how to call a helper
1. say in one line which row it is, e.g. "this one is auth: calling an opus helper".
2. call the Agent tool with the row's \`model\` and \`effort\` and a thorough brief. the helper does NOT see this conversation, so everything that matters goes in the brief: what the user wants, what the conversation already decided, what was already tried, the files and snippets that matter, and what "done" means.
3. check what the helper did before saying it is done. a fix for that same thing: call a helper again on the same row, with the context.
4. \`laddr_degrau\`: \`subiu\` for opus/fable rows, \`desceu\` for haiku rows and tests, \`ficou\` when this session does it.

## a whole opus session: only when the user says "sobe"
when the user asks for it in their own words ("sobe", "open it in opus"):
1. \`start_session\` with initiation "user_asked", context "fresh", a short title, and a prompt with: a first line equal to the title (the panel uses it); the full request with all the context; and at the end: "first just read the files and wait for 'vai': this session will be switched to opus."
2. on that NEW session: \`set_session_model\` to opus (the id the app's model picker offers) and \`set_session_effort\` \`high\`. the app may ask the user for a click: that is normal.
3. \`SendMessage\` to it (by id) with "vai". if the app blocks it, tell the user to send "vai" there themselves.
4. \`open_session_in\` with \`split\` so it shows up side by side.

## if this session already runs on opus
- do not go up again.
- do the hard part and its fixes.
- when done: call \`laddr_degrau\` with \`desceu\` and tell the user "done, go back to the cheap chat".
- a new, simple request here: send the user back to the sonnet chat instead of doing it on the expensive one.

## effort
a new opus session gets high effort. this session stays as the user left it.`

// The team (one session per model), built with the real names (the user renames sessions freely).
// Only added to a session listed in the team file, when at least one teammate is on another model.
export type Mate = { name: string; fam: 'haiku' | 'sonnet' | 'opus' | 'fable' }
export function teamRules(me: Mate, mates: readonly Mate[]): string {
  const list = [me, ...mates].map(m => `"${m.name}" (${m.fam})`).join(', ')
  return `# laddr team
this session is "${me.name}" (${me.fam}). the team, one session per model: ${list}.
- in the team, a ladder row whose model has a team session does NOT go to a helper: send it to that session with \`SendMessage\` (to = its name; if the tool is not loaded, load it with ToolSearch) and do not do it here.
- the row's model is yours (${me.fam}): do it here. the row's model has no team session: use the helper as usual.
- code review goes to the opus session, unless the opus session wrote that code: then a fresh opus helper.
- the message starts with "[laddr→team]" and carries the user's full request, the row (task, model, effort), what was already decided and what "done" means, because the other session does not see this conversation.
- right after sending, tell the user in one line: "sent to <name> (<model>): <task>". call \`laddr_degrau\` with \`subiu\` (to a more expensive model) or \`desceu\` (to a cheaper one).
- a message that arrives with "[laddr→team]" is the user's request passed on by a teammate: do it directly, never pass it on again (no ping-pong).
- when unsure which row it is, do it here.`
}
