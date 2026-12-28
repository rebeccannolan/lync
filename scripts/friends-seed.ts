/**
 * Fills the local test database for the Friends area with made-up girls and
 * drawn faces. Starts from scratch each time. Stop the dev server first: the
 * file database allows one user at a time.
 *
 *   npm run friends:seed
 */
import { rmSync } from 'fs'
import path from 'path'
import sharp from 'sharp'

process.env.FRIENDS_MODE = 'test'
delete process.env.VERCEL
delete process.env.FRIENDS_TEST_DB
rmSync(path.join(process.cwd(), '.friends-test', 'db'), { recursive: true, force: true })

type Look = { bg: string; blob: string; skin: string; hair: string; top: string; style: 'long' | 'bob' | 'bun' | 'curly' | 'pony' | 'scarf'; glasses?: boolean }

function face({ bg, blob, skin, hair, top, style, glasses }: Look): string {
  const back = {
    long: `<path d="M190 300c0-110 50-170 130-170s130 60 130 170v190H190z" fill="${hair}"/>`,
    bob: `<path d="M185 300c0-115 55-170 135-170s135 55 135 170c0 60-10 95-30 110H215c-20-15-30-50-30-110z" fill="${hair}"/>`,
    bun: `<circle cx="320" cy="112" r="56" fill="${hair}"/><ellipse cx="320" cy="250" rx="122" ry="118" fill="${hair}"/>`,
    curly: [[210, 230], [200, 300], [215, 370], [250, 175], [320, 150], [390, 175], [430, 230], [440, 300], [425, 370]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="58" fill="${hair}"/>`).join(''),
    pony: `<path d="M400 170c90 0 120 90 90 220-10 40-50 30-50-10 0-80-10-120-60-150z" fill="${hair}"/><ellipse cx="320" cy="250" rx="122" ry="118" fill="${hair}"/>`,
    scarf: `<path d="M180 310c0-120 55-185 140-185s140 65 140 185c0 80 20 130 40 170H140c20-40 40-90 40-170z" fill="${hair}"/>`,
  }[style]
  const fringe = {
    long: `<path d="M212 290c0-90 45-130 108-130s108 40 108 130c-30-20-75-50-90-85-25 45-80 75-126 85z" fill="${hair}"/>`,
    bob: `<path d="M210 285c0-85 45-125 110-125s110 40 110 125c-60-18-160-18-220 0z" fill="${hair}"/>`,
    bun: `<path d="M212 280c0-80 45-118 108-118s108 38 108 118c-30-45-70-62-108-62s-78 17-108 62z" fill="${hair}"/>`,
    curly: [[240, 215], [285, 195], [335, 193], [385, 212]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="34" fill="${hair}"/>`).join(''),
    pony: `<path d="M212 285c0-85 45-123 108-123s108 38 108 123c-20-40-60-70-150-72-30 15-50 40-66 72z" fill="${hair}"/>`,
    scarf: `<path d="M212 300c0-95 45-138 108-138s108 43 108 138c-15-60-50-92-108-92s-93 32-108 92z" fill="${hair}"/>`,
  }[style]
  const frames = glasses
    ? `<g fill="none" stroke="#2b2b2b" stroke-width="7"><circle cx="278" cy="300" r="30"/><circle cx="362" cy="300" r="30"/><path d="M308 298q12-8 24 0"/></g>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
    <rect width="640" height="640" fill="${bg}"/><path d="M60 330C40 160 200 40 350 60s260 130 230 300-190 240-330 220S80 480 60 330z" fill="${blob}"/>
    ${back}
    <path d="M110 640c0-120 90-170 210-170s210 50 210 170z" fill="${top}"/>
    <path d="M278 390h84v78c0 30-84 30-84 0z" fill="${skin}"/><path d="M278 408q42 34 84 0v16q-42 34-84 0z" fill="#000" opacity=".1"/>
    <ellipse cx="320" cy="300" rx="104" ry="122" fill="${skin}"/>
    ${style === 'scarf' ? `<path d="M225 400q95 90 190 0l25 90q-120 70-240 0z" fill="${hair}"/>` : ''}
    ${fringe}
    <circle cx="278" cy="302" r="10" fill="#2b2b2b"/><circle cx="362" cy="302" r="10" fill="#2b2b2b"/>
    <path d="M260 274q18-12 36 0M344 274q18-12 36 0" stroke="#2b2b2b" stroke-width="6" stroke-linecap="round" fill="none"/>
    <circle cx="250" cy="342" r="18" fill="#e8636f" opacity=".3"/><circle cx="390" cy="342" r="18" fill="#e8636f" opacity=".3"/>
    <path d="M286 352q34 36 68 0z" fill="#fff" stroke="#a8433f" stroke-width="6" stroke-linejoin="round"/>
    ${frames}</svg>`
}

