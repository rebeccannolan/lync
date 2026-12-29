/** Choices and wording limits for the Friends area. Safe to use in the browser. */

/**
 * "What you like", by heading. Add, move or reorder freely, but never rename or
 * remove one: saved profiles hold these exact words. No politics or health, and one
 * neutral line for faith (owner, December 2026): never a religion by name.
 */
export const HOBBY_GROUPS = {
  Outdoors: ['Surfing', 'Hiking', 'Skiing + snowboarding', 'Climbing', 'Camping', 'Beach days', 'Paddleboarding', 'Kayaking', 'Sailing', 'Diving', 'Snorkelling', 'Wild swimming', 'Horse riding', 'Picnics', 'Long walks', 'Cycling', 'Stargazing', 'Sunsets'],
  'Sports + fitness': ['Gym', 'Pilates', 'Yoga', 'Running', 'Padel', 'Tennis', 'Football', 'Volleyball', 'Basketball', 'Swimming', 'Boxing', 'Barre', 'Martial arts', 'Weightlifting', 'HIIT', 'CrossFit', 'Spinning', 'Ballet', 'Gymnastics', 'Pole fitness', 'Roller skating', 'Ice skating', 'Badminton', 'Golf', 'Rugby', 'Triathlons', 'Formula 1', 'Watching sports'],
  'Madrid life': ['El Rastro', 'Retiro park', 'Terrazas', 'Tapas', 'Flamenco', 'Rooftops', 'Sunday vermouth', 'Churros', 'Food markets', 'Free museum hours', 'Hidden corners', 'Neighbourhood fiestas', 'Spanish cinema'],
  Travel: ['Weekend trips', 'Day trips', 'Backpacking', 'Solo travel', 'Road trips', 'City breaks', 'Group trips', 'Train trips', 'Island hopping', 'Small villages', 'Theme parks'],
  Music: ['Live music', 'Concerts', 'Festivals', 'DJ sets', 'Playing an instrument', 'Singing', 'Pop music', 'Rock music', 'Indie music', 'Reggaeton', 'R&B', 'Hip-hop', 'Afrobeats', 'K-pop', 'Techno', 'House music', 'Jazz', 'Classical music', 'Country music', 'Vinyl records', 'Making playlists'],
  'Going out': ['Dancing', 'Salsa + bachata', 'Swing dancing', 'Clubbing', 'Day parties', 'Cocktail bars', 'Karaoke', 'Pub quizzes', 'Comedy nights', 'Drag shows', 'Open mic nights', 'Bowling', 'Escape rooms'],
  'Food + drink': ['Coffee', 'Matcha', 'Tea', 'Brunch', 'Trying new restaurants', 'Cooking', 'Baking', 'Bakeries', 'Wine', 'Craft beer', 'Alcohol-free plans', 'Street food', 'Vegan food', 'Vegetarian food', 'Healthy recipes', 'Spicy food', 'Sushi', 'Pizza', 'Mexican food', 'Cheese', 'Chocolate', 'Ice cream', 'Hosting dinners'],
  'Arts + crafts': ['Crafts', 'Photography', 'Film cameras', 'Painting', 'Drawing', 'Pottery', 'Crochet + knitting', 'Sewing', 'Embroidery', 'Jewellery making', 'Scrapbooking', 'Candle making', 'Flower arranging', 'DIY projects', 'Writing', 'Poetry', 'Interior design'],
  Culture: ['Museums', 'Art galleries', 'Street art', 'Architecture', 'History', 'Theatre', 'Musicals', 'Psychology'],
  'Books, films + series': ['Books', 'Book clubs', 'Romance books', 'Fantasy books', 'Thrillers', 'Manga', 'Audiobooks', 'Films', 'Romcoms', 'Horror films', 'Documentaries', 'Disney films', 'Series', 'Anime', 'K-dramas', 'Period dramas', 'Reality TV', 'True crime', 'Sci-fi'],
  Games: ['Board games', 'Card games', 'Gaming', 'Chess', 'Puzzles', 'Lego', 'Crosswords', 'Role-playing games', 'Murder mystery games'],
  'Beauty + fashion': ['Beauty + skincare', 'Make-up', 'Hair styling', 'Nails', 'Perfume', 'Fashion', 'Shopping', 'Thrifting', 'Jewellery', 'Sustainable fashion', 'Tattoos'],
  'Wellness + easy days': ['Wellness', 'Meditation', 'Journaling', 'Self-care', 'Spa days', 'Saunas + cold plunges', 'Personal growth', 'Slow living', 'Manifesting', 'Astrology', 'Tarot', 'Nights in'],
  'Animals + plants': ['Dogs', 'Cats', 'Small pets', 'Pet sitting', 'Wildlife', 'Birdwatching', 'Gardening', 'House plants'],
  'Faith + giving back': ['Volunteering', 'Faith + spirituality', 'Charity events', 'Beach clean-ups', 'Sustainability'],
  Languages: ['Languages', 'Learning Spanish', 'Learning French', 'Learning Italian', 'Learning German', 'Learning Portuguese', 'Learning Korean', 'Learning Japanese', 'Learning Mandarin', 'Learning Arabic', 'Sign language'],
  'Study + career': ['Entrepreneurship', 'Marketing', 'Investing', 'Networking', 'Study sessions', 'Working from cafés', 'Public speaking', 'Event planning', 'Teaching', 'Science', 'Medicine', 'Engineering', 'Law', 'Journalism'],
  'Tech + content': ['Tech', 'Coding', 'AI tools', 'Web design', 'Content creation', 'TikTok', 'YouTube', 'Podcasts', 'Vlogging', 'Video editing', 'Social media'],
} as const
export const HOBBIES = Object.values(HOBBY_GROUPS).flat()
type Hobby = (typeof HOBBIES)[number]

