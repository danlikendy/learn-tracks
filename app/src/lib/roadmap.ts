export type RoadStage = {
  id: string
  title: string
  term: string
  lead: string
  topics: { id: string; label: string; note: string }[]
}

/**
 * Study order for the home subject map.
 * A course is a source for a topic, not a separate track.
 */
export const ROADMAP: RoadStage[] = [
  {
    id: 'foundations',
    title: 'Основания',
    term: 'foundations',
    lead: 'Вероятность, распределение и численный поиск минимума. На этом языке записаны метрика и обучение.',
    topics: [
      {
        id: 'statistics',
        label: 'Статистика',
        note: 'Вероятность (probability), распределения и проверка гипотез (hypothesis testing).',
      },
      {
        id: 'numerical-methods',
        label: 'Численные методы',
        note: 'Сложность прямого метода, бисекция и градиентный спуск (gradient descent).',
      },
    ],
  },
  {
    id: 'classical',
    title: 'Классическое обучение',
    term: 'classical machine learning',
    lead: 'Зависимость восстанавливают по выборке с известным ответом, затем переводят качество модели в метрику продукта.',
    topics: [
      {
        id: 'ida',
        label: 'Анализ данных',
        note: 'Постановка задачи, обучение с учителем (supervised learning) и без учителя (unsupervised learning).',
      },
      {
        id: 'linear-models',
        label: 'Линейные модели',
        note: 'Линейная регрессия (linear regression), логистическая регрессия (logistic regression) и метрики.',
      },
      {
        id: 'supervised-quality',
        label: 'Качество модели',
        note: 'Зазор, регуляризация (regularization) и проверка качества на отложенной выборке.',
      },
      {
        id: 'ml-business',
        label: 'Бизнес-метрики',
        note: 'Воронка, денежные метрики и A/B-тест.',
      },
    ],
  },
  {
    id: 'representations',
    title: 'Представления',
    term: 'representations',
    lead: 'Модель строит представление объекта, когда тот не сводится к короткому числовому вектору: текст, изображение, временной ряд.',
    topics: [
      {
        id: 'deep-learning',
        label: 'Нейросети',
        note: 'Нейрон, обратное распространение ошибки (backpropagation) и PyTorch.',
      },
      {
        id: 'nlp',
        label: 'Тексты',
        note: 'Мешок слов, TF-IDF и эмбеддинги (embeddings), вплоть до BERT.',
      },
      {
        id: 'computer-vision',
        label: 'Зрение',
        note: 'Пиксель, свёртка (convolution), детекция и сегментация.',
      },
      {
        id: 'time-series',
        label: 'Временные ряды',
        note: 'Стационарность, лаги и прогноз временного ряда (time series).',
      },
    ],
  },
  {
    id: 'language',
    title: 'Язык',
    term: 'language',
    lead: 'Языковая модель задаёт вероятность следующего токена. Поиск по документам подставляет факт, которого нет в весах.',
    topics: [
      {
        id: 'llm',
        label: 'Языковые модели',
        note: 'Вероятность следующего токена (token), внимание (attention) и генерация.',
      },
      {
        id: 'rag',
        label: 'RAG',
        note: 'Поиск фрагмента документа и ответ, который на этот фрагмент опирается (retrieval-augmented generation).',
      },
    ],
  },
]

export function topicNote(id: string): string | null {
  for (const stage of ROADMAP) {
    const topic = stage.topics.find((entry) => entry.id === id)
    if (topic) return topic.note
  }
  return null
}

export function topicPlace(id: string): {
  index: number
  total: number
  stageTitle: string
  prevId?: string
  nextId?: string
} | null {
  const ids = ROADMAP.flatMap((stage) =>
    stage.topics.map((topic) => ({ id: topic.id, stageTitle: stage.title })),
  )
  const index = ids.findIndex((topic) => topic.id === id)
  if (index < 0) return null
  return {
    index,
    total: ids.length,
    stageTitle: ids[index].stageTitle,
    prevId: ids[index - 1]?.id,
    nextId: ids[index + 1]?.id,
  }
}
