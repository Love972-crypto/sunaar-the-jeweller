import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Private Jewellery Appointment",
  description:
    "Book a private in-showroom or video jewellery consultation with a Sunaar expert.",
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; submitted?: string }>;
}) {
  const { service, submitted } = await searchParams;
  const minimumDate = new Date().toISOString().slice(0, 10);
  const isVideoAppointment = service === "video";
  const conciergePhone = process.env.NEXT_PUBLIC_CONCIERGE_PHONE?.trim();
  const whatsappPhone =
    process.env.NEXT_PUBLIC_WHATSAPP_PHONE?.replace(/\D/g, "") ||
    conciergePhone?.replace(/\D/g, "");

  return (
    <main className="page-shell appointments-page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-current="page">Private appointment</li>
        </ol>
      </nav>

      <header className="appointment-hero">
        <div className="appointment-hero-copy">
          <p className="page-eyebrow">Private appointment</p>
          <h1 className="page-title">Your time, beautifully considered.</h1>
          <p className="page-lede">
            Explore the collection at your pace with a dedicated Sunaar expert.
            We can help with styling, sizing, gifting or creating something
            entirely personal.
          </p>
          <div className="appointment-highlights" aria-label="Appointment benefits">
            <span>One-to-one guidance</span>
            <span>No obligation</span>
            <span>Showroom or video</span>
          </div>
        </div>
        <div className="appointment-hero-art appointment-orbit" aria-hidden="true">
          <span className="appointment-gem" />
        </div>
      </header>

      <section className="section appointment-grid" aria-labelledby="appointment-form-heading">
        <div className="appointment-intro">
          <p className="section-kicker">Begin your visit</p>
          <h2 id="appointment-form-heading">Tell us what you have in mind</h2>
          <p>
            Share a few details and our concierge will call to confirm your
            preferred time. Most appointments take 30–45 minutes.
          </p>

          <dl className="appointment-contact-list contact-list">
            <div>
              <dt>{conciergePhone ? "Call the concierge" : "Confirmation"}</dt>
              <dd>
                {conciergePhone ? (
                  <a href={`tel:${conciergePhone}`}>{conciergePhone}</a>
                ) : (
                  "A concierge will call within two business hours"
                )}
              </dd>
            </div>
            {whatsappPhone ? (
              <div>
                <dt>WhatsApp</dt>
                <dd>
                  <a
                    href={`https://wa.me/${whatsappPhone}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Start a conversation
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Hours</dt>
              <dd>Monday–Saturday · 10:30 AM–7:30 PM</dd>
            </div>
          </dl>
        </div>

        <form className="appointment-form" action="/api/appointments" method="post">
          <input aria-hidden="true" autoComplete="off" className="sr-only" name="website" tabIndex={-1} type="text" />
          {submitted === "error" ? (
            <div className="appointment-error" role="alert">
              <strong>We could not send your request.</strong>
              <p>
                Please review the required details and try again. If the issue
                continues, ask the concierge to arrange your appointment directly.
              </p>
            </div>
          ) : null}

          {submitted === "1" || submitted === "demo" ? (
            <div className="appointment-success" role="status">
              {submitted === "demo" ? (
                <>
                  <strong>Your request passed preview validation.</strong>
                  <p>
                    This demo does not deliver live leads yet. Connect the CRM or
                    appointment webhook before accepting customer requests.
                  </p>
                </>
              ) : (
                <>
                  <strong>Your appointment request is with our concierge.</strong>
                  <p>
                    We will call you within two business hours to confirm the date,
                    time and pieces you would like to see.
                  </p>
                </>
              )}
            </div>
          ) : null}

          <fieldset className="appointment-choice">
            <legend>How would you like to meet?</legend>
            <label>
              <input
                defaultChecked={!isVideoAppointment}
                name="format"
                type="radio"
                value="showroom"
              />
              <span>
                <strong>At the showroom</strong>
                <small>See and try the pieces in person</small>
              </span>
            </label>
            <label>
              <input
                defaultChecked={isVideoAppointment}
                name="format"
                type="radio"
                value="video"
              />
              <span>
                <strong>By video call</strong>
                <small>A guided viewing, wherever you are</small>
              </span>
            </label>
          </fieldset>

          <div className="form-grid">
            <div className="field field-wide">
              <label htmlFor="appointment-name">Full name</label>
              <input
                autoComplete="name"
                id="appointment-name"
                name="name"
                placeholder="Your name"
                required
                type="text"
              />
            </div>
            <div className="field">
              <label htmlFor="appointment-phone">Mobile number</label>
              <input
                autoComplete="tel"
                id="appointment-phone"
                inputMode="tel"
                name="phone"
                pattern="[0-9+() -]{8,20}"
                placeholder="+91"
                required
                type="tel"
              />
            </div>
            <div className="field">
              <label htmlFor="appointment-email">Email address</label>
              <input
                autoComplete="email"
                id="appointment-email"
                name="email"
                placeholder="you@example.com"
                type="email"
              />
            </div>
            <div className="field">
              <label htmlFor="appointment-city">City</label>
              <input
                autoComplete="address-level2"
                id="appointment-city"
                name="city"
                placeholder="Your city"
                required
                type="text"
              />
            </div>
            <div className="field">
              <label htmlFor="appointment-interest">What are you exploring?</label>
              <select
                defaultValue={service === "bespoke" ? "bespoke" : ""}
                id="appointment-interest"
                name="interest"
                required
              >
                <option disabled value="">
                  Select an interest
                </option>
                <option value="bridal">Bridal jewellery</option>
                <option value="engagement">Engagement rings</option>
                <option value="everyday">Everyday fine jewellery</option>
                <option value="gifting">A meaningful gift</option>
                <option value="bespoke">Bespoke design</option>
                <option value="other">Something else</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="appointment-date">Preferred date</label>
              <input id="appointment-date" min={minimumDate} name="preferredDate" required type="date" />
            </div>
            <div className="field">
              <label htmlFor="appointment-time">Preferred time</label>
              <select
                defaultValue=""
                id="appointment-time"
                name="preferredTime"
                required
              >
                <option disabled value="">
                  Select a time
                </option>
                <option value="10:30-12:30">10:30 AM–12:30 PM</option>
                <option value="12:30-15:00">12:30 PM–3:00 PM</option>
                <option value="15:00-17:30">3:00 PM–5:30 PM</option>
                <option value="17:30-19:30">5:30 PM–7:30 PM</option>
              </select>
            </div>
            <div className="field field-wide">
              <label htmlFor="appointment-message">
                Anything we should prepare for you? <small>(optional)</small>
              </label>
              <textarea
                id="appointment-message"
                name="message"
                placeholder="A style, budget, occasion or piece you would like to see"
                rows={4}
              />
            </div>
          </div>

          <label className="consent-field">
            <input name="contactConsent" required type="checkbox" value="yes" />
            <span>
              I agree to be contacted about this appointment. This does not opt
              me into promotional messages.
            </span>
          </label>

          <div className="appointment-actions">
            <button className="button button-primary" type="submit">
              Request my appointment
            </button>
            <p>
              By continuing, you acknowledge our <Link href="/privacy">privacy policy</Link>.
            </p>
          </div>
        </form>
      </section>

      <section className="section appointment-steps" aria-labelledby="appointment-steps-heading">
        <div className="section-heading">
          <p className="section-kicker">What happens next</p>
          <h2 id="appointment-steps-heading">A thoughtful visit from the first hello</h2>
        </div>
        <ol className="steps-grid">
          <li className="appointment-step">
            <span aria-hidden="true">01</span>
            <h3>We listen</h3>
            <p>Your concierge confirms the occasion, style and timing.</p>
          </li>
          <li className="appointment-step">
            <span aria-hidden="true">02</span>
            <h3>We curate</h3>
            <p>A personal edit is prepared before you arrive or join the call.</p>
          </li>
          <li className="appointment-step">
            <span aria-hidden="true">03</span>
            <h3>You discover</h3>
            <p>Try, compare and ask anything—there is never any pressure.</p>
          </li>
        </ol>
      </section>
    </main>
  );
}
