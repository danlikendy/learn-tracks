import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { TOPICS } from '../lib/content'
import { ROADMAP } from '../lib/roadmap'
import { loadLastTopic } from '../lib/storage'

type Node = {
  id: string
  label: string
  title?: string
  blurb: string
  topicId?: string
  children: string[]
}

const ROOT_ID = 'ml'

const NODES: Node[] = [
  {
    id: ROOT_ID,
    label: 'Машинное обучение',
    blurb:
      'Четыре предмета по порядку: основания, классическое обучение, представления, язык.',
    children: ROADMAP.map((stage) => stage.id),
  },
  ...ROADMAP.flatMap((stage) => {
    const stageNode: Node = {
      id: stage.id,
      label: stage.title,
      blurb: stage.lead,
      children: stage.topics.map((topic) => topic.id),
    }
    const topics = stage.topics.map((topic) => {
      const found = TOPICS.find((entry) => entry.id === topic.id)
      return {
        id: topic.id,
        label: topic.label,
        title: found?.title,
        blurb: topic.note,
        topicId: topic.id,
        children: [],
      }
    })
    return [stageNode, ...topics]
  }),
]

const BY_ID = new Map(NODES.map((node) => [node.id, node]))
const INITIAL_OPEN = new Set<string>([ROOT_ID, ...ROADMAP.map((stage) => stage.id)])

type Point = { x: number; y: number }

const ORIGIN = 2400
const WORLD = 4800
const GAP = 18

function childrenOf(id: string): string[] {
  return BY_ID.get(id)?.children ?? []
}

function parentOf(id: string): string | undefined {
  for (const node of NODES) {
    if (node.children.includes(id)) return node.id
  }
  return undefined
}

function chipSize(id: string): { w: number; h: number } {
  const label = BY_ID.get(id)?.label ?? id
  const extra = childrenOf(id).length ? 28 : 0
  return { w: Math.max(116, 48 + extra + label.length * 8.6), h: 38 }
}

function visibleFrom(opened: Set<string>): Set<string> {
  const visible = new Set<string>([ROOT_ID])
  for (const id of opened) {
    visible.add(id)
    for (const child of childrenOf(id)) visible.add(child)
  }
  return visible
}

function hits(
  box: { x: number; y: number; w: number; h: number },
  laid: Map<string, Point>,
  skip: string,
): boolean {
  for (const [id, pos] of laid) {
    if (id === skip) continue
    const size = chipSize(id)
    if (
      box.x < pos.x + size.w + GAP &&
      box.x + box.w + GAP > pos.x &&
      box.y < pos.y + size.h + GAP &&
      box.y + box.h + GAP > pos.y
    ) {
      return true
    }
  }
  return false
}

function center(id: string, laid: Map<string, Point>): Point {
  const pos = laid.get(id)
  const size = chipSize(id)
  if (!pos) return { x: 0, y: 0 }
  return { x: pos.x + size.w / 2, y: pos.y + size.h / 2 }
}

function placeChildren(parentId: string, kids: string[], laid: Map<string, Point>) {
  const missing = kids.filter((id) => !laid.has(id))
  if (!missing.length) return
  const origin = center(parentId, laid)
  const ancestor = parentOf(parentId)
  const from = ancestor ? center(ancestor, laid) : { x: 0, y: 1 }
  const base = parentId === ROOT_ID ? -Math.PI / 2 : Math.atan2(origin.y - from.y, origin.x - from.x)
  const span = parentId === ROOT_ID ? Math.PI * 2 : Math.min(Math.PI * 1.35, 0.7 + kids.length * 0.42)
  const start = parentId === ROOT_ID ? -Math.PI / 2 : base - span / 2
  kids.forEach((child, index) => {
    if (laid.has(child)) return
    const size = chipSize(child)
    const angle =
      kids.length === 1 && parentId !== ROOT_ID
        ? base
        : start + ((index + 0.5) / kids.length) * span
    let radius = parentId === ROOT_ID ? 250 : 188
    let next = { x: 0, y: 0, w: size.w, h: size.h }
    for (let step = 0; step < 24; step += 1) {
      next = {
        x: origin.x + Math.cos(angle) * radius - size.w / 2,
        y: origin.y + Math.sin(angle) * radius - size.h / 2,
        w: size.w,
        h: size.h,
      }
      if (!hits(next, laid, child)) break
      radius += 34
    }
    laid.set(child, { x: next.x, y: next.y })
  })
}

