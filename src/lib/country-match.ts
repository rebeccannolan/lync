/**
 * Turns a free-text "where are you from?" answer into one ISO country code.
 * Understands country names, nationalities and well-known cities in English and
 * Spanish. Anything unclear (two countries, a city that exists in several
 * countries, not a place) returns null: we skip rather than guess.
 */

const CODES =
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PY QA RO RS RU RW SA SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VC VE VN WS XK YE ZA ZM ZW'.split(
    ' '
  )

/** Nationalities, cities, regions, short forms and common misspellings. */
const ALIASES: Record<string, string> = {
  AE: 'uae|emiratos|emirati|dubai|abu dhabi',
  AL: 'albanian|albanesa|tirana',
  AM: 'armenian|yerevan',
  AR: 'argentinian|argentinean|argentine|argentino|argentina|buenos aires|rosario argentina',
  AT: 'austrian|austriaca|vienna|viena|salzburg',
  AU: 'australian|australiana|aussie|sydney|melbourne|brisbane|perth|adelaide',
  AZ: 'azerbaijani|baku',
  BA: 'bosnia|bosnian|sarajevo',
  BD: 'bangladeshi|dhaka',
  BE: 'belgian|belga|brussels|bruselas|antwerp|ghent',
  BG: 'bulgarian|bulgara|sofia bulgaria',
  BO: 'bolivian|boliviana|la paz bolivia',
  BR: 'brazilian|brasil|brasilena|brasileira|brazillian|brasilian|sao paulo|rio de janeiro|brasilia',
  BY: 'belarusian|belarus|bielorrusa|minsk',
  CA: 'canadian|canadiense|toronto|montreal|ottawa|calgary|edmonton|quebec|british columbia|vancouver canada|vancouver',
  CD: 'democratic republic of congo|democratic republic of the congo|drc',
  CH: 'swiss|suiza|switzerland|zurich|geneva|ginebra|basel|lausanne',
  CI: 'ivory coast|cote d ivoire|costa de marfil|ivorian',
  CL: 'chilean|chilena|santiago de chile|santiago chile|vina del mar',
  CM: 'cameroonian|camerunesa',
  CN: 'chinese|china|beijing|pekin|shanghai|guangzhou|shenzhen',
  CO: 'colombian|colombiana|bogota|medellin|cali colombia|barranquilla|bucaramanga|cartagena colombia',
  CR: 'costa rican|costarricense|tica|san jose costa rica',
  CU: 'cuban|cubana|havana|la habana',
  CV: 'cape verde|cabo verde|cape verdean',
  CY: 'cypriot|chipriota|nicosia',
  CZ: 'czech|czech republic|republica checa|checa|prague|praga|brno',
  DE: 'german|alemana|alemania|berlin|munich|hamburg|frankfurt|cologne|dusseldorf|stuttgart|leipzig',
  DK: 'danish|danesa|dane|copenhagen|copenhague',
  DO: 'dominican republic|republica dominicana|dominicana|santo domingo|punta cana',
  DZ: 'algerian|argelina|algiers|argel',
  EC: 'ecuadorian|ecuadorean|ecuatoriana|equador|quito|guayaquil',
  EE: 'estonian|estonia|tallinn',
  EG: 'egyptian|egipcia|cairo|el cairo|alexandria egypt',
  ES: 'spanish|espanola|spaniard|barcelona|sevilla|seville|malaga|bilbao|zaragoza|mallorca|catalonia|cataluna|catalan|galicia|asturias|andalucia|andalusia|canary islands|islas canarias|tenerife|gran canaria|alicante|basque country|pais vasco|san sebastian|valencia spain|valencia espana|murcia|salamanca|valladolid|pamplona|santander spain|madrilena',
  ET: 'ethiopian|etiope|addis ababa',
  FI: 'finnish|finlandesa|finn|helsinki',
  FR: 'french|francesa|paris|lyon|marseille|marsella|toulouse|bordeaux|burdeos|nantes|lille|strasbourg|montpellier',
  GB: 'uk|u k|united kingdom|great britain|gran bretana|britain|british|britanica|england|english|inglaterra|inglesa|scotland|scottish|escocia|escocesa|wales|welsh|gales|galesa|northern ireland|northern irish|irlanda del norte|london|londres|manchester|liverpool|leeds|bristol|edinburgh|edimburgo|glasgow|belfast|cardiff',
  GE: 'tbilisi|georgia country|country of georgia|republic of georgia',
  GH: 'ghanaian|ghanesa|accra',
  GR: 'greek|griega|athens greece|thessaloniki|atenas',
  GT: 'guatemalan|guatemalteca|guatemala city',
  HK: 'hong kong|hongkong',
  HN: 'honduran|hondurena|tegucigalpa',
  HR: 'croatian|croata|zagreb|split croatia',
  HT: 'haitian|haitiana',
  HU: 'hungarian|hungara|budapest',
  ID: 'indonesian|indonesia|jakarta|bali',
  IE: 'irish|irlandesa|dublin|cork ireland|galway|limerick|republic of ireland',
  IL: 'israeli|tel aviv|jerusalem',
  IN: 'indian|india|mumbai|delhi|new delhi|bangalore|bengaluru|chennai|kolkata|pune',
  IQ: 'iraqi|baghdad',
  IR: 'iranian|irani|persian|tehran|teheran',
  IS: 'icelandic|islandesa|reykjavik',
  IT: 'italian|italiana|rome|roma|milan|milano|naples italy|napoli|turin|torino|florence italy|firenze|bologna|sicily|sicilia|sardinia|venice italy|verona|palermo',
  JM: 'jamaican|jamaicana',
  JO: 'jordanian|jordana|amman',
  JP: 'japanese|japonesa|tokyo|tokio|osaka|kyoto',
  KE: 'kenyan|keniana|nairobi',
  KR: 'korea|korean|south korea|south korean|corea|corea del sur|coreana|seoul|seul|busan',
  KZ: 'kazakh|kazakhstan|almaty|astana',
  LB: 'lebanese|libanesa|beirut',
  LK: 'sri lankan',
  LT: 'lithuanian|lituana|vilnius',
  LU: 'luxembourgish',
  LV: 'latvian|letona|riga',
  MA: 'moroccan|marroqui|moroco|marocco|casablanca|rabat|marrakech|marrakesh|tangier',
  MD: 'moldovan|moldova|moldava|chisinau',
  ME: 'montenegrin',
  MK: 'macedonia|north macedonia|macedonian|skopje',
  MM: 'myanmar|burma',
  MT: 'maltese|maltesa',
  MX: 'mexican|mexicana|mexico city|ciudad de mexico|cdmx|monterrey mexico|tijuana|cancun|guadalajara mexico|puebla|mejico',
  MY: 'malaysian|kuala lumpur',
  NG: 'nigerian|nigeriana|lagos nigeria|abuja',
  NI: 'nicaraguan|nicaraguense|managua',
  NL: 'dutch|holland|holanda|holandesa|netherlands|the netherlands|neerlandesa|amsterdam|rotterdam|utrecht|the hague|eindhoven',
  NO: 'norwegian|noruega|oslo|bergen',
  NP: 'nepali|nepalese|kathmandu',
  NZ: 'new zealander|kiwi|auckland|neozelandesa',
  PA: 'panamanian|panamena',
  PE: 'peruvian|peruana|lima|cusco|arequipa',
  PH: 'filipina|filipino|filipinas|philippine|the philippines|phillipines|philipines|phillippines|philippenes|phillipine|manila|cebu',
  PK: 'pakistani|karachi|lahore|islamabad',
  PL: 'polish|polaca|warsaw|varsovia|krakow|cracow|cracovia|gdansk|wroclaw|poznan',
  PR: 'puerto rican|puertorriquena|boricua|san juan puerto rico|puertorico',
  PS: 'palestine|palestinian|palestina',
  PT: 'portuguese|portuguesa|lisbon|lisboa|porto|oporto',
  PY: 'paraguayan|paraguaya|asuncion',
  RO: 'romanian|rumana|rumania|bucharest|bucarest|cluj',
  RS: 'serbian|serbia|belgrade|belgrado',
  RU: 'russian|rusa|russia|moscow|moscu|st petersburg russia|siberia',
  SA: 'saudi|saudi arabia|saudi arabian|riyadh|jeddah',
  SE: 'swedish|sueca|stockholm|estocolmo|gothenburg|malmo',
  SG: 'singaporean|singapur',
  SI: 'slovenian|eslovena|ljubljana',
  SK: 'slovak|eslovaca|bratislava',
  SN: 'senegalese|senegalesa|dakar',
  SV: 'el salvador|salvadoran|salvadorean|salvadorena',
  SY: 'syrian|siria|damascus',
  TH: 'thai|tailandesa|bangkok',
  TN: 'tunisian|tunecina|tunis',
  TR: 'turkish|turkiye|turkey|turquia|turca|istanbul|estambul|ankara|izmir',
  TT: 'trinidad|trinidadian|trinidad and tobago|trinidad y tobago',
  TW: 'taiwanese|taiwan|taipei',
  UA: 'ukrainian|ucraniana|kyiv|kiev|odesa|lviv|ukranian|ukrania',
  US: 'usa|u s a|u s|united states|united states of america|estados unidos|eeuu|ee uu|e e u u|unites states|untied states|united state|the states|america|american|americana|estadounidense|norteamericana|nyc|new york|new york city|nueva york|los angeles|california|chicago|texas|houston|dallas|austin|miami|florida|boston|massachusetts|philadelphia|pennsylvania|new jersey|seattle|san francisco|san diego|atlanta|washington dc|washington d c|denver|colorado|ohio|michigan|detroit|minnesota|minneapolis|north carolina|south carolina|arizona|phoenix|las vegas|nevada|oregon|virginia|west virginia|maryland|tennessee|nashville|new orleans|louisiana|hawaii|connecticut|illinois|wisconsin|indiana|missouri|kentucky|alabama|utah|new mexico|alaska|atlanta georgia|georgia usa|georgia us|new england|new hampshire|rhode island',
  UY: 'uruguayan|uruguaya|montevideo',
  UZ: 'uzbek|tashkent',
  VE: 'venezuelan|venezolana|caracas|maracaibo|valencia venezuela|merida venezuela',
  VN: 'vietnamese|vietnam|vietnamita|hanoi|ho chi minh|saigon',
  XK: 'kosovar|kosovan',
  ZA: 'south african|sudafricana|cape town|johannesburg|ciudad del cabo|durban',
  ZW: 'zimbabwean|harare',
}