/** "What kind of friend?", with the same rule. Each one has its own sentence in match.ts. */
export const FRIEND_GROUPS = {
  'Every day': ['Coffee', 'Brunch friends', 'Dinner friends', 'Exploring Madrid', 'Picnic friends', 'Shopping friends', 'Dog walks'],
  Active: ['Gym buddy', 'Sports buddy', 'Running buddy', 'Hiking buddy', 'Surf buddy', 'Wellness friends'],
  'Trips + adventure': ['Travel buddy', 'Weekend trips', 'Adventure buddy', 'Beach + pool days'],
  'Going out + culture': ['Nights out', 'Concerts + festivals', 'Movie nights', 'Museum + culture friends', 'Book club', 'Creative friends'],
  'Work + languages': ['Study or work buddy', 'Founder friends', 'Networking', 'Language exchange'],
  'Your people': ['A close friend', 'A small friend group', 'Friends who live nearby', 'Friends who are new here too', 'Flatmate'],
} as const
export const LOOKING_FOR = Object.values(FRIEND_GROUPS).flat()

/** Names and short forms that keep their capital in the middle of a sentence. */
const KEEP_CAPITAL = new Set<string>([
  'Pilates', 'DJ sets', 'HIIT', 'CrossFit', 'Formula 1', 'El Rastro', 'Retiro park', 'Spanish cinema', 'R&B', 'K-pop', 'Mexican food', 'DIY projects',
  'Disney films', 'K-dramas', 'Lego', 'AI tools', 'TikTok', 'YouTube',
] satisfies Hobby[])
/** A hobby inside a sentence: "the gym", "DJ sets", "learning Spanish", "surfing". */
export const hobbyWord = (h: string) => (h === 'Gym' ? 'the gym' : KEEP_CAPITAL.has(h) ? h : h.charAt(0).toLowerCase() + h.slice(1))

/** She picks one or two. */
export const TYPES = ['Studying abroad', 'Working in Madrid', 'Digital nomad', 'Entrepreneur', 'Local', 'Moving soon'] as const

/**
 * Group chats (off unless FRIENDS_GROUPS=on), in the order they are shown. Add or rename lines here; the team
 * opens and closes each one with the switches at /admin/friends (a new group
 * starts closed). Never change or reuse a `slug` once a group has messages:
 * that is how they are filed.
 */
