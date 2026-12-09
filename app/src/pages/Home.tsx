import { StudyRoadmap, SubjectMap } from '../components/StudyRoute'

export function Home() {
  return (
    <div className="flex flex-col gap-14">
      <header>
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Машинное обучение</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Маршрут идёт от оснований к языку: вероятность и численные методы (numerical methods),
          классическое обучение (classical machine learning), представления (representations)
          текста, изображения и ряда, затем языковая модель (language model) и поиск по
          документам (RAG).
        </p>
      </header>
      <SubjectMap />
      <StudyRoadmap />
    </div>
  )
}