function layout(visible: Set<string>, opened: Set<string>, laid: Map<string, Point>) {
  const root = chipSize(ROOT_ID)
  if (!laid.has(ROOT_ID)) laid.set(ROOT_ID, { x: -root.w / 2, y: -root.h / 2 })
  const queue = [ROOT_ID]
  const seen = new Set<string>()
  while (queue.length) {
    const id = queue.shift()!
    if (seen.has(id) || !visible.has(id)) continue
    seen.add(id)
    if (!opened.has(id)) continue
    const kids = childrenOf(id).filter((child) => visible.has(child))
    placeChildren(id, kids, laid)
    for (const child of kids) queue.push(child)
  }
}

export function KnowledgeGraph() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const laidRef = useRef(new Map<string, Point>())
  const camRef = useRef({ x: 0, y: 0, scale: 1 })
  const dragRef = useRef<{ x: number; y: number; camX: number; camY: number } | null>(null)
  const fittedRef = useRef(false)
  const [opened, setOpened] = useState<Set<string>>(() => new Set(INITIAL_OPEN))
  const [reading, setReading] = useState<string | null>(null)
  const [scaleLabel, setScaleLabel] = useState(100)

  const visible = visibleFrom(opened)
  layout(visible, opened, laidRef.current)

  function applyCamera() {
    const world = worldRef.current
    if (!world) return
    const cam = camRef.current
    world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`
  }

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || fittedRef.current) return
    const rect = viewport.getBoundingClientRect()
    camRef.current.x = rect.width / 2 - ORIGIN
    camRef.current.y = rect.height / 2 - ORIGIN
    fittedRef.current = true
    applyCamera()
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const view = viewport

    function onMove(event: PointerEvent) {
      const drag = dragRef.current
      if (!drag) return
      camRef.current.x = drag.camX + event.clientX - drag.x
      camRef.current.y = drag.camY + event.clientY - drag.y
      applyCamera()
    }

    function onUp() {
      dragRef.current = null
    }

    function onWheel(event: WheelEvent) {
      if ((event.target as HTMLElement).closest('[data-scroll]')) return
      event.preventDefault()
      const rect = view.getBoundingClientRect()
      const cam = camRef.current
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const next = Math.min(1.6, Math.max(0.45, cam.scale * (event.deltaY > 0 ? 0.92 : 1.08)))
      const wx = (px - cam.x) / cam.scale
      const wy = (py - cam.y) / cam.scale
      cam.scale = next
      cam.x = px - wx * next
      cam.y = py - wy * next
      applyCamera()
      setScaleLabel(Math.round(next * 100))
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    view.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      view.removeEventListener('wheel', onWheel)
    }
  }, [])

  function zoomBy(factor: number) {
    const viewport = viewportRef.current
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const cam = camRef.current
    const px = rect.width / 2
    const py = rect.height / 2
    const next = Math.min(1.6, Math.max(0.45, cam.scale * factor))
    const wx = (px - cam.x) / cam.scale
    const wy = (py - cam.y) / cam.scale
    cam.scale = next
    cam.x = px - wx * next
    cam.y = py - wy * next
    applyCamera()
    setScaleLabel(Math.round(next * 100))
  }

  function toggle(id: string) {
    setOpened((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        const stack = [id]
        while (stack.length) {
          const current = stack.pop()!
          next.delete(current)
          for (const child of childrenOf(current)) stack.push(child)
        }
      } else {
        next.add(id)
      }
      return next
    })
    if (reading && (reading === id || parentOf(reading) === id)) setReading(null)
  }

  function nodeStyle(id: string): CSSProperties {
    const pos = laidRef.current.get(id) ?? { x: 0, y: 0 }
    const size = chipSize(id)
    const open = reading === id
    return {
      left: ORIGIN + pos.x,
      top: ORIGIN + pos.y,
      width: open ? 320 : size.w,
      height: open ? 250 : size.h,
      borderRadius: open ? '1rem' : '999px',
      zIndex: open ? 8 : 1,
    }
  }

  const last = TOPICS.find((topic) => topic.id === loadLastTopic())

  const edges: { source: string; target: string }[] = []
  for (const id of visible) {
    const parent = parentOf(id)
    if (parent && visible.has(parent)) edges.push({ source: parent, target: id })
  }

  return (
    <div
      ref={viewportRef}
      className="relative h-full min-h-[70vh] cursor-grab overflow-hidden active:cursor-grabbing"
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('[data-node]')) return
        dragRef.current = {
          x: event.clientX,
          y: event.clientY,
          camX: camRef.current.x,
          camY: camRef.current.y,
        }
      }}
    >
      <div
        ref={worldRef}
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: WORLD, height: WORLD }}
      >
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={WORLD} height={WORLD}>
          {edges.map((edge) => {
            const a = center(edge.source, laidRef.current)
            const b = center(edge.target, laidRef.current)
            return (
              <line
                key={`${edge.source}>${edge.target}`}
                x1={ORIGIN + a.x}
                y1={ORIGIN + a.y}
                x2={ORIGIN + b.x}
                y2={ORIGIN + b.y}
                stroke="var(--line)"
                strokeWidth="1.15"
              />
            )
          })}
        </svg>
        {[...visible].map((id) => {
          const node = BY_ID.get(id)
          if (!node) return null
          const kids = node.children.length > 0
          const open = opened.has(id)
          return (
            <div
              key={id}
              data-node
              className={`kg-card ${reading === id ? 'kg-card-open' : ''}`}
              style={nodeStyle(id)}
            >
              <div
                role="button"
                tabIndex={0}
                className="kg-card-head"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setReading((current) => (current === id ? null : id))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setReading((current) => (current === id ? null : id))
                  }
                }}
              >
                <span className="kg-card-label font-serif text-[13px] leading-none">{node.label}</span>
                {kids ? (
                  <button
                    type="button"
                    className="kg-mark"
                    aria-label={open ? 'Свернуть' : 'Раскрыть'}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation()
                      toggle(id)
                    }}
                  >
                    {open ? '−' : '+'}
                  </button>
                ) : null}
              </div>
              {reading === id ? (
                <div
                  data-scroll
                  className="kg-card-body"
                  onWheel={(event) => event.stopPropagation()}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  {node.title && node.title !== node.label ? (
                    <p className="font-serif text-sm leading-5">{node.title}</p>
                  ) : null}
                  <p className="mt-2 text-sm leading-6">{node.blurb}</p>
                  {node.topicId ? (
                    <Link
                      className="mt-3 inline-block text-sm text-[var(--accent)]"
                      to={`/learn?topic=${node.topicId}`}
                    >
                      Конспект
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
      {last ? (
        <Link
          to={`/learn?topic=${last.id}`}
          className="absolute bottom-3 left-3 z-10 max-w-[16rem] rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span className="text-xs text-[var(--muted)]">Продолжить</span>
          <span className="mt-1 block font-serif text-sm leading-5">{last.title}</span>
        </Link>
      ) : null}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-sm"
          onClick={() => zoomBy(0.9)}
        >
          −
        </button>
        <span className="text-xs text-[var(--muted)]">{scaleLabel}%</span>
        <button
          type="button"
          className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-sm"
          onClick={() => zoomBy(1.1)}
        >
          +
        </button>
      </div>
    </div>
  )
}
