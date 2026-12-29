'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera } from 'lucide-react'
import { saveProfile } from '@/lib/friends/actions'
import type { EventChoice } from '@/lib/friends/events'
import type { Me } from '@/lib/friends/members'
import { FRIEND_GROUPS, HOBBY_GROUPS, MAX, TYPES } from '@/lib/friends/options'
import { cn } from '@/lib/utils'
import { ChipGroups, Chips } from './chips'
import { GetToKnow } from './get-to-know'
import { card, ErrorText, field, FriendPhoto, primary, selectField } from './ui'

/** Makes the photo small before it leaves the phone. The server cleans it again. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/jpeg', 0.88)
  )
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Month and year as two lists: the browser's own month picker is missing in Safari and Firefox. */
function MonthPick({ label, value, empty, onChange }: { label: string; value: string; empty: string; onChange: (v: string) => void }) {
  const [year = '', month = ''] = value.split('-')
  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: 14 }, (_, i) => String(thisYear + 4 - i))
  if (year && !years.includes(year)) years.push(year)
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={`${label}: month`} className={selectField} value={month} onChange={(e) => onChange(e.target.value || year ? `${year}-${e.target.value}` : '')}>
          <option value="">{empty}</option>
          {months.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
        </select>
        <select aria-label={`${label}: year`} className={selectField} value={year} onChange={(e) => onChange(e.target.value || month ? `${e.target.value}-${month}` : '')}>
          <option value="">Year</option>
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
    </fieldset>
  )
}

const heading = 'font-display text-2xl font-semibold uppercase'
const small = 'mb-1.5 block text-sm font-semibold'

