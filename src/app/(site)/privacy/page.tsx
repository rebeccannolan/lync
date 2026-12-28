import type { Metadata } from 'next'
import Link from 'next/link'
import { Fill, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { LEGAL_CONTACT_EMAIL, legalIsDraft, metaPixelOn, textsOn } from '@/data/legal'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What LYNC collects about you, why, who helps us handle it, and your rights.',
  ...(legalIsDraft && { robots: { index: false } }),
}

const contact = <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro={
        <p>
          This page says what we collect about you, why, who helps us handle it, and how to see it,
          change it or have it deleted. Questions? Write to {contact}.
        </p>
      }
    >
      <LegalSection title="Who we are">
        <p>
          LYNC is a friendship community for women in Madrid. The business responsible for your data
          (the “controller”) is:
        </p>
        <ul>
          <li>Name: <Fill field="legalName" /></li>
          <li>Tax number: <Fill field="taxNumber" /></li>
          <li>Address: <Fill field="address" /></li>
          <li>Email: {contact}</li>
        </ul>
      </LegalSection>

      <LegalSection title="What we collect and why">
        <p>
          <strong>When you give us your email.</strong> We save your email and, if you add it, your
          first name. We use them to send you LYNC news, events and guides, and to give you the
          invite to our WhatsApp group. If you join a retreat list, we also use them to tell you
          about retreats. Our emails can record whether you opened them. Legal reason: your consent.
          You can unsubscribe from any email.
        </p>
        <p>
          <strong>When you ask for an event.</strong> If you tell us which event you want back, or send
          us an idea, we save your email with what you asked for, and only use it to tell you about
          that. Legal reason: your consent. You can ask us to delete it at any time.
        </p>
        <p>
          <strong>When you book an event.</strong> The booking form asks for your name, email, phone
          number and where you are from, plus <Fill field="otherBookingQuestions" />. We use this to
          run the event and contact you about it. Legal reason: our contract with you. The form also
          has an optional box, not ticked for you, to get news and offers by text and WhatsApp. If you
          tick it, we save your choice. Legal reason: your consent, which you can take back at any
          time. We also add
          your name, email and phone number to our email list for event news. Legal reason: the
          consent you give in the booking terms. You can unsubscribe at any time.
        </p>
        <p>
          <strong>Where you are from and your age.</strong> We use the answers to show which countries our
          community comes from. The website only shows a list of flags, never who chose which country.
          On our event pages and lists we also show facts about the group that booked, such as how many
          girls are going, their usual ages and their countries, and the same about the girls at our
          past events, but never names.
          Legal reason: our legitimate interest in showing what the community is like.
        </p>
        <p>
          <strong>When you pay.</strong> Memberships and retreats are paid through Stripe. You type
          your card details on Stripe’s page and they never reach this website. We can see your name,
          email, what you paid for and whether a membership is active. Legal reason: our contract with
          you, and our legal duty to keep accounts.
        </p>
        <p>
          <strong>When you use your member card.</strong> Your card has its own private link. When a
          partner scans it, their staff see your name and whether your membership is active. We save
          your name, your membership number, the partner and the time. Legal reason: our contract with
          you.
        </p>
        <p>
          <strong>When you join the WhatsApp group.</strong> The other members of the group can see
          your phone number or username, and whatever your WhatsApp settings show, such as your photo.
          Joining is your choice and you can leave at any time. Legal reason: your consent.
        </p>
        <p>
          <strong>Photos and videos at events.</strong> We may take photos and videos and use them on
          our website, social media and marketing, as the booking terms explain. If you do not want to
          appear, write to {contact} at least 24 hours before the event. You can also ask us later to
          take a photo down.
        </p>
        <p>
          <strong>When you visit the website.</strong> We count visits with Vercel Web Analytics: the
          page, the site you came from, your approximate location (country, region and city), and your
          type of device and browser. It recognises a visit for up to 24 hours and does not use
          third-party cookies. Legal reason: our legitimate interest in knowing which pages are
          useful. See also our <Link href="/cookies">cookies page</Link>.
        </p>
        <p>
          <strong>When you write to us.</strong> We use your message and contact details to answer
          you. Legal reason: our legitimate interest in answering.
        </p>
        <p>
          You do not have to give us any of this, but we cannot take a booking or send you an invite
          without the details each form needs. The website does not make automated decisions about you.
        </p>
      </LegalSection>

      <LegalSection id="creators" title="The creator program">
        <p>
          <strong>When you apply.</strong> We save your name, email, TikTok and Instagram names, the video
          you send us, your neighborhood, and the screenshot of your stats if you add one. We also save that
          you are 18 or older and that you agreed. We look at your public videos ourselves and write down
          your usual views, likes and comments, and how often you post. We use this to choose who we invite
          and to write to you about the program. Nothing of it is shown on the website. A person decides, not
          a computer. Legal reason: your consent, which you can take back at any time.
        </p>
        <p>
          <strong>When you come to an event as a creator.</strong> We save which event you were invited to,
          when your video is due, the link to it, how many stories you posted and the emails we sent you.
          Legal reason: our agreement with you.
        </p>
        <p>
          <strong>How long.</strong> We delete all of it <Fill field="keepCreators" /> after you applied, or{' '}
          <Fill field="keepCreators" /> after the last event you were invited to. Want it gone sooner? Write
          to {contact}. To stop spam, we also keep a scrambled version of your IP address and email for two days.
        </p>
      </LegalSection>

      {metaPixelOn && (
        <LegalSection id="meta" title="Meta ads">
          <p>
            If you accept marketing cookies, the Meta pixel tells Meta (Facebook and Instagram) which
            pages you view, when you click to book or pay, and when you sign up. Meta also receives your
            IP address and details about your browser and device. We do not send Meta your name, email
            or phone number this way. We use it to see whether our ads work and to show them to the
            right people. It never runs on member card pages.
            Legal reason: your consent. If you say no, the pixel does not load. You can change your mind
            with “Cookie settings” at the bottom of any page.
          </p>
        </LegalSection>
      )}

      {textsOn && (
        <LegalSection id="texts" title="Texts and WhatsApp messages">
          <p>
            If you agree to messages about your events, we use your phone number, first name and event
            details to send them by SMS or WhatsApp. We keep a record of what you agreed to and when, and
            of the messages sent and received. Legal reason: your consent. To stop, reply STOP or use
            our <Link href="/stop">stop page</Link>. Twilio sends the SMS messages and Telnyx sends the
            WhatsApp messages. We keep these records for: <Fill field="keepTexts" />.
          </p>
        </LegalSection>
      )}

      <LegalSection title="Who helps us handle it">
        <p>These companies handle data for us or receive it when you use their service:</p>
        <ul>
          <li><strong>MailerLite</strong>: our email list and newsletters.</li>
          <li><strong>Acuity Scheduling</strong>, part of Squarespace: event bookings.</li>
          <li><strong>Stripe</strong>: payments for memberships and retreats.</li>
          <li><strong>Resend</strong>: sends our emails to creators.</li>
          <li><strong>Vercel</strong>: runs this website and counts visits.</li>
          {metaPixelOn && (
            <li><strong>Meta</strong> (Facebook and Instagram): our ads, only if you accept marketing cookies.</li>
          )}
          <li><strong>Our database</strong>, for member card scans and the creator program: <Fill field="databaseHost" />.</li>
          <li>
            <strong>WhatsApp</strong>: our group chat. WhatsApp Ireland Limited runs it under its own
            privacy policy.
          </li>
          <li>
            <strong>Google Fonts and Sanity</strong>: your browser loads our lettering from Google and
            many of our pictures from Sanity, so both receive your IP address.
          </li>
          <li>
            <strong>Calendly, Student Housing Abroad, YouTube and Vimeo</strong>: some pages show a
            calendar, housing search or video from them. They receive your IP address and anything you
            type into their part of the page, under their own privacy policies.
          </li>
        </ul>
        <p>
          We also share what is needed with the venues and partners who host an event or retreat, and
          with authorities when the law requires it.
        </p>
      </LegalSection>

      <LegalSection title="Data outside the EU">
        <p>
          Some of these companies are in the United States or may use your data there. Vercel,
          Squarespace, Stripe and Resend say they follow the EU-U.S. Data Privacy Framework, which the European
          Commission accepts as protection for this data. MailerLite says it stores its data in the EU,
          and uses the European Commission’s standard contract clauses when data goes to a country
          without that kind of approval. Write to us if you want to know more.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <ul>
          <li>Email list: until you unsubscribe.</li>
          <li>Event bookings: <Fill field="keepBookings" />.</li>
          <li>Payments and invoices: as long as tax and accounting law requires.</li>
          <li>Member card scans: <Fill field="keepMemberScans" />.</li>
          <li>
            Creator program: <Fill field="keepCreators" /> after you applied or after your last event with us.
          </li>
          <li>Event photos and videos: until you ask us to remove them.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>You can ask us to:</p>
        <ul>
          <li>show you the data we have about you and give you a copy;</li>
          <li>correct it;</li>
          <li>delete it;</li>
          <li>stop or limit how we use it, including for marketing;</li>
          <li>send it to you or another company in a common file format.</li>
        </ul>
        <p>
          You can also take back your consent at any time. That does not change what we did before. Write
          to {contact}. It is free, and we answer within one month. We may need to check that it is you.
        </p>
        <p>
          If you are not happy with our answer, you can complain to the Spanish data protection
          authority, the Agencia Española de Protección de Datos, at{' '}
          <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a> or
          Paseo de la Castellana 141, 28046 Madrid.
        </p>
      </LegalSection>

      <LegalSection title="Age">
        <p>To join LYNC or book with us you must be at least <Fill field="minimumAge" />.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          When we change how we use your data, we update this page and the date at the top.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
