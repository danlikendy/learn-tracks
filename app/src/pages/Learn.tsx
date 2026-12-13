import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MarkdownBody } from '../components/MarkdownBody'
import { Select } from '../components/Select'
import { TOPICS, getTopic, notesToc, type TocEntry, type Topic } from '../lib/content'
import { ROADMAP, topicNote, topicPlace } from '../lib/roadmap'
import { loadLastTopic, saveLastTopic } from '../lib/storage'

export function Learn() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('topic')
  const known = TOPICS.some((entry) => entry.id === requested)
  const topic = getTopic(known ? requested : loadLastTopic())
  const place = topicPlace(topic.id)
  const [read, setRead] = useState(0)
  const topicParam = params.get('topic')

  function patch(next: Record<string, string | null>) {
    const copy = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (!value) copy.delete(key)
      else copy.set(key, value)
    }
    setParams(copy, { replace: true })
  }

  useEffect(() => {
    saveLastTopic(topic.id)
    if (topicParam === topic.id) return
    const copy = new URLSearchParams(params)
    copy.set('topic', topic.id)
    setParams(copy, { replace: true })
  }, [topic.id, topicParam, params, setParams])

  const options = ROADMAP.flatMap((stage) =>
    stage.topics.map((entry) => ({
      value: entry.id,
      label: entry.label,
      menu: getTopic(entry.id).title,
      group: stage.title,
    })),
  )

  return (
    <div className="flex flex-col gap-8">
      <div
        className="reading-progress"
        style={{ transform: `scaleX(${read})` }}
        aria-hidden="true"
      />
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            {place
              ? `${place.stageTitle} · ${place.index + 1} из ${place.total}`
              : topic.trackTitle}
          </p>
          <Select
            value={topic.id}
            onChange={(id) => patch({ topic: id })}
            options={options}
          />
        </div>
        <h1 className="mt-4 font-serif text-3xl tracking-tight sm:text-4xl">
          {topic.title}
        </h1>
        {topicNote(topic.id) ? (
          <p className="mt-3 max-w-[46rem] text-base leading-7 text-[var(--muted)]">
            {topicNote(topic.id)}
          </p>
        ) : null}
      </section>
      <NotesPanel topic={topic} onRead={setRead} />
      <TopicPager topic={topic} />
    </div>
  )
}

function notesForStudy(topic: Topic): string {
  const prefix = `# ${topic.title}`
  if (!topic.notes.startsWith(prefix)) return topic.notes
  return topic.notes.slice(prefix.length).replace(/^\n+/, '')
}

const TOC_GROUPS: Record<string, { title: string; headings: string[] }[]> = {
  'numerical-methods': [
    {
      title: 'Прямой метод',
      headings: ['Время обучения линейной регрессии'],
    },
    {
      title: 'Итерации, ошибка и остановка',
      headings: ['Итеративные методы', 'Метод бисекции', 'Сравнение методов'],
    },
    {
      title: 'Градиент',
      headings: [
        'Минимизация функции потерь',
        'Градиент функции',
        'Градиентный спуск',
        'Градиентный спуск для линейной регрессии',
        'Стохастический градиентный спуск',
      ],
    },
    {
      title: 'Где спуск используется',
      headings: [
        'Основы нейронных сетей',
        'Обучение нейронных сетей',
        'Ансамбли и бустинг',
        'Градиентный бустинг',
        'Регуляризация градиентного бустинга',
        'Библиотеки для градиентного бустинга',
        'Проработка запроса',
      ],
    },
  ],
}

function TopicPager({ topic }: { topic: Topic }) {
  const place = topicPlace(topic.id)
  if (!place) return null
  const prev = place.prevId ? getTopic(place.prevId) : null
  const next = place.nextId ? getTopic(place.nextId) : null
  return (
    <div className="flex flex-col gap-4 border-t border-[var(--line)] pt-6">
      {topic.items.length > 0 ? (
        <Link className="text-sm text-[var(--accent)]" to={`/cards?topic=${topic.id}`}>
          Карточки этой темы
        </Link>
      ) : null}
      <nav className="grid gap-3 sm:grid-cols-2">
      {prev ? (
        <Link
          className="rounded-xl border border-[var(--line)] px-4 py-3"
          to={`/learn?topic=${prev.id}`}
        >
          <span className="text-xs text-[var(--muted)]">Назад</span>
          <span className="mt-1 block font-serif">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          className="rounded-xl border border-[var(--line)] px-4 py-3 sm:text-right"
          to={`/learn?topic=${next.id}`}
        >
          <span className="text-xs text-[var(--muted)]">Дальше</span>
          <span className="mt-1 block font-serif">{next.title}</span>
        </Link>
      ) : null}
      </nav>
    </div>
  )
}