export function ProfileForm({ me, countries, events, short = false, onSent }: {
  me: Me; countries: { code: string; name: string }[]; events: EventChoice[] | null
  /** Signing up: only what matching and safety need. The rest is for later, in Me. */ short?: boolean
  /** Signing up: her profile is saved, so show the next screen. `isIn`: approved at once. */ onSent?: (isIn: boolean) => void
}) {
  const router = useRouter()
  const [form, setForm] = useState({
    first_name: me.first_name ?? '', country: me.country ?? '', neighbourhood: me.neighbourhood ?? '',
    here_from: me.here_from ?? '', here_until: me.here_until ?? '', types: me.types,
    hobbies: me.hobbies, looking_for: me.looking_for, about: me.about, answers: me.answers, learning: me.learning, events: me.events, says_whatsapp: me.says_whatsapp,
  })
  const [moving, setMoving] = useState(() => (me.here_from ?? '') > new Date().toISOString().slice(0, 7))
  const [photo, setPhoto] = useState(me.new_photo_id ?? me.photo_id)
  const [photoWaits, setPhotoWaits] = useState(me.status === 'approved' && me.new_photo_id !== null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'photo' | 'save' | null>(null)
  const [slow, setSlow] = useState(false)
  const sending = useRef(false)
  const [saved, setSaved] = useState(false)
  const set = (change: Partial<typeof form>) => { setForm((f) => ({ ...f, ...change })); setSaved(false) }

  async function upload(file: File | undefined) {
    if (!file) return
    setBusy('photo')
    setPhotoError(null)
    try {
      const body = new FormData()
      body.append('photo', await shrink(file), 'photo.jpg')
      const res = await fetch('/api/friends/photo', { method: 'POST', body })
      const answer = await res.json()
      if (res.ok) {
        setPhoto(answer.id)
        setPhotoWaits(me.status === 'approved')
      } else setPhotoError(answer.error)
    } catch {
      setPhotoError('We couldn’t read that photo. Try a JPG or PNG.')
    }
    setBusy(null)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (sending.current) return // a second tap, before the button is switched off
    sending.current = true
    setBusy('save')
    setError(null)
    const timer = window.setTimeout(() => setSlow(true), 6000)
    try {
      const result = await saveProfile(form)
      if (result.error !== undefined) setError(result.error)
      else if (onSent) return onSent(result.data.in) // the button stays off until the next screen is there
      else {
        setSaved(true)
        router.refresh()
      }
    } catch {
      // No connection. Sending it twice is safe, so she can simply tap again.
      setError('That didn’t go through. Check your connection and tap the button again. Everything you filled in is still here.')
    } finally {
      window.clearTimeout(timer)
      setSlow(false)
    }
    sending.current = false
    setBusy(null)
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className={`${card} flex items-center gap-5`}>
        {photo ? (
          <FriendPhoto id={photo} alt="Your photo" className="size-24" />
        ) : (
          <span className="flex size-24 shrink-0 items-center justify-center rounded-full bg-lync-light text-lync"><Camera size={32} aria-hidden /></span>
        )}
        <div>
          <label className="inline-block cursor-pointer rounded-full border border-lync-dark/30 px-5 py-2.5 font-semibold text-lync-dark focus-within:ring-2 focus-within:ring-lync">
            {busy === 'photo' ? 'Uploading…' : photo ? 'Change photo' : 'Add a photo'}
            <input
              type="file" accept="image/*" className="sr-only" disabled={busy !== null}
              onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }}
            />
          </label>
          <p className="mt-2 text-sm text-dark/75">
            {photoWaits ? 'New photo saved. Members see it once our team has checked it.' : 'Just you, face visible. We remove any location data.'}
          </p>
          <ErrorText>{photoError}</ErrorText>
        </div>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={heading}>The basics</h2>
        <div>
          <label htmlFor="first_name" className={small}>First name (no surname)</label>
          <input id="first_name" className={field} maxLength={MAX.name} autoComplete="given-name" required value={form.first_name} onChange={(e) => set({ first_name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="country" className={small}>Where are you from?</label>
          <select id="country" className={selectField} required value={form.country} onChange={(e) => set({ country: e.target.value })}>
            <option value="">Pick a country</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <span className={small}>Which one are you? Pick one or two</span>
          <Chips name="Which one are you?" options={TYPES} value={form.types} max={MAX.types} onChange={(types) => { if (types.includes('Moving soon') && !form.types.includes('Moving soon')) setMoving(true); set({ types }) }} />
        </div>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={heading}>You and Madrid</h2>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-cream p-1">
          {[false, true].map((m) => (
            <button key={String(m)} type="button" aria-pressed={moving === m} onClick={() => setMoving(m)}
              className={cn('min-h-11 rounded-full text-sm font-semibold', moving === m ? 'bg-lync-dark text-white' : 'text-dark/75')}>
              {m ? 'I’m moving there' : 'I’m here'}
            </button>
          ))}
        </div>
        <MonthPick label={moving ? 'Moving in' : 'Here since'} empty="Month" value={form.here_from} onChange={(v) => set({ here_from: v })} />
        {!short && <MonthPick label="Until (leave empty if you’re staying)" empty="Not sure" value={form.here_until} onChange={(v) => set({ here_until: v })} />}
        {!short && <div>
          <label htmlFor="neighbourhood" className={small}>Neighbourhood (optional, never your address)</label>
          <input id="neighbourhood" className={field} maxLength={MAX.neighbourhood} placeholder="Malasaña" value={form.neighbourhood} onChange={(e) => set({ neighbourhood: e.target.value })} />
        </div>}
      </section>

      <section id="likes" className={`${card} scroll-mt-4 space-y-4`}>
        <h2 className={heading}>What you like</h2>
        <ChipGroups name="What you like" groups={HOBBY_GROUPS} search="Search, like surfing" value={form.hobbies} max={MAX.hobbies} onChange={(hobbies) => set({ hobbies })} />
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={heading}>What kind of friend?</h2>
        <ChipGroups name="What kind of friend" groups={FRIEND_GROUPS} value={form.looking_for} max={MAX.looking_for} onChange={(looking_for) => set({ looking_for })} />
      </section>

      {!short && <GetToKnow answers={form.answers} learning={form.learning} onChange={set} />}

      {!short && <section className={`${card} space-y-3`}>
        <label htmlFor="about" className={`${heading} block`}>A little about you</label>
        <textarea id="about" rows={4} maxLength={MAX.about} className={field} placeholder="What does your perfect Sunday in Madrid look like?" value={form.about} onChange={(e) => set({ about: e.target.value })} />
        <p className="text-sm text-dark/75">{form.about.length}/{MAX.about}. No phone numbers, emails, usernames or links.</p>
      </section>}

      {events && events.length > 0 && (
        <section className={`${card} space-y-3`}>
          <h2 className={heading}>Events you’re going to</h2>
          <p className="text-sm text-dark/75">Optional. Other members will see these.</p>
          {events.map((event) => (
            <label key={event.id} className="flex cursor-pointer items-start gap-4 py-1.5">
              <input
                type="checkbox" className="mt-0.5 size-6 shrink-0 accent-lync-dark" checked={form.events.includes(event.id)}
                onChange={(e) => set({ events: e.target.checked ? [...form.events, event.id] : form.events.filter((id) => id !== event.id) })}
              />
              <span><span className="block font-semibold">{event.title}</span><span className="block text-sm text-dark/75">{event.when}</span></span>
            </label>
          ))}
        </section>
      )}

      {me.status !== 'approved' && (
        <label className={`${card} flex cursor-pointer items-start gap-4`}>
          <input
            type="checkbox" className="mt-0.5 size-6 shrink-0 accent-lync-dark" checked={form.says_whatsapp}
            onChange={(e) => set({ says_whatsapp: e.target.checked })}
          />
          <span>
            <span className="block font-semibold">I’m in the Lync WhatsApp group</span>
            <span className="block text-sm text-dark/75">Tick it if you are. It helps us find you faster if we don’t know your email yet.</span>
          </span>
        </label>
      )}

      <div className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <button disabled={busy !== null} className={`${primary} w-full py-4 text-lg`}>
          {busy === 'save' ? (onSent ? 'Sending your profile…' : 'Saving…') : me.status === 'new' ? 'Send my profile' : 'Save changes'}
        </button>
        <p role="status" className="text-center text-sm font-semibold text-lync-dark">{slow ? 'Your connection is slow. Keep this open, we’re still trying.' : ''}</p>
        {short && <p className="text-center text-sm text-dark/75">You can add more about you later, in Me.</p>}
        <p role="status" className="text-center text-sm font-semibold text-lync-dark">{saved ? 'Saved!' : ''}</p>
      </div>
    </form>
  )
}
