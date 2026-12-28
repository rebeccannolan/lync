'use client'

import { useState } from 'react'
import { NewsletterSignup } from '@/components/newsletter/newsletter-signup'
import { SignInForm } from './sign-in-form'
import { card } from './ui'

/** For everyone who isn't on the early access list. `invited` adds the way in for girls who are. */
export function OpeningSoon({ invited, test }: { invited: boolean; test: boolean }) {
  const [signingIn, setSigningIn] = useState(false)
  return (
    <>
      {signingIn ? <SignInForm test={test} early /> : (
        <section className={`${card} p-6`}>
          <h2 className="font-display text-2xl font-semibold uppercase">Be the first to know</h2>
          <p className="mt-1 mb-5 text-[15px] text-dark/75">Leave your email and we’ll tell you when we open.</p>
          <NewsletterSignup />
        </section>
      )}
      {invited && (
        <button type="button" onClick={() => setSigningIn(!signingIn)} className="w-full py-2 text-center text-sm font-semibold text-lync-dark underline">
          {signingIn ? 'Back' : 'Already invited? Sign in'}
        </button>
      )}
    </>
  )
}