function NotesPanel({
  topic,
  onRead,
}: {
  topic: Topic
  onRead: (value: number) => void
}) {
  const source = notesForStudy(topic)
  const toc = useMemo(
    () => notesToc(source).filter((entry) => entry.level === 2),
    [source],
  )
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState<string | null>(null)

  useEffect(() => {
    setQuery('')
    setCurrent(null)
  }, [topic.id])

  useEffect(() => {
    const saved = sessionStorage.getItem(`learn-tracks.scroll.${topic.id}`)
    const onScroll = () => {
      const doc = document.documentElement
      const max = doc.scrollHeight - doc.clientHeight
      onRead(max > 0 ? doc.scrollTop / max : 0)
      sessionStorage.setItem(`learn-tracks.scroll.${topic.id}`, String(doc.scrollTop))
      const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
      const bar = window.matchMedia('(max-width: 1023px)').matches
        ? (document.querySelector('aside')?.getBoundingClientRect().height ?? 0)
        : 0
      const line = headerBottom + bar + 12
      let active: string | null = null
      for (const entry of toc) {
        const node = document.getElementById(entry.id)
        if (node && node.getBoundingClientRect().top <= line) active = entry.id
      }
      setCurrent((prev) => (prev === active ? prev : active))
    }
    const hash = decodeURIComponent(window.location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      if (hash && document.getElementById(hash)) {
        document.getElementById(hash)?.scrollIntoView({ block: 'start' })
      } else {
        window.scrollTo(0, saved ? Number(saved) : 0)
      }
      onScroll()
    })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [topic.id, source, onRead, toc])

  useEffect(() => {
    if (!current) return
    for (const link of document.querySelectorAll<HTMLAnchorElement>(
      `.toc-nav a[href="#${CSS.escape(current)}"]`,
    )) {
      const nav = link.closest<HTMLElement>('.toc-nav')
      if (!nav || nav.offsetParent === null) continue
      const navRect = nav.getBoundingClientRect()
      const linkRect = link.getBoundingClientRect()
      if (linkRect.top < navRect.top || linkRect.bottom > navRect.bottom) {
        nav.scrollTop += linkRect.top - navRect.top - nav.clientHeight / 3
      }
    }
  }, [current])

  const needle = query.trim().toLowerCase()
  const visible = needle
    ? toc.filter((entry) => entry.title.toLowerCase().includes(needle))
    : toc
  const groups = needle ? undefined : TOC_GROUPS[topic.id]
  const used = new Set<string>()
  const grouped = groups?.map((group) => ({
    title: group.title,
    entries: group.headings.flatMap((heading) => {
      const entry = toc.find((item) => item.title === heading)
      if (!entry) return []
      used.add(entry.id)
      return [entry]
    }),
  }))
  const rest = visible.filter((entry) => !used.has(entry.id))

  function pick() {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      document.querySelectorAll('details.toc-fold').forEach((node) => {
        node.removeAttribute('open')
      })
    }
  }

  const nav = (
    <nav className="toc-nav flex max-h-[70vh] flex-col gap-1 overflow-auto text-sm">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Найти раздел"
        aria-label="Найти раздел"
        className="mb-2 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-sm"
      />
      {grouped
        ? grouped.map((group) => (
            <div key={group.title} className="mb-3 flex flex-col gap-1">
              <p className="text-xs text-[var(--fg)]">{group.title}</p>
              {group.entries.map((entry) => (
                <TocLink key={entry.id} entry={entry} current={current} onPick={pick} />
              ))}
            </div>
          ))
        : null}
      {(grouped ? rest : visible).map((entry) => (
        <TocLink key={entry.id} entry={entry} current={current} onPick={pick} />
      ))}
      {visible.length === 0 ? (
        <p className="text-[var(--muted)]">Такого раздела нет.</p>
      ) : null}
    </nav>
  )

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <aside className="sticky top-[var(--header-h,5.5rem)] z-[15] min-w-0 self-start bg-[var(--bg)] lg:top-24 lg:overflow-hidden">
        <details className="toc-fold lg:hidden">
          <summary className="truncate text-sm">
            {toc.find((entry) => entry.id === current)?.title ?? 'Содержание'}
          </summary>
          <div className="mt-3">{nav}</div>
        </details>
        <div className="hidden lg:block">
          <p className="mb-3 text-xs uppercase tracking-wide text-[var(--muted)]">
            Содержание
          </p>
          {nav}
        </div>
      </aside>
      <article className="min-w-0 max-w-full">
        <MarkdownBody source={source} />
      </article>
    </div>
  )
}

function TocLink({
  entry,
  current,
  onPick,
}: {
  entry: TocEntry
  current: string | null
  onPick: () => void
}) {
  return (
    <a
      href={`#${entry.id}`}
      aria-current={current === entry.id ? 'true' : undefined}
      className={entry.level === 1 ? 'text-[var(--fg)]' : 'pl-3 text-[var(--muted)]'}
      onClick={onPick}
    >
      {entry.title}
    </a>
  )
}
