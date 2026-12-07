export type Family = 'haiku' | 'sonnet' | 'opus' | 'fable' | 'outro'
// haiku e fable só aparecem quando foram usados (as linhas antigas só têm sonnet e opus)
export type Split = { sonnet: number; opus: number; haiku?: number; fable?: number }
export type Acao = 'ficou' | 'subiu' | 'desceu'
export type DayRow = {
  session: string
  project: string
  title: string
  model: string
  tokens: Split
  cost: Split
  changes: Split
  last?: { acao: Acao; motivo: string; at: number }
  lastTurnAt: number
}

export type LaddrState = {
  row: DayRow | null
  costSeen: number
  effort: string
  title: string
  // espelho do interruptor (guardado em $.store, vale pra todos os chats): escrever aqui redesenha o painel
  escada?: boolean
  // a escada como este chat viu por último; mudou = manda um recado no próximo pedido
  escadaSeen?: boolean
  // espelho do minimizar (guardado em $.store): escrever aqui redesenha
  mini?: boolean
  // quanto custou o último turno do chat principal, pra linha minimizada
  lastCost?: number
}

declare module 'claude-code' {
  interface PluginState {
    laddr: { state: LaddrState }
  }
}
