import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, LegalSection } from '@/components/legal/legal-page'
import { LEGAL_CONTACT_EMAIL, legalIsDraft, metaPixelOn } from '@/data/legal'

export const metadata: Metadata = {
  title: 'Cookies',
  description: 'The cookies and browser storage the LYNC website uses, and how to remove them.',
  ...(legalIsDraft && { robots: { index: false } }),
}

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      intro={
        <p>
          {metaPixelOn
            ? 'Cookies are small files a website saves in your browser. We only use marketing cookies if you say yes.'
            : 'Cookies are small files a website saves in your browser. We do not use advertising cookies of our own.'}
        </p>
      }
    >
      <LegalSection title="What this website saves">
        <ul>
          <li>
            <strong>Pop-ups you have closed.</strong> Your browser remembers that you closed or used a
            pop-up, so we do not keep showing it. These notes have names starting with “lync-” and
            are saved in your browser’s storage, not in a cookie. They stay until you clear your browser.
          </li>
          <li>
            <strong>Partner staff sign-in</strong> (lync_partner). Only for partner staff who scan member
            cards. It keeps them signed in for up to one year.
          </li>
          {metaPixelOn && (
            <li>
              <strong>Your cookie choice</strong> (lync-cookie-choice). Remembers whether you said yes or
              no.
            </li>
          )}
        </ul>
        <p>
          We count visits with Vercel Web Analytics, which does not use third-party cookies. The{' '}
          <Link href="/privacy">privacy page</Link> says what it records.
        </p>
      </LegalSection>

      {metaPixelOn && (
        <LegalSection id="meta" title="Marketing cookies from Meta">
          <p>
            If you accept, Meta saves _fbp and _fbc cookies for up to 90 days, and a few notes in your browser’s storage
            (lastExternalReferrer, lastExternalReferrerTime and multiFbc). They help us see whether our
            ads work. If you say no, they are not saved. You can change your choice with “Cookie
            settings” at the bottom of any page.
          </p>
        </LegalSection>
      )}

      <LegalSection title="Other companies’ cookies">
        <p>
          Some pages show something from another company, and that company may save its own cookies:
        </p>
        <ul>
          <li>Calendly: the calendar for study abroad calls.</li>
          <li>Student Housing Abroad: the housing search.</li>
          <li>YouTube and Vimeo: retreat videos.</li>
          <li>Instagram, TikTok, YouTube or Vimeo: event videos, only after you press play.</li>
        </ul>
        <p>
          When you follow a link to book, pay, shop or join WhatsApp, you move to another website with
          its own cookie rules.
        </p>
      </LegalSection>

      <LegalSection title="How to remove them">
        <p>
          You can delete or block cookies and site storage in your browser settings. This website still
          works, but you may see a pop-up again. Questions? Write to{' '}
          <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
