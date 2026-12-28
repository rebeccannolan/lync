/**
 * "Get to know me": the question cards. Safe to use in the browser.
 * Add or reword lines here, but never change or reuse an `id`: answers are
 * filed under it. Nothing about religion, politics, health, sex, money or addresses.
 */
export const QUESTION_SECTIONS = ['You', 'Madrid', 'Friends', 'Fun'] as const

export type Question = {
  id: string
  section: (typeof QUESTION_SECTIONS)[number]
  text: string
  /** A small example in the empty answer box. */
  example: string
  /** Fits "About ..., “her answer”:" in a message to her. */
  yours: string
  /** Fits "Ask Aoife about ...". */
  hers: string
  /** Ends the suggested first message. Must fit any answer. */
  followUp: string
}

export const LEARN = 'learn'
export const QUESTIONS: Question[] = [
  { id: LEARN, section: 'You', text: 'What do you love learning about?', example: 'Art, mostly the stories behind it', yours: 'what you love learning', hers: 'what she loves learning', followUp: 'how did you get into it?' },
  { id: 'dream', section: 'You', text: 'What’s your biggest dream?', example: 'A tiny bookshop with very good coffee', yours: 'your biggest dream', hers: 'her biggest dream', followUp: 'what would the first step be?' },
  { id: 'fear', section: 'You', text: 'What’s your biggest fear?', example: 'Pigeons. All of them', yours: 'your biggest fear', hers: 'her biggest fear', followUp: 'is there a story behind it?' },
  { id: 'teleport', section: 'You', text: 'If you could teleport anywhere right now, where would you go?', example: 'Lisbon, for a pastel de nata', yours: 'where you’d teleport', hers: 'where she’d teleport', followUp: 'what would you do there first?' },
  { id: 'swap', section: 'You', text: 'A skill I’d swap', example: 'I teach you to braid, you teach me padel', yours: 'the skill you’d swap', hers: 'the skill she’d swap', followUp: 'when do we start?' },
  { id: 'sunday', section: 'Madrid', text: 'My perfect Sunday in Madrid', example: 'Rastro, tortilla, nap, repeat', yours: 'your perfect Sunday', hers: 'her perfect Sunday', followUp: 'can I come along one day?' },
  { id: 'place', section: 'Madrid', text: 'The place I take everyone', example: 'The sunset at Templo de Debod', yours: 'the place you take everyone', hers: 'the place she takes everyone', followUp: 'what makes it so good?' },
  { id: 'before', section: 'Madrid', text: 'Something I want to do before I leave Madrid', example: 'Order in Spanish and get no English back', yours: 'your Madrid wish', hers: 'her Madrid wish', followUp: 'shall we do it together?' },
  { id: 'bite', section: 'Madrid', text: 'The Madrid bite I could eat every day', example: 'Croquetas. Don’t make me choose which', yours: 'your favourite Madrid bite', hers: 'her favourite Madrid bite', followUp: 'where do I find the best one?' },
  { id: 'friendif', section: 'Friends', text: 'You’ll be my friend if…', example: '…you share your fries', yours: 'who gets to be your friend', hers: 'who gets to be her friend', followUp: 'I think we’d get along!' },
  { id: 'role', section: 'Friends', text: 'The friend I am in the group', example: 'The one with snacks and a plan B', yours: 'the friend you are in the group', hers: 'the friend she is in the group', followUp: 'who else do we need?' },
  { id: 'night', section: 'Friends', text: 'My idea of a perfect girls’ night', example: 'Pyjamas, pasta and too much gossip', yours: 'your perfect girls’ night', hers: 'her perfect girls’ night', followUp: 'when is the next one?' },
  { id: 'yes', section: 'Friends', text: 'A plan I always say yes to', example: 'Anything that ends in churros', yours: 'the plan you always say yes to', hers: 'the plan she always says yes to', followUp: 'are you free this week?' },
  { id: 'karaoke', section: 'Fun', text: 'My go to karaoke song', example: 'Dancing Queen, with the moves', yours: 'your karaoke song', hers: 'her karaoke song', followUp: 'solo or duet?' },
  { id: 'day', section: 'Fun', text: 'A small thing that makes my day', example: 'A dog looking out of a café window', yours: 'the small thing that makes your day', hers: 'the small thing that makes her day', followUp: 'did it happen today?' },
  { id: 'hill', section: 'Fun', text: 'A hill I’d die on', example: 'Tortilla needs onion', yours: 'the hill you’d die on', hers: 'the hill she’d die on', followUp: 'tell me why!' },
  { id: 'laugh', section: 'Fun', text: 'The last thing that made me cry laughing', example: 'My first order in Spanish', yours: 'what made you cry laughing', hers: 'what made her cry laughing', followUp: 'I need the whole story!' },
  { id: 'series', section: 'Fun', text: 'The series I can watch again and again', example: 'Gilmore Girls, every autumn', yours: 'the series you watch again and again', hers: 'the series she watches again and again', followUp: 'which episode do I start with?' },
]
export const findQuestion = (id: unknown) => QUESTIONS.find((x) => x.id === id) ?? null

/** Quick picks under the learning question. The only part of the answers that counts for matching. */
export const LEARNING = [
  'Languages', 'History', 'Cooking', 'Art', 'Business', 'Psychology', 'Photography', 'Dance', 'Wine', 'Tech',
  'Science', 'Music', 'Writing', 'Nature',
] as const

export const ANSWERS = { min: 2, max: 5, length: 120, learning: 5 }

/** One answer: `q` is the question's id, `a` her own words. */
export type Answer = { q: string; a: string }

export type Starter = { label: string; quote: string; message: string }

/**
 * Up to two first messages for a new chat, from her own answers. Her words are
 * only ever repeated exactly, between quote marks; nothing is added about her.
 * A fear comes last: not everyone wants to open with it.
 */
export function starters(name: string, answers: Answer[]): Starter[] {
  return answers
    .flatMap(({ q, a }) => {
      const question = findQuestion(q)
      return question ? [{ question, a }] : []
    })
    .sort((x, y) => Number(x.question.id === 'fear') - Number(y.question.id === 'fear'))
    .slice(0, 2)
    .map(({ question, a }) => ({
      label: `Ask ${name} about ${question.hers}`,
      quote: a,
      message: `About ${question.yours}, “${a.replace(/[“”"]/g, '’')}”: ${question.followUp}`,
    }))
}