/** Unclear on their own. Listed so they win over a shorter or fuzzy match. */
const UNCLEAR =
  'georgia|georgian|columbia|granada|grenada|guinea|congo|republic of congo|south america|latin america|north america|central america|south american|latin american|north american|central american|sudamerica|latinoamerica|america del sur|america latina|america central|african american|native american|american indian|north korea|corea del norte|jersey|new york spain|london ontario|new spain|port of spain|spanish speaking|english speaking|british virgin islands|english teacher|spanish teacher|french polynesia|new caledonia|dominica|dominican|west indies|east timor|paris texas|naples florida|venice california|madrid'.split(
    '|'
  )

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]+/g, ' ')
    .trim()
}

// phrase -> code, or null when the phrase is unclear
const PHRASES = new Map<string, string | null>()
const FUZZY: [string, string][] = []
for (const lang of ['en', 'es']) {
  const names = new Intl.DisplayNames([lang], { type: 'region' })
  for (const code of CODES) {
    const name = normalize(names.of(code) ?? '')
    if (name.length < 4 && !['cuba', 'peru'].includes(name)) continue
    PHRASES.set(name, code)
    if (name.length >= 7 && !name.includes(' ')) FUZZY.push([name, code])
  }
}
for (const [code, list] of Object.entries(ALIASES)) {
  for (const phrase of list.split('|')) PHRASES.set(phrase, code)
}
for (const phrase of UNCLEAR) PHRASES.set(phrase, null)
const MAX_WORDS = 5

