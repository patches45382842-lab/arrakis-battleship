import { simulateMany } from '../src/game/simulate.ts'

const games = Number(process.argv[2] ?? 500)
const start = performance.now()
const results = simulateMany(games)
const failures = results.filter((r) => r.errors.length > 0)
const tally = { player: 0, ai: 0, draw: 0 }
for (const r of results) if (r.winner) tally[r.winner]++
const avgRounds = results.reduce((n, r) => n + r.rounds, 0) / results.length

console.log(
  `${games} AI-vs-AI games in ${(performance.now() - start).toFixed(0)} ms: ` +
    `side A ${tally.player}, side B ${tally.ai}, draws ${tally.draw}, avg ${avgRounds.toFixed(1)} rounds`,
)
if (failures.length > 0) {
  for (const f of failures.slice(0, 20)) console.error(`seed ${f.seed}: ${f.errors.join('; ')}`)
  console.error(`${failures.length} game(s) had illegal moves or hangs`)
  process.exit(1)
}
console.log('No illegal moves, no hangs.')