const people = [
  { name: 'Camille', country: 'FR', area: 'Malasaña', from: '2026-09', until: '2027-06', types: ['Studying abroad'], hobbies: ['Coffee', 'Museums', 'Books', 'Day trips'], want: ['Coffee', 'Exploring Madrid'], about: 'Here for my master’s. I collect good cafés and I’m slowly working through every museum on free Sundays. Come with me?', answers: [{ q: 'sunday', a: 'A free museum, then vermouth in the sun until it’s dark' }, { q: 'learn', a: 'Art, mostly the gossip behind the paintings' }, { q: 'fear', a: 'Running out of coffee on a Monday' }], learning: ['Art', 'History'], events: ['test-brunch'], look: { bg: '#F6C6B4', blob: '#FBE3D9', skin: '#F2C7A5', hair: '#6B3E26', top: '#3679F1', style: 'bob' } },
  { name: 'Priya', country: 'IN', area: 'Chamberí', from: '2026-10', until: '', types: ['Working in Madrid', 'Entrepreneur'], hobbies: ['Yoga', 'Cooking', 'Films', 'Coffee'], want: ['Gym buddy', 'Coffee'], about: 'Just moved for work and I make a very good dal. Looking for a yoga buddy who also believes in brunch afterwards.', answers: [{ q: 'dream', a: 'Opening a tiny supper club at home, six chairs only' }, { q: 'karaoke', a: 'Wannabe, and I do all five parts' }], learning: [], events: ['test-pilates'], look: { bg: '#F7D774', blob: '#FCEDB8', skin: '#B87B52', hair: '#1E1512', top: '#D9486E', style: 'long' } },
  { name: 'Hannah', country: 'DE', area: '', from: '2027-02', until: '2027-07', types: ['Moving soon'], hobbies: ['Running', 'Hiking', 'Languages'], want: ['Flatmate', 'Travel buddy', 'Language exchange'], about: 'Erasmus from February and still looking for a flat. Early riser, tidy, always up for a weekend in the sierra.', answers: [{ q: 'before', a: 'Walk a piece of the Camino before summer' }, { q: 'role', a: 'The one with the map, the snacks and the plan B' }, { q: 'swap', a: 'I teach you German swear words, you teach me padel' }], learning: [], events: [], look: { bg: '#BFE0C8', blob: '#E2F2E6', skin: '#F6D3B8', hair: '#D9A648', top: '#F3EFE7', style: 'pony' } },
  { name: 'Zainab', country: 'MA', area: 'Lavapiés', from: '2025-09', until: '', types: ['Digital nomad', 'Local'], hobbies: ['Photography', 'Crafts', 'Coffee', 'Shopping'], want: ['Exploring Madrid', 'Coffee'], about: 'A year in and still finding new corners. I take my camera everywhere, especially the Rastro on Sundays.', answers: [{ q: 'place', a: 'The Rastro on Sunday, early, before the crowds' }, { q: 'learn', a: 'Photography, I still shoot on film' }, { q: 'hill', a: 'Mint tea is better than coffee' }], learning: ['Photography', 'Art', 'Languages'], events: ['test-craft'], look: { bg: '#CBB9EC', blob: '#E8DFF8', skin: '#D9A27A', hair: '#2B60C4', top: '#2B60C4', style: 'scarf' } },
  { name: 'Maya', country: 'US', area: 'La Latina', from: '2026-08', until: '2027-05', types: ['Studying abroad'], hobbies: ['Dancing', 'Live music', 'Brunch', 'Day trips'], want: ['Nights out', 'Travel buddy'], about: 'Study abroad, very bad salsa, great enthusiasm. Who’s in for a night out and a slow brunch?', answers: [{ q: 'karaoke', a: 'Dancing Queen, with all the moves' }, { q: 'laugh', a: 'Asking for a “preservative free” sandwich in Spanish' }, { q: 'yes', a: 'Anything that starts with “quick drink?”' }], learning: [], events: ['test-brunch', 'test-craft'], look: { bg: '#F2A7A0', blob: '#FAD5D1', skin: '#8D5636', hair: '#2A1A14', top: '#F7D774', style: 'curly' } },
  { name: 'Lucía', country: 'ES', area: 'Retiro', from: '2024-03', until: '', types: ['Local'], hobbies: ['Books', 'Dogs', 'Wine', 'Padel'], want: ['Coffee', 'Study or work buddy'], about: 'Madrileña and illustrator, with a small, dramatic dog. Happy to share my favourite spots for working from a café.', answers: [{ q: 'friendif', a: '…you let my dog sit on your lap' }, { q: 'hill', a: 'Tortilla needs onion' }], learning: [], events: [], look: { bg: '#A9CDF5', blob: '#D8E9FC', skin: '#E9B48C', hair: '#3B2418', top: '#EF7F5E', style: 'bun', glasses: true } },
  { name: 'Mei', country: 'TW', area: 'Moncloa', from: '2026-09', until: '2027-06', types: ['Studying abroad'], hobbies: ['Board games', 'Cooking', 'Museums'], want: ['Language exchange', 'Exploring Madrid'], about: 'I’ll teach you Mandarin if you correct my Spanish. Dumplings included.', answers: [{ q: 'bite', a: 'Croquetas, I have a list and a ranking' }, { q: 'swap', a: 'Mandarin for Spanish, dumplings included' }], learning: [], events: [], look: { bg: '#F6C6B4', blob: '#FFEDE5', skin: '#F0C9A0', hair: '#17120F', top: '#4E9E77', style: 'bob', glasses: true } },
  { name: 'Aoife', country: 'IE', area: 'Chamberí', from: '2026-09', until: '2027-06', types: ['Working in Madrid'], hobbies: ['Brunch', 'Hiking', 'Pilates'], want: ['Nights out', 'Coffee'], about: 'Teaching English and eating my way through every brunch menu. Always up for a walk in the sierra first.', answers: [{ q: 'teleport', a: 'Japan, for cherry blossom and very good noodles' }, { q: 'fear', a: 'Pigeons. All of them' }, { q: 'day', a: 'When a waiter answers me in Spanish' }, { q: 'night', a: 'Pyjamas, pasta and a film we talk through' }], learning: [], events: ['test-pilates'], look: { bg: '#BFE0C8', blob: '#E2F2E6', skin: '#F6D3B8', hair: '#4A2C1C', top: '#8C6BC9', style: 'pony' } },
] as const

