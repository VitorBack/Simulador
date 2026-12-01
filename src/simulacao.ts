import base from './dados/times.json'

export const jogos = [
  { casa: 'gremio', fora: 'mirassol', estadio: 'Arena do Grêmio', cidade: 'Porto Alegre' },
  { casa: 'cruzeiro', fora: 'internacional', estadio: 'Mineirão', cidade: 'Belo Horizonte' },
  { casa: 'santos', fora: 'botafogo', estadio: 'Vila Belmiro', cidade: 'Santos' },
]
export const nomes: Record<string, string> = Object.fromEntries([
  ...base.map(time => [time.id, time.nome]), ['cruzeiro', 'Cruzeiro'], ['santos', 'Santos'],
])
export type Entrada = { gols: string; amarelos: string; vermelhos: string }
export type Cenario = Record<string, Entrada>
export function cenarioInicial(): Cenario {
  return Object.fromEntries(jogos.flatMap(({ casa, fora }) => [casa, fora])
    .map(id => [id, { gols: '', amarelos: '', vermelhos: '' }]))
}
export function temPlacar(cenario: Cenario, jogo: typeof jogos[number]) {
  return cenario[jogo.casa].gols !== '' && cenario[jogo.fora].gols !== ''
}

type Partida = [casa: string, fora: string, golsCasa: number, golsFora: number]
// Jogos anteriores da Série A de 2026 entre os quatro clubes.
const historico: Partida[] = [
  ['gremio', 'botafogo', 5, 3], ['botafogo', 'gremio', 3, 2],
  ['internacional', 'gremio', 0, 0], ['gremio', 'internacional', 1, 1],
  ['mirassol', 'gremio', 2, 1],
  ['botafogo', 'mirassol', 3, 2], ['mirassol', 'botafogo', 2, 0],
  ['internacional', 'mirassol', 1, 2], ['mirassol', 'internacional', 2, 0],
  ['botafogo', 'internacional', 2, 2], ['internacional', 'botafogo', 3, 0],
]
type Time = typeof base[number]
export const saldo = (time: Time) => time.golsPro - time.golsContra
const pontos = (pro: number, contra: number) => pro > contra ? 3 : pro === contra ? 1 : 0
const esportivo = (a: Time, b: Time) =>
  b.pontos - a.pontos || b.vitorias - a.vitorias || saldo(b) - saldo(a) || b.golsPro - a.golsPro
const disciplina = (a: Time, b: Time) => a.vermelhos - b.vermelhos || a.amarelos - b.amarelos

function confronto(a: string, b: string, partidas: Partida[]) {
  let pontosLiquidos = 0
  let saldoDireto = 0
  for (const [casa, fora, x, y] of partidas) {
    if (!((casa === a && fora === b) || (casa === b && fora === a))) continue
    const lado = casa === a ? 1 : -1
    pontosLiquidos += lado * (pontos(x, y) - pontos(y, x))
    saldoDireto += lado * (x - y)
  }
  return pontosLiquidos || saldoDireto
}

export function classificar(cenario: Cenario) {
  const times = base.map(time => ({ ...time }))
  const partidas = [...historico]
  for (const jogo of jogos) {
    if (!temPlacar(cenario, jogo)) continue
    const { casa, fora } = jogo
    const x = Number(cenario[casa].gols)
    const y = Number(cenario[fora].gols)
    partidas.push([casa, fora, x, y])
    for (const time of times.filter(t => t.id === casa || t.id === fora)) {
      const [pro, contra] = time.id === casa ? [x, y] : [y, x]
      time.jogos++
      time.pontos += pontos(pro, contra)
      time.vitorias += Number(pro > contra)
      time.golsPro += pro
      time.golsContra += contra
      time.amarelos += Number(cenario[time.id].amarelos)
      time.vermelhos += Number(cenario[time.id].vermelhos)
    }
  }
  // O confronto direto só vale quando restam exatamente dois clubes no grupo.
  const grupos: Time[][] = []
  for (const time of times.sort(esportivo)) {
    const ultimo = grupos.at(-1)
    if (ultimo && esportivo(ultimo[0], time) === 0) ultimo.push(time)
    else grupos.push([time])
  }
  const resultado: (Time & { posicao: number; ultimaPosicao: number })[] = []
  for (const grupo of grupos) {
    const desempate = (a: Time, b: Time) =>
      (grupo.length === 2 ? confronto(b.id, a.id, partidas) : 0) || disciplina(a, b)
    grupo.sort(desempate)
    let i = 0
    while (i < grupo.length) {
      let fim = i + 1
      while (fim < grupo.length && desempate(grupo[i], grupo[fim]) === 0) fim++
      const posicao = 15 + resultado.length
      const ultimaPosicao = posicao + fim - i - 1
      resultado.push(...grupo.slice(i, fim).map(time => ({ ...time, posicao, ultimaPosicao })))
      i = fim
    }
  }
  return resultado
}