export type Group = {
  slug: string
  section: (typeof SECTIONS)[number]
  name: string
  emoji: string
  /** One short line, about 30 letters. */
  about: string
  /** Suggested to girls with this type, these hobbies, or who are new in town. */
  fits: { type?: (typeof TYPES)[number]; hobbies?: Hobby[]; newcomers?: boolean }
  /** Adds the "meet safely" line to the join screen. */
  meetSafely?: boolean
}
export const SECTIONS = ['Your life here', 'Things to do', 'Help'] as const
export const MEET_SAFELY = 'Meeting up? Pick a public place the first time, and tell a friend where you are.'
export const GROUPS: Group[] = [
  { slug: 'study-abroad', section: 'Your life here', name: 'Study abroad', emoji: '📚', about: 'classes, flats and Erasmus life', fits: { type: 'Studying abroad' } },
  { slug: 'working-in-madrid', section: 'Your life here', name: 'Working in Madrid', emoji: '💼', about: 'office stories and after-work', fits: { type: 'Working in Madrid' } },
  { slug: 'digital-nomads', section: 'Your life here', name: 'Digital nomads', emoji: '💻', about: 'good wifi, better company', fits: { type: 'Digital nomad' } },
  { slug: 'entrepreneurs', section: 'Your life here', name: 'Entrepreneurs', emoji: '💡', about: 'ideas, doubts and small wins', fits: { type: 'Entrepreneur', hobbies: ['Entrepreneurship', 'Marketing', 'Investing', 'Networking'] } },
  { slug: 'locals', section: 'Your life here', name: 'Locals', emoji: '💛', about: 'girls who know the city', fits: { type: 'Local' } },
  { slug: 'moving-soon', section: 'Your life here', name: 'Moving soon', emoji: '🧳', about: 'questions before you land', fits: { type: 'Moving soon' } },
  { slug: 'travel', section: 'Things to do', name: 'Travel + weekend trips', emoji: '🚆', about: 'who’s in for Saturday?', fits: { hobbies: ['Day trips', 'Weekend trips', 'Backpacking', 'Solo travel', 'Road trips', 'City breaks', 'Group trips', 'Photography'] }, meetSafely: true },
  { slug: 'going-out', section: 'Things to do', name: 'Going out', emoji: '🪩', about: 'dancing, concerts, late dinners', fits: { hobbies: ['Dancing', 'Live music', 'Concerts', 'Festivals', 'DJ sets', 'Flamenco', 'Salsa + bachata', 'Karaoke', 'Rooftops', 'Wine'] }, meetSafely: true },
  { slug: 'coffee-brunch', section: 'Things to do', name: 'Coffee + brunch', emoji: '🥐', about: 'slow mornings, good tostadas', fits: { hobbies: ['Coffee', 'Brunch', 'Baking', 'Matcha', 'Trying new restaurants'] } },
  { slug: 'fitness-hikes', section: 'Things to do', name: 'Fitness + hikes', emoji: '👟', about: 'gym, pilates, runs, the sierra', fits: { hobbies: ['Gym', 'Pilates', 'Yoga', 'Running', 'Hiking', 'Padel', 'Tennis', 'Swimming', 'Boxing', 'Barre', 'Climbing', 'Cycling', 'Skiing + snowboarding'] } },
  { slug: 'creative-girls', section: 'Things to do', name: 'Creative girls', emoji: '🎨', about: 'crafts, photos, books, ideas', fits: { hobbies: ['Crafts', 'Photography', 'Books', 'Painting', 'Pottery', 'Writing', 'Content creation', 'Interior design'] } },
  { slug: 'new-here', section: 'Help', name: 'New here, ask anything', emoji: '👋', about: 'no question is too small', fits: { newcomers: true } },
]

/** These go to the team at once, marked urgent (checks.ts adds a list of words). */
export const URGENT_REASONS = ['I feel unsafe or threatened', 'Harassment or pressure', 'May be under 18'] as const
export const REPORT_REASONS = [
  ...URGENT_REASONS, 'Unkind', 'Not who she says she is', 'Selling or spam', 'Inappropriate photo or text', 'Something else',
] as const

export const MAX = { name: 20, neighbourhood: 40, about: 300, message: 1000, feedback: 1000, details: 500, types: 2, hobbies: 12, looking_for: 8, events: 10 }

/** "Share your ideas": what she is telling the team. */
export const FEEDBACK_KINDS = { idea: 'An idea', problem: 'Something isn’t working', love: 'Something I love' } as const
export type FeedbackKind = keyof typeof FEEDBACK_KINDS

/** When the list of interests grew. Girls who were in before see a small note about it. */
export const MORE_HOBBIES_SINCE = '2026-12-29T06:00:00Z'

/** The emails she can switch off. Codes and news about her own account always go out. */
export const MAIL_KINDS = {
  hi: 'When a girl says hi to you',
  match: 'When you both said hi',
  fresh: 'When new matches are here',
} as const
export type MailKind = keyof typeof MAIL_KINDS

/** Change this when the rules or privacy text change in a way members must agree to again. */
export const CONSENT_VERSION = '2026-12-draft-5'

const COUNTRY_CODES =
  'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW'.split(
    ' '
  )

const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const isCountry = (code: string) => COUNTRY_CODES.includes(code)
export const countryName = (code: string) => names.of(code) ?? code
/** For use inside a sentence: "from the Netherlands". */
export const countryWithThe = (code: string) =>
  `${/^(AE|BS|CD|CF|CG|DO|GB|GM|KM|MH|MV|NL|PH|SB|SC|US)$/.test(code) ? 'the ' : ''}${countryName(code)}`
export const countryFlag = (code: string) =>
  String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
export const allCountries = () =>
  COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
