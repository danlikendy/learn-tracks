import { Link } from 'react-router-dom'
import { KnowledgeGraph } from '../components/KnowledgeGraph'
import { TRACKS, TRACK_TITLE } from '../lib/content'

export function Home() {
  return (
    <div className="-mx-4 h-[calc(100svh-7.5rem)] sm:mx-0">
      <div className="absolute inset-0 -mx-4 sm:mx-0">
        <div className="h-full rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-6 sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">{TRACK_TITLE}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
                Карта знаний по машинному обучению. Каждый узел — это раздел с конспектом,
                карточками теории и практики. Начните с выбранного модуля и изучайте
                материал по порядку.
              </p>
            </div>
            <div className="mt-4 sm:mt-0 sm:w-64">
              <Link
                to="/learn?topic=ida"
                className="inline-flex items-center rounded-full bg-[var(--fg)] px-4 py-2 text-sm text-[var(--bg)]"
              >
                <span className="mr-2">▶</span>
                Начать с Data Science
              </Link>
            </div>
          </div>
          <div className="mt-6 border-t border-[var(--line)] pt-6">
            <h2 className="font-serif text-xl">Модули</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {TRACKS.map((track) => (
                <li key={track.id}>
                  <Link
                    to={`/learn?topic=all&track=${track.id}`}
                    className="rounded-xl border border-[var(--line)] p-3 text-sm transition hover:border-[var(--accent)]"
                  >
                    <span className="font-serif">{track.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <KnowledgeGraph />
    </div>
  )
}
