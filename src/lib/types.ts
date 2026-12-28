export type QuizAnswer = {
  step: number
  questionId: string
  answer: string | string[]
}

export type QuizResult = {
  answers: QuizAnswer[]
  recommendedEvents: string[]
  leadInfo?: {
    name: string
    email: string
    phone?: string
    nationality: string
  }
}

export type Event = {
  id: string
  title: string
  date: Date
  location: string
  /** For the pin: "Malasaña, Madrid". */
  where?: string
  category: 'Wellness' | 'Social' | 'Adventure' | 'Creative' | 'Nightlife'
  spotsLeft: number
  /** When Acuity said so (ms). */
  checkedAt?: number
  image: string
  price: string
  description: string
  highlights?: string[]
  schedulingUrl?: string
  /** How long it lasts, from Acuity. */
  minutes?: number
  /** The event's own page on this site. */
  pageHref?: string
  /** Country codes of the girls who booked, most common first. Only from 3 answers. */
  countries?: string[]
}

export type Testimonial = {
  name: string
  quote: string
  stars: number
  role?: string
  img?: string
}

export type FAQ = {
  question: string
  answer: string
}