const waiting = [
  { name: 'Sofie', country: 'DK', area: 'Chueca', from: '2027-01', until: '2027-12', types: ['Moving soon'], hobbies: ['Pilates', 'Wine'], want: ['Gym buddy'], about: 'Moving in January with two suitcases and a yoga mat.', answers: [{ q: 'yes', a: 'Swimming anywhere, in any weather' }, { q: 'day', a: 'Fresh cinnamon buns' }], learning: [], events: [], look: { bg: '#BFE0C8', blob: '#EAF6ED', skin: '#F6D3B8', hair: '#E3BD6A', top: '#8C6BC9', style: 'long' } },
  { name: 'Olivia', country: 'GB', area: 'Salamanca', from: '2026-09', until: '', types: ['Working in Madrid'], hobbies: ['Wine', 'Gym'], want: ['Coffee'], about: 'I help girls earn from home. Ask me about a 20% off welcome pack!', answers: [{ q: 'dream', a: 'A big team of girls who earn from home with me' }, { q: 'yes', a: 'Brunch' }], learning: [], events: [], look: { bg: '#CBB9EC', blob: '#EFE9FA', skin: '#F2C7A5', hair: '#4A2C1C', top: '#4E9E77', style: 'pony' } },
  { name: 'Ingrid', country: 'NO', area: '', from: '2026-09', until: '2027-06', types: ['Studying abroad'], hobbies: ['Hiking', 'Films'], want: ['Travel buddy'], about: 'Looking for hiking friends and someone to share popcorn with.', whatsapp: true, answers: [{ q: 'teleport', a: 'A cabin in the snow with a stack of films' }, { q: 'learn', a: 'Nature, I know too many birds' }], learning: ['Nature'], events: [], look: { bg: '#F7D774', blob: '#FDF3CF', skin: '#F6D3B8', hair: '#E3BD6A', top: '#3679F1', style: 'bun' } },
  { name: 'Bea', country: 'PT', area: 'Malasaña', from: '2026-10', until: '', types: ['Working in Madrid'], hobbies: ['Coffee'], want: ['Coffee'], about: 'Here for my master’s. I collect good cafés and I’m slowly working through every museum on free Sundays. Come with me?', answers: [{ q: 'karaoke', a: 'Anything by Shakira' }, { q: 'day', a: 'The first coffee' }], learning: [], events: [], look: { bg: '#A9CDF5', blob: '#DCEBFD', skin: '#E9B48C', hair: '#2A1A14', top: '#D9486E', style: 'long' } },
] as const

