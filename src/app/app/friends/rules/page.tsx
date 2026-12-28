import type { Metadata } from 'next'
import Link from 'next/link'
import { AppHeader } from '@/components/app/app-header'

export const metadata: Metadata = { title: 'Rules and privacy' }

const rules = [
  ['Girls only, 18 or older', 'One account each, with your own photo and your real first name.'],
  ['Be kind', 'No insults, pressure or discrimination. If she doesn’t reply, let it go.'],
  ['Friends, not customers', 'No selling, recruiting, promoting or asking for money.'],
  ['Not a dating app', 'This is a place to make friends.'],
  ['Keep private things private', 'Don’t share anyone’s photo, messages or details outside the chat.'],
  ['In groups, everyone can read you', 'Every member of the group, and the Lync team. No links, phone numbers, emails or usernames there. We can remove a message, pause someone for a few days, or take her out of a group.'],
  ['Meet safely', 'Meet the first time in a public place and tell someone where you’ll be. Never send money.'],
  ['Tell us', 'Report anything that feels wrong. We read every report and remove people who break the rules. In danger? Call 112 first.'],
]

// DRAFT: needs a check by a privacy professional before going live (docs/friends.md).
const privacy = [
  ['What we keep', 'Your email, the profile you fill in, your photo, who you said hi to, your groups, chats and group messages, blocks and reports.'],
  ['Who sees it', 'Your profile: only signed-in, approved members. Your email: only the Lync team. Your private chats: only you and the other person. If one of you reports the chat, the team gets a copy of its latest messages.'],
  ['Group chats', 'Everyone in the group can read what you write from the moment they join, and see your profile. The Lync team can read group chats at any time.'],
  ['How we check new profiles', 'We look for your email in our email list and event bookings. If you say you’re in our WhatsApp group, a person checks. A digital assistant may help: it can look at what you wrote, point out things like links or selling, and approve clear cases. It doesn’t guess anything from your photo. Only a person can say no or remove someone, and you can always ask us to look again.'],
  ['Your photo', 'We remove location and other hidden details from the file before saving it.'],
  ['For how long', 'Until you delete your account, or after 12 months without signing in. Private and group messages are deleted after 12 months, and reports 30 days after we close them.'],
  ['Delete it all', 'My profile, then Delete my account. It happens straight away and also removes your private and group messages. An open report about you stays until we have dealt with it.'],
  ['If we remove someone', 'We keep a scrambled version of the email so she can’t join again with it.'],
]

function List({ title, items }: { title: string; items: string[][] }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-2xl font-semibold uppercase">{title}</h2>
      <dl className="mt-4 space-y-4">
        {items.map(([name, text]) => (
          <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd className="mt-0.5 text-[15px] leading-relaxed text-dark/75">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function RulesPage() {
  return (
    <>
      <AppHeader title="Rules and privacy" intro="Short, clear and there to look after you." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <List title="Community rules" items={rules} />
        <List title="Your privacy" items={privacy} />
        <p className="rounded-3xl bg-lync-light px-5 py-4 text-sm font-medium text-lync-dark">Draft text for the test version.</p>
        <Link href="/app/friends" className="block py-2 text-center font-semibold text-lync-dark underline">Back</Link>
      </main>
    </>
  )
}
