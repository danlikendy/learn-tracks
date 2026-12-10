import { Link } from 'react-router-dom'
import { StudyRoadmap } from '../components/StudyRoute'

export function Roadmaps() {
  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Роадмапы</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Тот же маршрут, что на главной.{' '}
          <Link to="/" className="underline decoration-[var(--line)] underline-offset-4">
            Карта предметов
          </Link>{' '}
          показывает четыре шага сразу, ниже каждый шаг открывает конспект.
        </p>
      </header>
      <StudyRoadmap />
    </div>
  )
}
