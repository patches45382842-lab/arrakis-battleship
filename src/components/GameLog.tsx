import type { LogEntry } from '../game'

export function GameLog({ entries }: { entries: LogEntry[] }) {
  const recent = entries.slice(-40).reverse()
  return (
    <section className="panel log" aria-labelledby="log-title">
      <h2 id="log-title">Desert log</h2>
      <ol aria-live="polite" aria-relevant="additions">
        {recent.map((e) => (
          <li key={e.id} className={`log-${e.tone}`}>
            <span className="log-round">T{e.round}</span> {e.text}
          </li>
        ))}
      </ol>
    </section>
  )
}
