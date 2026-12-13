import { Link } from 'react-router-dom'
import { TOPICS, type Topic } from '../lib/content'
import { ROADMAP } from '../lib/roadmap'

function topicById(id: string): Topic | undefined {
  return TOPICS.find((topic) => topic.id === id)
}

function stageTopics(stageId: string): { topic: Topic; note: string }[] {
  const stage = ROADMAP.find((entry) => entry.id === stageId)
  if (!stage) return []
  return stage.topics.flatMap((entry) => {
    const topic = topicById(entry.id)
    return topic ? [{ topic, note: entry.note }] : []
  })
}

export function SubjectMap() {
  return (
    <section aria-labelledby="subject-map-title">
      <h2 id="subject-map-title" className="font-serif text-2xl">
        Карта предметов
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
        Четыре предмета по порядку. Название темы открывает её конспект.
      </p>
      <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ROADMAP.map((stage, index) => (
          <li key={stage.id} className="rounded-3xl border border-[var(--line)] p-5">
            <a href={`#stage-${stage.id}`} className="block">
              <span className="font-serif text-2xl text-[var(--muted)]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 font-serif text-xl">
                {stage.title}
                <span className="mt-1 block font-sans text-sm font-normal text-[var(--muted)]">
                  {stage.term}
                </span>
              </h3>
            </a>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{stage.lead}</p>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {stageTopics(stage.id).map(({ topic }) => (
                <li key={topic.id}>
                  <Link
                    to={`/learn?topic=${topic.id}`}
                    className="underline decoration-[var(--line)] underline-offset-4"
                  >
                    {topic.title}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function StudyRoadmap() {
  return (
    <section aria-labelledby="study-roadmap-title" className="flex flex-col gap-10">
      <header>
        <h2 id="study-roadmap-title" className="font-serif text-2xl">
          Маршрут
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Тот же порядок, что на карте. Конспект — связный текст темы, карточки — теория и практика.
        </p>
      </header>
      {ROADMAP.map((stage, index) => {
        const rows = stageTopics(stage.id)
        return (
          <section key={stage.id} id={`stage-${stage.id}`} className="scroll-mt-24">
            <h3 className="font-serif text-2xl">
              <span className="mr-3 text-[var(--muted)]">
                {String(index + 1).padStart(2, '0')}
              </span>{' '}
              {stage.title}{' '}
              <span className="font-sans text-base font-normal text-[var(--muted)]">
                ({stage.term})
              </span>
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{stage.lead}</p>
            <ol className="mt-6 flex flex-col gap-4">
              {rows.map(({ topic, note }, topicIndex) => {
                const theory = topic.items.filter((item) => item.kind === 'theory')
                const practice = topic.items.filter((item) => item.kind === 'practice')
                return (
                  <li
                    key={topic.id}
                    className="rounded-3xl border border-[var(--line)] p-5"
                  >
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-serif text-2xl text-[var(--muted)]">
                        {String(topicIndex + 1).padStart(2, '0')}
                      </span>
                      <h4 className="font-serif text-xl">{topic.title}</h4>
                      {topic.trackTitle !== topic.title ? (
                        <span className="text-xs text-[var(--muted)]">{topic.trackTitle}</span>
                      ) : null}
                    </div>
                    <p className="mt-2 max-w-2xl text-sm leading-6">{note}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-sm">
                      <Link
                        to={`/learn?topic=${topic.id}`}
                        className="rounded-full bg-[var(--fg)] px-3 py-1 text-[var(--bg)]"
                      >
                        Конспект
                      </Link>
                      <Link
                        to={`/cards?topic=${topic.id}`}
                        className="rounded-full border border-[var(--line)] px-3 py-1"
                      >
                        Теория · {theory.length}
                      </Link>
                      <Link
                        to={`/cards?topic=${topic.id}&kind=practice`}
                        className="rounded-full border border-[var(--line)] px-3 py-1"
                      >
                        Практика · {practice.length}
                      </Link>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </section>
  )
}
