import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { site } from '@/lib/config';

export const metadata: Metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <div className="wrap pb-24">
      <PageHero kicker="Legal" title={<>Terms of <em>Service</em></>} lead="Last updated: January 1, 2027" />
      <article className="prose-synkro max-w-3xl">
      <p>These terms are an agreement between you and Atomvs (“we”) for the Atomvs desktop app, this website and the related services. By using Atomvs you accept them.</p>

      <h2>Your account</h2>
      <p>You need an account to use the AI features. Keep your password safe; you are responsible for activity on your account. You must be at least 16 years old, and if you are under 18 a parent or guardian must agree before you buy anything.</p>

      <h2>Plans, usage and limits</h2>
      <p>AI work is measured in credits. The pricing page shows how many credits each plan includes and when they refresh. What is left at that time does not carry over. Bought credits last 12 months. There are also daily limits on cloud builds and short-term rate limits; the pricing page shows what each plan includes. We may adjust limits to keep the service reliable and fair, and we will tell you before reducing what a paid plan includes.</p>

      <h2>Payments and cancellation</h2>
      <ul>
        <li>Paid plans renew automatically each billing period until you cancel.</li>
        <li>You can cancel at any time; you keep the paid plan until the end of the current period.</li>
        <li>Moving from Pro to Pro+ charges the whole price difference at once, on any day of the billing period, and adds the difference in credits. Moving to a cheaper plan takes effect at the end of the period.</li>
        <li>Payments are not refunded, and unused credits are not paid out, except where the law gives you that right. If you were charged by mistake, write to us and we will put it right.</li>
        <li>Payments are processed by Stripe. Prices are in US dollars, and tax is added where the law requires it.</li>
      </ul>

      <h2>Your code</h2>
      <p>You own your code and the code the AI writes for you. You give us permission to process the code and messages you send only as needed to provide the features you use (see the Privacy Policy).</p>

      <h2>AI output</h2>
      <p>AI suggestions can be wrong, insecure or incomplete. Review and test anything the agent writes before you rely on it or ship it. You are responsible for the code you publish.</p>

      <h2>Acceptable use</h2>
      <p>Do not use Atomvs to:</p>
      <ul>
        <li>break the law or infringe others’ rights;</li>
        <li>create malware or attack other systems;</li>
        <li>get around usage limits, share accounts, or resell access;</li>
        <li>reverse engineer or overload the service;</li>
        <li>use Cloud Build for anything other than building your app — for example mining cryptocurrency, attacking or scanning other systems, scraping, or relaying traffic;</li>
        <li>upload build archives meant to escape the build container, such as path-traversal entries, symbolic-link tricks or decompression bombs.</li>
      </ul>
      <p>We may suspend accounts that break these rules.</p>

      <h2>Availability and changes</h2>
      <p>We work to keep Atomvs available but do not guarantee it will be uninterrupted. We may change or discontinue features; for paid plans we will give reasonable notice of significant changes.</p>

      <h2>Disclaimer and liability</h2>
      <p>Atomvs is provided “as is”. To the extent the law allows, we are not liable for indirect or consequential damages, lost profits or lost data, and our total liability is limited to the amount you paid us in the 12 months before the claim or US$20, whichever is greater.</p>

      <h2>Ending your use</h2>
      <p>You can stop using Atomvs and delete your account at any time. We may end these terms if you break them.</p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of Canada. They do not take away rights that the law of the country you live in gives you as a consumer.</p>

      <h2>Contact</h2>
      <p>Atomvs, Canada — <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
    </article>
    </div>
  );
}
