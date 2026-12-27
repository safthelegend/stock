import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import type { Metadata } from "next";

const OG_ALT =
  "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.";
const OG = "https://stocktheblock.com/og-image.png?v=3";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy: Stock The Block" },
  alternates: { canonical: "/privacy" },
  description:
    "What information Stock The Block collects, why, who it is shared with, and the choices you have.",
  openGraph: { images: [{ url: OG, width: 1200, height: 630, alt: OG_ALT }] },
  twitter: { card: "summary_large_image", images: OG },
};

export default function PrivacyPage() {
  return (
    <>
      <PageSetup sheets={["site", "design"]} css="app/privacy/privacy.css" />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="privacy" />

      <main>
        <header id="top" className="wrap page-head">
          <p className="eyebrow">Legal</p>
          <h1>Privacy Policy</h1>
          <p className="body-p">
            This policy explains what information Stock The Block collects when you use this
            website, why we collect it, who else handles it, and the choices you have.
          </p>
        </header>

        <article className="wrap policy">
          <p className="meta">
            <b>Effective date:</b> September 29, 2026 · <b>Last updated:</b> December 26, 2026
          </p>

          <nav className="toc" aria-label="On this page">
            <b>Contents</b>
            <ol>
              <li>
                <a href="#who">Who we are</a>
              </li>
              <li>
                <a href="#summary">Summary</a>
              </li>
              <li>
                <a href="#collect">Information we collect</a>
              </li>
              <li>
                <a href="#use">How we use information</a>
              </li>
              <li>
                <a href="#public">What is made public</a>
              </li>
              <li>
                <a href="#share">Service providers</a>
              </li>
              <li>
                <a href="#never">What we don&apos;t do</a>
              </li>
              <li>
                <a href="#device">Storage on your device</a>
              </li>
              <li>
                <a href="#retention">How long we keep information</a>
              </li>
              <li>
                <a href="#security">Security</a>
              </li>
              <li>
                <a href="#children">Children and students</a>
              </li>
              <li>
                <a href="#rights">Your choices and rights</a>
              </li>
              <li>
                <a href="#links">Links to other websites</a>
              </li>
              <li>
                <a href="#changes">Changes to this policy</a>
              </li>
              <li>
                <a href="#contact">Contact us</a>
              </li>
            </ol>
          </nav>

          <h2 id="who">1. Who we are</h2>
          <p>
            Stock The Block (“Stock The Block,” “we,” “us” or “our”) is a student-run food recovery
            program in New York City and on Long Island. We move sealed, surplus cafeteria food from
            schools to nearby food banks and community fridges. This policy covers this website,
            including the public pages, the public delivery log and the member portal (together, the
            “Site”).
          </p>
          <p>
            We are a volunteer student project, not a business. We do not sell anything through the
            Site and we do not make money from your information.
          </p>

          <h2 id="summary">2. Summary</h2>
          <ul>
            <li>
              You can read the public pages without giving us any information. We run no analytics,
              no advertising and no tracking cookies.
            </li>
            <li>If you send the contact form, we store what you type so we can reply.</li>
            <li>
              If you are a member and sign in with Google, we store your name, email address and the
              deliveries you log.
            </li>
            <li>
              The public delivery log shows only a delivery&apos;s date, weight, number of food
              types, review status, the school it came from and that school&apos;s borough, the
              community fridge it went to, and, once an administrator has accepted the delivery, its
              photo, unless the administrator keeps that photo private. It never shows names, email
              addresses or notes.
            </li>
            <li>
              Some parts of the Site load content from outside services (GitHub, which hosts the
              Site, and Google). The map&apos;s street background comes from OpenStreetMap, but only
              after you tap the map. These services receive basic technical information, such as
              your IP address, when your browser contacts them.
            </li>
            <li>We never sell or rent personal information.</li>
          </ul>

          <h2 id="collect">3. Information we collect</h2>

          <h3 id="collect-browsing">3.1 When you visit the Site</h3>
          <p>
            We do not collect information about visitors to the public pages. However, like any
            website, your browser must contact certain servers to load the pages, and those services
            may record technical information about the request:
          </p>
          <ul>
            <li>
              <b>Website hosting (GitHub Pages).</b> The Site is hosted by GitHub. When you load a
              page, GitHub receives your IP address and standard request details (such as browser
              type and the page requested), and may log visitor IP addresses for security purposes.
              We do not have access to these logs.
            </li>
            <li>
              <b>Fonts (Google Fonts).</b> Our pages load typefaces from Google Fonts, so your
              browser sends your IP address and browser details to Google.
            </li>
            <li>
              <b>Maps (OpenStreetMap).</b> The maps on the home page, the Find a Fridge page and the
              member portal show districts, school locations and community fridge locations from
              files stored on the Site. The street background (“tiles”) comes from the OpenStreetMap
              Foundation’s tile servers. On the home page and the Find a Fridge page it loads only
              after you tap, click or select the map, or press a button that shows something on it.
              In the member portal’s Directions tab it loads with the directions. Once it loads,
              your browser sends your IP address and the map area being viewed to the OpenStreetMap
              Foundation.
            </li>
            <li>
              <b>Your location, only if you share it.</b> If you press “Find the closest” on the
              Find a Fridge page, your browser asks whether to share your location. If you allow it,
              the page uses it on your device to sort the fridges by distance and to mark where you
              are. It is not sent to us or saved, and it is gone when you leave the page. If you
              have also turned on the map’s streets, the area shown around you is requested from
              OpenStreetMap as described above. “Directions” buttons open Google Maps, which has its
              own privacy policy.
            </li>
            <li>
              <b>Database (Google Firebase).</b> The home page (for the live impact counter and the
              contact form), the delivery log, the Find a Fridge page and the member portal load
              code from Google&apos;s servers and connect to our Google Firebase database. Google
              receives your IP address and browser details when this happens.
            </li>
          </ul>

          <h3 id="collect-contact">3.2 When you contact us</h3>
          <p>If you send the “Work with us” form on the home page, we collect:</p>
          <ul>
            <li>your name and email address (required);</li>
            <li>
              the role you choose (for example, school administrator, student or partner
              organization);
            </li>
            <li>your school or organization, if you enter one;</li>
            <li>your message, if you write one; and</li>
            <li>the date and time you sent it.</li>
          </ul>
          <p>
            When you send the form, it is saved in our database (Google Firebase) and a copy is
            emailed to our team inbox, stockingtheblock@gmail.com, through FormSubmit, a
            form-to-email service.
          </p>
          <p>
            If you email us instead, we receive your email address and whatever you include in the
            email.
          </p>

          <h3 id="collect-members">3.3 When a member uses the member portal</h3>
          <p>
            The member portal is for Stock The Block volunteers. It is not needed to use any other
            part of the Site. Anyone can sign in and log deliveries, but an administrator verifies
            each new account, and its deliveries are not confirmed or shown on the public delivery
            log until then.
          </p>
          <ul>
            <li>
              <b>Sign-in.</b> Members sign in with their Google account through Google Firebase
              Authentication. We receive the account&apos;s name, email address, a Google account
              identifier and, if the account has one, a link to its profile photo.{" "}
              <b>We never see or store your Google password.</b> Google&apos;s handling of your
              account is covered by{" "}
              <a href="https://policies.google.com/privacy" rel="noopener">
                Google&apos;s Privacy Policy
              </a>
              .
            </li>
            <li>
              <b>Member profile and verification.</b> The first time you open the portal, we save
              your name and email address so an administrator can verify your account. We also
              record whether an account is a verified member or an administrator, and which
              administrator verified it and when.
            </li>
            <li>
              <b>Delivery records.</b> For each delivery a member logs, we store: the delivery date,
              a box ID that the portal assigns automatically, the school the food came from, where
              it was delivered, its total weight, a list of foods and amounts, optional notes, the
              member&apos;s account identifier and email address, the time it was logged, and its
              review status, including any reviewer note and the email address of the administrator
              who reviewed it.
            </li>
            <li>
              <b>Schools and hauls.</b> For each school we keep the names and contact details of its
              student leads, school staff and the fridges and pantries it works with. When a member
              signs up for a haul or as a backup, we store their name with it. Verified members can
              see all of this, except school staff details, which only administrators can see.
            </li>
            <li>
              <b>Photos.</b> A member may attach a photo of the food. Before uploading, the photo is
              resized and re-saved in the browser, which removes embedded information such as the
              photo&apos;s GPS location and camera details. Photos should show food only, never
              people. Once an administrator accepts the delivery, its photo is shown on the public
              delivery log, unless the administrator chooses to keep it private.
            </li>
            <li>
              <b>Temperature readings.</b> When our box sensors are in use, a delivery may include
              temperature readings from the box. These are about the food, not about any person.
            </li>
          </ul>

          <h2 id="use">4. How we use information</h2>
          <p>We use the information described above only to:</p>
          <ul>
            <li>
              reply to messages and follow up with schools, partners and students who contact us;
            </li>
            <li>let members sign in and control who can log and review deliveries;</li>
            <li>plan hauls, and email members reminders about the ones they signed up for;</li>
            <li>
              record, review and correct deliveries, and keep food-safety records for the food we
              move;
            </li>
            <li>
              publish the public delivery log and overall totals (see{" "}
              <a href="#public">section 5</a>);
            </li>
            <li>keep the Site secure and prevent spam and misuse; and</li>
            <li>meet legal obligations, if any apply.</li>
          </ul>

          <h2 id="public">5. What is made public</h2>
          <p>
            The <SiteLink href="/log">delivery log</SiteLink> is public and can be viewed by anyone.
            For each delivery it shows only:
          </p>
          <ul>
            <li>the delivery date;</li>
            <li>the total weight;</li>
            <li>the number of kinds of food in the box;</li>
            <li>whether it is awaiting review or has been verified;</li>
            <li>
              the school the food came from, and that school&apos;s borough (for example, Brooklyn);
            </li>
            <li>the community fridge it was delivered to; and</li>
            <li>
              once the delivery is verified, its photo, unless an administrator keeps it private.
            </li>
          </ul>
          <p>
            It does not show who made the delivery, the box ID, notes or reviewer notes. Deliveries
            that an administrator rejects are removed from the public log. Contact form messages and
            member account details are never made public.
          </p>

          <h2 id="share">6. Service providers</h2>
          <p>
            We use the following outside services to run the Site. They handle information on our
            behalf or, as described in section 3.1, receive technical information directly from your
            browser. Each is governed by its own privacy policy.
          </p>
          <div className="tbl">
            <table>
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">What it does</th>
                  <th scope="col">Information involved</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    GitHub Pages (
                    <a
                      href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
                      rel="noopener"
                    >
                      privacy
                    </a>
                    )
                  </td>
                  <td>Hosts the Site</td>
                  <td>IP address and request details</td>
                </tr>
                <tr>
                  <td>
                    Google Firebase (
                    <a href="https://firebase.google.com/support/privacy" rel="noopener">
                      privacy
                    </a>
                    )
                  </td>
                  <td>Database and member sign-in</td>
                  <td>
                    Contact form messages, member accounts, delivery records and photos, public log;
                    IP address and browser details
                  </td>
                </tr>
                <tr>
                  <td>
                    FormSubmit (
                    <a href="https://formsubmit.co" rel="noopener">
                      formsubmit.co
                    </a>
                    )
                  </td>
                  <td>Emails each “Work with us” form message to our team inbox</td>
                  <td>What you enter in the form; IP address and browser details</td>
                </tr>
                <tr>
                  <td>
                    Google Fonts (
                    <a href="https://developers.google.com/fonts/faq/privacy" rel="noopener">
                      privacy
                    </a>
                    )
                  </td>
                  <td>Provides the Site&apos;s typefaces</td>
                  <td>IP address and browser details</td>
                </tr>
                <tr>
                  <td>
                    OpenStreetMap Foundation (
                    <a href="https://osmfoundation.org/wiki/Privacy_Policy" rel="noopener">
                      privacy
                    </a>
                    )
                  </td>
                  <td>Provides the maps&apos; street background, after you ask for it</td>
                  <td>IP address and the map area viewed</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Our information is stored on these providers&apos; servers, which may be located in the
            United States or other countries. Apart from these providers, we share personal
            information only: with other Stock The Block team members who need it for the program;
            with a school or partner organization when you ask us to connect you; if required by
            law, such as a valid subpoena or court order; or to protect the safety of any person.
          </p>

          <h2 id="never">7. What we don&apos;t do</h2>
          <ul>
            <li>We do not sell, rent or trade personal information.</li>
            <li>We do not show advertising or share information with advertisers.</li>
            <li>We do not use analytics, tracking pixels, fingerprinting or tracking cookies.</li>
            <li>
              We do not collect or store your location. The Find a Fridge page can use it on your
              device, if you allow it, to sort the list.
            </li>
            <li>We do not use personal information for automated decision-making or profiling.</li>
          </ul>

          <h2 id="device">8. Storage on your device</h2>
          <p>
            The Site does not set cookies. It stores a few small items in your browser&apos;s local
            storage. These stay on your device and are never sent to us:
          </p>
          <div className="tbl">
            <table>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <code>stb-theme</code>
                  </td>
                  <td>Remembers the color theme you pick (light, dark or stock).</td>
                </tr>
                <tr>
                  <td>
                    <code>stb-member</code>
                  </td>
                  <td>
                    Set only after a member signs in, so the “Sign in” button reads “Visit Portal.”
                    It is removed when the member signs out.
                  </td>
                </tr>
                <tr>
                  <td>Offline copy of the Site</td>
                  <td>
                    Where your browser supports it, a copy of the Site&apos;s pages and files is
                    saved so the Site loads faster and works offline.
                  </td>
                </tr>
                <tr>
                  <td>Firebase sign-in state</td>
                  <td>
                    Member portal only. Keeps a member signed in until they sign out. During Google
                    sign-in, Google may set its own cookies on its own website under Google&apos;s
                    policies.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            You can delete all of these at any time by clearing this site&apos;s data in your
            browser settings.
          </p>

          <h2 id="retention">9. How long we keep information</h2>
          <p>
            We keep personal information only for as long as we need it for the purposes described
            in this policy. Delivery records may be kept for as long as the program runs, as a
            record of the food we have moved. When information is no longer needed, we delete it or
            remove the details that identify you. We may keep information longer where the law
            requires it.
          </p>

          <h2 id="security">10. Security</h2>
          <p>
            We take reasonable steps to protect the information we hold. Database access is
            controlled by security rules that let a member see only their own deliveries and let
            only approved administrators see contact messages and all delivery records. Sign-in is
            handled by Google, so we never hold passwords. All connections to the Site and our
            database are encrypted (HTTPS). No system is perfectly secure, however, and we cannot
            guarantee the security of information sent over the internet. If we learn of a security
            breach that affects your personal information, we will notify you as required by law.
          </p>

          <h2 id="children">11. Children and students</h2>
          <p>
            The Site is meant for school staff, partner organizations and high school students. It
            is not directed to children under 13, and we do not knowingly collect personal
            information from children under 13. If you are under 13, please do not send us your
            information; ask a parent, guardian or teacher to contact us for you. If we learn that
            we have collected personal information from a child under 13, we will delete it
            promptly. If you believe this has happened, please <a href="#contact">contact us</a>.
          </p>
          <p>Member accounts are only for people who are at least 13 years old.</p>
          <p>
            We do not receive student records from schools. The only student information we hold is
            what a student member or other person gives us directly through the Site or by email.
          </p>

          <h2 id="rights">12. Your choices and rights</h2>
          <p>You can contact us at any time to:</p>
          <ul>
            <li>ask what personal information we hold about you;</li>
            <li>correct information that is wrong;</li>
            <li>ask us to delete your information; or</li>
            <li>withdraw from the member program.</li>
          </ul>
          <p>
            We will respond as soon as we reasonably can. We may need to confirm your identity
            before acting on a request, for example by replying to the email address we have on
            file. A parent or guardian may make these requests on behalf of their child. We may keep
            some information where we need it for a legitimate reason, such as a record of a
            delivery, or where the law requires it.
          </p>
          <p>
            You can also choose not to use the contact form or the member portal. All public pages
            work without them.
          </p>

          <h2 id="links">13. Links to other websites</h2>
          <p>
            The Site links to other websites, such as the sources we cite and our service
            providers&apos; policies. We are not responsible for the content or privacy practices of
            those websites. Their own privacy policies apply when you visit them.
          </p>

          <h2 id="changes">14. Changes to this policy</h2>
          <p>
            We may update this policy from time to time. When we do, we will post the new version on
            this page and change the “Last updated” date at the top. Changes take effect when they
            are posted. By continuing to use the Site after a change, you accept the updated policy.
          </p>

          <h2 id="contact">15. Contact us</h2>
          <p>
            For questions about this policy or to make a request about your information, email us at{" "}
            <a href="mailto:contact@stocktheblock.com">contact@stocktheblock.com</a>.
          </p>
        </article>
      </main>

      <Footer current="privacy" />
      <SiteEffects offline />
    </>
  );
}