function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  let j = 0
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  return Math.max(a.length, b.length) - i - j <= 1
}

function lookup(phrase: string): string | null | undefined {
  if (PHRASES.has(phrase)) return PHRASES.get(phrase)
  // Spanish masculine and plural forms: colombiano, colombianas -> colombiana
  if (/^[a-z]{5,}(o|os|as)$/.test(phrase)) {
    const feminine = phrase.replace(/(o|os|as)$/, 'a')
    if (PHRASES.has(feminine)) return PHRASES.get(feminine)
  }
  // ingles -> inglesa, aleman -> alemana, espanol -> espanola
  if (/^[a-z]{4,}(es|an|ol)$/.test(phrase) && PHRASES.has(`${phrase}a`)) return PHRASES.get(`${phrase}a`)
  if (phrase.length < 7 || phrase.includes(' ')) return undefined
  const near = new Set(FUZZY.filter(([name]) => oneEditApart(name, phrase)).map(([, code]) => code))
  return near.size === 1 ? [...near][0] : undefined
}

export function matchCountry(answer: string): string | null {
  // Where someone lives now is not where she is from.
  const words = normalize(answer)
    .replace(
      /\b(but|and|now|currently|i|pero|y|ahora|actualmente)?\s*\b(living|live|lives|based|studying|study|working|work|residing|moved|vivo|viviendo|resido|estudiando|estudio|trabajo)\b.*$/,
      ''
    )
    .trim()
  if (/^(.*\b(the|from|in) )?us$/.test(words)) return 'US'
  if (/\b(not|no|never|nunca)\b/.test(words)) return null

  const tokens = words.split(' ')
  const found = new Set<string>()
  for (let i = 0; i < tokens.length; ) {
    let step = 1
    for (let n = Math.min(MAX_WORDS, tokens.length - i); n > 0; n--) {
      const hit = lookup(tokens.slice(i, i + n).join(' '))
      if (hit === undefined) continue
      found.add(hit ?? 'unclear')
      step = n
      break
    }
    i += step
  }
  const [only] = found
  return found.size === 1 && only !== 'unclear' ? only : null
}
