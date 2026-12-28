'use client'

import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'
import { PILL_BLUE } from '@/components/ui/pill'
import { cn } from '@/lib/utils'

/** Makes the screenshot smaller before it leaves the phone, but still easy to read. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/jpeg', 0.88))
}

// 16px text on purpose: iPhones zoom in on anything smaller.
const FIELD =
  'w-full min-h-12 rounded-xl border border-[#7f8db0] bg-white px-4 py-3 text-base text-navy outline-none placeholder:text-slate focus:border-lync-dark focus:ring-2 focus:ring-lync/30'

function Field({ label, name, ...input }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`apply-${name}`} className="mb-1.5 block font-semibold">{label}</label>
      <input id={`apply-${name}`} name={name} className={FIELD} {...input} />
    </div>
  )
}

function Tick({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5 text-[15px] leading-relaxed">
      <input type="checkbox" name={name} value="yes" required className="mt-1 size-5 shrink-0 accent-lync-dark" />
      <span>{children}</span>
    </label>
  )
}

export function ApplyForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState('')
  const [file, setFile] = useState('')
  const done = useRef<HTMLDivElement>(null)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setState('sending')
    setError('')
    try {
      const picked = form.get('screenshot')
      // When the browser can't read the picture, the server tries, and says so if it can't either.
      if (picked instanceof File && picked.size) form.set('screenshot', await shrink(picked).catch(() => picked), 'stats.jpg')
      const res = await fetch('/api/creators', { method: 'POST', body: form })
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(body.error || (res.status === 413 ? 'That screenshot is too big. Try a smaller one.' : 'Something went wrong. Please try again.'))
      setState('done')
      requestAnimationFrame(() => done.current?.focus())
    } catch (err) {
      setState('idle')
      setError(err instanceof TypeError ? 'You seem to be offline. Please try again.' : (err as Error).message)
    }
  }

  if (state === 'done') {
    return (
      <div ref={done} tabIndex={-1} role="status" className="max-w-xl rounded-[20px] bg-white p-6 outline-none lg:p-7">
        <h3 className="headline text-[28px]">we got it 🤍</h3>
        <p className="mt-3 leading-relaxed">thank you for applying. we watch your videos ourselves and write to you by email.</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit}>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Your name" name="name" placeholder="First and last name" autoComplete="name" required maxLength={80} />
        <Field label="Your email" name="email" type="email" placeholder="you@email.com" autoComplete="email" required maxLength={200} />
        <Field label="TikTok" name="tiktok" placeholder="@yourname" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} />
        <Field label="Instagram" name="instagram" placeholder="@yourname" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} />
        <Field label="Your best video" name="video" placeholder="Paste the link" inputMode="url" autoCapitalize="none" required maxLength={500} />
        <Field label="Your neighborhood in Madrid" name="neighborhood" placeholder="Malasaña" required maxLength={60} />
        <div>
          <p id="apply-shot" className="mb-1.5 font-semibold">Screenshot of your stats <span className="font-normal text-slate">(optional)</span></p>
          <label className={cn(FIELD, 'flex cursor-pointer items-center focus-within:border-lync-dark focus-within:ring-2 focus-within:ring-lync/30')}>
            <span className={cn('min-w-0 break-words', !file && 'text-slate')}>{file || 'Views and top cities, last 30 days'}</span>
            <input type="file" name="screenshot" accept="image/*" aria-labelledby="apply-shot" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')} />
          </label>
        </div>
        <div className="sm:col-span-2 lg:pt-6">
          <Tick name="adult">I’m 18 or older.</Tick>
          <Tick name="agree">
            Lync may contact me about the creator program. I read the{' '}
            <Link href="/privacy#creators" target="_blank" className="font-semibold text-lync-dark underline underline-offset-2">privacy text</Link>.
          </Tick>
        </div>
      </div>
      {/* People never see this box. Robots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p role="alert" className={cn('mt-4 font-semibold text-red-800', !error && 'hidden')}>{error}</p>
      <button disabled={state === 'sending'} className={cn(PILL_BLUE, 'mt-5 disabled:opacity-60')}>
        {state === 'sending' ? 'sending…' : 'send my application'}
      </button>
      <p className="mt-4 text-sm text-slate">girls only, 18 or older. free events come with a partnership label on your post.</p>
    </form>
  )
}
