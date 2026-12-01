import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import './style.css'
import { cenarioInicial, classificar, jogos, nomes, saldo, temPlacar } from './simulacao'
import type { Cenario, Entrada } from './simulacao'

const tabelaCBF = 'https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/2026'
const regulamento = 'https://stcbfsiteprdimgbrs.blob.core.windows.net/img-site/cdn/REC_Brasileiro_Serie_A_2026_c984f8cf05.pdf#page=10'

function Escudo({ id }: { id: string }) {
  return <img className="escudo" src={'/imagens/' + id + '.png'} alt="" />
}
function Clube({ id }: { id: string }) {
  return <div className="clube"><Escudo id={id} /><strong>{nomes[id]}</strong></div>
}
function Campo({ valor, onChange, titulo, placar = false }: {
  valor: string; onChange: (v: string) => void; titulo: string; placar?: boolean
}) {
  return <input className={placar ? 'gols' : 'cartao-input'} type="text" inputMode="numeric"
    pattern="[0-9]*" maxLength={3} aria-label={titulo} placeholder={placar ? '–' : '0'} value={valor}
    onFocus={e => e.currentTarget.select()}
    onChange={e => { if (/^\d{0,3}$/.test(e.target.value)) onChange(e.target.value) }} />
}
type Alterar = (id: string, campo: keyof Entrada, valor: string) => void
function Jogo({ jogo, cenario, alterar }: { jogo: typeof jogos[number]; cenario: Cenario; alterar: Alterar }) {
  const { casa, fora, estadio, cidade } = jogo
  const lados = [casa, fora]
  return <article className="jogo" aria-label={nomes[casa] + ' contra ' + nomes[fora]}>
    <header className="jogo-topo"><span><i className="pin" />{estadio}</span><span>{cidade}</span></header>
    <div className="confronto"><Clube id={casa} />
      <div className="placar">
        <Campo placar titulo={'Gols do ' + nomes[casa]} valor={cenario[casa].gols} onChange={v => alterar(casa, 'gols', v)} />
        <span aria-hidden="true">×</span>
        <Campo placar titulo={'Gols do ' + nomes[fora]} valor={cenario[fora].gols} onChange={v => alterar(fora, 'gols', v)} />
      </div><Clube id={fora} />
    </div>
    <details className="cartoes"><summary><span className="icone-cartoes" aria-hidden="true" />Cartões da partida
      <span className="chevron" /></summary>
      <div className="cartoes-grid"><span />{lados.map(id => <strong key={id}>{nomes[id]}</strong>)}
        {(['amarelos', 'vermelhos'] as const).map(tipo =>
          <div className="linha-cartoes" key={tipo}><span><i className={'mini ' + tipo} />{tipo === 'amarelos' ? 'Amarelos' : 'Vermelhos'}</span>
            {lados.map(id => <Campo key={id} titulo={'Cartões ' + tipo + ' do ' + nomes[id]} valor={cenario[id][tipo]} onChange={v => alterar(id, tipo, v)} />)}
          </div>)}
      </div>
    </details>
  </article>
}

