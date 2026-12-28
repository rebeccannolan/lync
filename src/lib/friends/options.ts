/** Choices and wording limits for the Friends area. Safe to use in the browser. */

export const HOBBIES = [
  'Brunch', 'Coffee', 'Cooking', 'Wine', 'Gym', 'Pilates', 'Yoga', 'Running', 'Hiking', 'Padel',
  'Dancing', 'Live music', 'Museums', 'Books', 'Films', 'Photography', 'Crafts', 'Shopping',
  'Languages', 'Board games', 'Dogs', 'Day trips',
] as const

export const LOOKING_FOR = [
  'Coffee', 'Gym buddy', 'Flatmate', 'Travel buddy', 'Nights out', 'Exploring Madrid',
  'Language exchange', 'Study or work buddy',
] as const

export const OCCUPATIONS = ['Studying abroad', 'Working in Madrid', 'Local', 'Moving soon'] as const

/** Group chats. Add, rename or remove lines here. Never change or reuse a
 *  `slug` once a group has messages: that is how they are filed. `fits` is the
 *  profile choice the group is suggested to (leave it out for none). */
export type Group = { slug: string; name: string; emoji: string; about: string; fits?: (typeof OCCUPATIONS)[number] }
export const GROUPS: Group[] = [
  { slug: 'study-abroad', name: 'Study abroad', emoji: '📚', about: 'classes, flats, weekend trips and everything Erasmus', fits: 'Studying abroad' },
  { slug: 'working-in-madrid', name: 'Working in Madrid', emoji: '💼', about: 'after-work plans, office stories and paperwork help', fits: 'Working in Madrid' },
  { slug: 'locals', name: 'Locals', emoji: '💛', about: 'girls who know the city, and love showing it off', fits: 'Local' },
  { slug: 'moving-soon', name: 'Moving soon', emoji: '🧳', about: 'questions before you land, and friends for when you do', fits: 'Moving soon' },
]

export const REPORT_REASONS = [
  'Unkind or threatening', 'Not who she says she is', 'Selling or spam', 'Inappropriate photo or text',
  'May be under 18', 'Something else',
] as const

export const MAX = { name: 20, neighbourhood: 40, about: 300, message: 1000, details: 500, hobbies: 8, events: 10 }

/** Change this when the rules or privacy text change in a way members must agree to again. */
export const CONSENT_VERSION = '2026-12-draft-2'

const COUNTRY_CODES =
  'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW'.split(
    ' '
  )

const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const isCountry = (code: string) => COUNTRY_CODES.includes(code)
export const countryName = (code: string) => names.of(code) ?? code
export const countryFlag = (code: string) =>
  String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
export const allCountries = () =>
  COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
