/** The round buttons of the redesigned pages. */
const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-[26px] py-3.5 text-center text-base leading-tight font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-offset-2'

export const PILL_BLUE = `${BASE} bg-gradient-to-b from-[#3a78da] to-lync-dark text-white hover:shadow-lg focus-visible:ring-lync-dark`
/** For blue, navy and photo backgrounds. */
export const PILL_WHITE = `${BASE} bg-white text-ink hover:bg-cream focus-visible:ring-white focus-visible:ring-offset-brand`
export const PILL_LINE = `${BASE} border-[1.5px] border-white py-3 text-white hover:bg-white/15 focus-visible:ring-white focus-visible:ring-offset-brand`

/** Content width of the redesigned pages. */
export const SHELL = 'mx-auto w-full max-w-[1200px] px-5'