/** The account used for the pictures. */
const tester = { name: 'Emma', country: 'IE', area: 'Malasaña', from: '2026-11', until: '2027-06', types: ['Working in Madrid', 'Digital nomad'], hobbies: ['Coffee', 'Brunch', 'Museums', 'Hiking', 'Books'], want: ['Coffee', 'Exploring Madrid', 'Nights out'], about: 'New in town and learning Spanish one tortilla at a time. Perfect Sunday: a long walk, a longer brunch.', answers: [{ q: 'teleport', a: 'A quiet beach in Kerry, with chips' }, { q: 'learn', a: 'Art and Spanish, in that order' }, { q: 'laugh', a: 'My first phone call in Spanish' }], learning: ['Art', 'Languages'], events: ['test-brunch'], look: { bg: '#A9CDF5', blob: '#DCEBFD', skin: '#F7D8C2', hair: '#B5522B', top: '#F2F2F2', style: 'long' } } as const

async function main() {
  const { groupsOn, q } = await import('../src/lib/friends/db')
  const m = await import('../src/lib/friends/members')
  const g = await import('../src/lib/friends/groups')

  type Girl = (typeof people)[number] | (typeof waiting)[number] | typeof tester
  const EVENTS = ['test-brunch', 'test-pilates', 'test-craft']
  const form = (p: Girl) => ({
    first_name: p.name, country: p.country, neighbourhood: p.area, here_from: p.from, here_until: p.until, types: p.types, hobbies: p.hobbies,
    looking_for: p.want, about: p.about, answers: p.answers, learning: p.learning, events: p.events, says_whatsapp: 'whatsapp' in p,
  })

  async function add(p: Girl, ok: boolean) {
    const email = `${p.name.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase()}@example.com`
    const [{ id }] = await q<{ id: string }>('insert into friend_members (email) values ($1) returning id', [email])
    await m.giveConsent(id, { adult: true, rules: true, privacy: true })
    await m.savePhoto(id, await sharp(Buffer.from(face(p.look))).png().toBuffer())
    await m.saveProfile(id, form(p), EVENTS)
    if (ok) await m.approve(id)
    return id
  }

  const ids: Record<string, string> = {}
  for (const p of [...people].reverse()) ids[p.name] = await add(p, true)
  for (const p of waiting) ids[p.name] = await add(p, false)
  const emma = await add(tester, true)

  // Zainab changes an answer after she was approved: the team sees a label.
  const zainab = people.find((p) => p.name === 'Zainab')!
  await m.saveProfile(ids.Zainab, { ...form(zainab), answers: zainab.answers.map((x) => (x.q === 'hill' ? { ...x, a: 'Mint tea beats coffee, find me on Instagram to argue' } : x)) }, EVENTS)

  await m.answer(ids.Camille, emma, 'hi')
  await m.answer(ids.Maya, emma, 'hi')
  const chat = (await m.answer(emma, ids.Maya, 'hi'))!
  await m.sendMessage(ids.Maya, chat, 'Hiii Emma! Another brunch person, finally 🥐')
  await m.sendMessage(emma, chat, 'Hi Maya! Yes please. I’m still looking for a favourite place')
  await m.sendMessage(ids.Maya, chat, 'I know one in La Latina with really good tostadas. Sunday around 12?')
  await m.sendMessage(emma, chat, 'Perfect, that’s right after my Rastro walk')
  await m.sendMessage(ids.Maya, chat, 'See you there! I’ll be the one in the yellow jumper 💛')

  // What the lookups and the assistant would have added by now.
  const { checkKnown } = await import('../src/lib/friends/known')
  for (const p of waiting) await checkKnown(ids[p.name])
  await q(`update friend_members set text_ok_rev = rev, helper_label = 'fine', helper_note = 'Short and friendly, nothing to worry about.', helper_rev = rev where id = $1`, [ids.Sofie])
  await q(`update friend_members set helper_label = 'ask', helper_note = 'Her text sells something. I would ask her to change it.', helper_rev = rev where id = $1`, [ids.Olivia])
  await q(`insert into friend_invites (email, added_by) values ('emma@example.com', 'team@example.com'), ('maya@example.com', 'team@example.com')`)

  // A reported chat for the admin page.
  await m.answer(ids.Mei, ids['Lucía'], 'hi')
  const bad = (await m.answer(ids['Lucía'], ids.Mei, 'hi'))!
  await m.sendMessage(ids['Lucía'], bad, 'Hi! Want to earn money from home? I can sign you up today')
  await m.sendMessage(ids.Mei, bad, 'No thanks, I’m just here to make friends')
  await m.sendMessage(ids['Lucía'], bad, 'You only need 50 euros to start, trust me')
  await m.report(ids.Mei, ids['Lucía'], 'Selling or spam', 'She keeps asking me to pay for something.')
  await q(`update friend_reports set helper_label = 'ask', helper_note = 'She asks for money twice, also after a no. I would remove her.'`)
  await m.report(ids.Hannah, ids.Camille, 'I feel unsafe or threatened', 'She wrote that she knows where I live.')
  console.log('Ready. Sign in as emma@example.com (or hannah@example.com for "few matches"); the code appears in the terminal of the server. Team page: /admin/friends, with an email from FRIENDS_TEAM_EMAILS.')
  if (!groupsOn()) return

  // Only with FRIENDS_GROUPS=on.
  const { GROUPS } = await import('../src/lib/friends/options')
  const { adminOpenGroup } = await import('../src/lib/friends/admin')
  for (const group of GROUPS) await adminOpenGroup(group.slug, true)

  // Groups. Priya posts before Emma joins, so Emma never sees that one.
  const say = async (who: string, group: string, text: string) => g.postToGroup(who, group, text)
  for (const name of ['Priya', 'Zainab', 'Maya', 'Lucía', 'Camille']) await g.joinGroup(ids[name], 'working-in-madrid')
  await say(ids.Priya, 'working-in-madrid', 'An old message from before Emma joined')
  await g.joinGroup(emma, 'working-in-madrid')
  await say(ids.Zainab, 'working-in-madrid', 'Anyone up for a drink after work on Thursday? Somewhere near Alonso Martínez')
  await say(ids.Priya, 'working-in-madrid', 'Me! I finish at 6.30 and I need it 😅')
  await say(emma, 'working-in-madrid', 'I’m in! First after-work plan in Madrid')
  await say(ids['Lucía'], 'working-in-madrid', 'I’ll bring the dog. She loves an after-work')
  await say(ids.Zainab, 'working-in-madrid', 'Perfect, 7 o’clock then. The dog gets the best chair 🐶')
  for (const name of ['Camille', 'Maya', 'Mei', 'Hannah']) await g.joinGroup(ids[name], 'study-abroad')
  await say(ids.Mei, 'study-abroad', 'Has anyone done the TIE appointment yet? How long did it take?')
  await say(ids.Camille, 'study-abroad', 'Ten minutes! The queue was longer than the appointment')
  await say(ids.Maya, 'study-abroad', 'Who wants to earn some extra money this month? Ask me how')
  const [last] = await q<{ id: number }>("select max(id)::int as id from friend_group_messages where group_slug = 'study-abroad'")
  await g.reportGroupMessage(ids.Camille, last.id, 'Selling or spam', 'Third time this week.')
  for (const name of ['Lucía', 'Zainab']) await g.joinGroup(ids[name], 'locals')
  for (const name of ['Hannah', 'Maya', 'Zainab', 'Camille']) await g.joinGroup(ids[name], 'travel')
  await g.joinGroup(emma, 'travel')
  await say(ids.Hannah, 'travel', 'Segovia on Saturday? The fast train takes half an hour')
  await say(ids.Camille, 'travel', 'Yes! I’ve wanted to see the aqueduct since September')
  await say(ids.Hannah, 'travel', 'Meet at the station at 10, by the big clock?')
  for (const name of ['Maya', 'Priya', 'Zainab']) await g.joinGroup(ids[name], 'going-out')
  for (const name of ['Mei', 'Priya']) await g.joinGroup(ids[name], 'coffee-brunch')
  for (const name of ['Zainab', 'Priya']) await g.joinGroup(ids[name], 'entrepreneurs')
  await g.joinGroup(ids.Zainab, 'digital-nomads')
  await g.joinGroup(ids.Hannah, 'new-here')
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1) })