function App() {
  const [cenario, setCenario] = useState(cenarioInicial)
  const linhas = classificar(cenario)
  const completos = jogos.filter(jogo => temPlacar(cenario, jogo)).length
  const alterado = Object.values(cenario).some(time => Object.values(time).some(Boolean))
  const sorteio = linhas.some(t => t.posicao !== t.ultimaPosicao)
  const alterar: Alterar = (id, campo, valor) => setCenario(atual => ({
    ...atual, [id]: { ...atual[id], [campo]: valor },
  }))
  return <>
    <header className="masthead"><div className="container mast-inner">
      <div className="marca"><i className="marca-icon" aria-hidden="true"><b /></i>LINHA DE CORTE</div>
      <div className="temporada"><span className="temporada-label">Campeonato Brasileiro</span><b>SÉRIE A</b><span>2026</span></div>
    </div></header>
    <main>
      <section className="hero"><div className="container hero-inner">
        <div className="rodada"><i />38ª RODADA</div>
        <h1>Simulador da <em>permanência</em></h1>
        <p>Teste placares e cartões e veja quem fica fora do Z4.</p>
      </div></section>
      <div className="container layout">
        <section className="jogos" aria-labelledby="jogos-titulo">
          <div className="section-top"><h2 id="jogos-titulo">Jogos da rodada</h2><span className="contador" role="status">{completos} de 3 simulados</span></div>
          <p className="subtitulo">2 de dezembro de 2026 · 21h30 (Brasília)</p>
          {jogos.map(jogo => <Jogo key={jogo.casa} jogo={jogo} cenario={cenario} alterar={alterar} />)}
        </section>
        <section className="tabela-area" aria-labelledby="tabela-titulo">
          <div className="section-top"><h2 id="tabela-titulo">Classificação simulada</h2>
            <button className="limpar" disabled={!alterado} onClick={() => setCenario(cenarioInicial())}><span aria-hidden="true">↺</span> Limpar</button></div>
          <p className="subtitulo">Projeção entre os quatro clubes do 15º ao 18º lugar.</p>
          <div className="painel">
            <div className="tabela-scroll"><table><caption className="sr-only">Projeção da disputa pela permanência</caption>
              <thead><tr>{[['Pos.', 'Posição no recorte'], ['Clube','Clube'], ['PTS','Pontos'], ['V','Vitórias'], ['SG','Saldo de gols'], ['GP','Gols pró'], ['CV','Cartões vermelhos'], ['CA','Cartões amarelos']].map(([sigla, texto]) =>
                <th key={sigla} scope="col" title={texto}>{sigla}</th>)}</tr></thead>
              <tbody>{linhas.map(t => {
                const indefinido = t.posicao <= 16 && t.ultimaPosicao >= 17
                const faixa = indefinido ? 'indefinido' : t.posicao >= 17 ? 'zona' : 'fora'
                return <tr key={t.id} className={faixa}>
                  <td className="pos" title={t.ultimaPosicao !== t.posicao ? 'Empate até o sorteio' : undefined}>{t.posicao}º{t.ultimaPosicao !== t.posicao && '*'}</td>
                  <th scope="row"><div className="nome-time"><Escudo id={t.id} />{t.nome}</div></th>
                  <td className="pts">{t.pontos}</td><td>{t.vitorias}</td><td>{saldo(t)}</td><td>{t.golsPro}</td><td>{t.vermelhos}</td><td>{t.amarelos}</td>
                </tr>
              })}</tbody></table></div>
            <div className="legenda"><span><i />Fora do Z4</span><span><i />Zona de rebaixamento</span></div>
            {sorteio && <p className="aviso" role="status">* Empate em todos os critérios neste cenário. A ordem entre os clubes empatados depende de sorteio.</p>}
          </div>
          <div className="regras"><h3 id="criterios-titulo"><span className="info" aria-hidden="true">i</span>Critérios de desempate</h3>
            <table aria-labelledby="criterios-titulo">
              <thead><tr><th scope="col">Ordem</th><th scope="col">Critério</th></tr></thead>
              <tbody>{[
                'Mais vitórias.',
                'Maior saldo de gols.',
                'Mais gols marcados.',
                'Confronto direto, apenas entre dois clubes.',
                'Menos cartões vermelhos.',
                'Menos cartões amarelos.',
                'Sorteio.',
              ].map((criterio, i) => <tr key={criterio}><th scope="row">{i + 1}º</th><td>{criterio}</td></tr>)}</tbody>
            </table>
            <a href={regulamento} target="_blank" rel="noreferrer">Regulamento da CBF</a>
          </div>
          <p className="nota">A projeção parte da 37ª rodada e considera apenas os três jogos ao lado. Preencha os dois placares de cada partida para incluir seus gols e cartões. Cartões em branco valem zero.</p>
        </section>
      </div>
    </main>
    <footer><div className="container"><span>Linha de Corte · Brasileirão 2026</span><a href={tabelaCBF} target="_blank" rel="noreferrer">Fonte dos dados · CBF</a></div></footer>
  </>
}
createRoot(document.getElementById('root')!).render(<App />)
