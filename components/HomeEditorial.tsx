"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Gem,
  MessageCircleMore,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const reveal = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0 },
};

const collections = [
  {
    name: "The Wedding Edit",
    note: "Ceremonial gold, composed for a lifetime.",
    image: "/sunaar-hero.webp",
    href: "/collections/the-wedding-edit",
    tone: "wine",
  },
  {
    name: "Everyday Icons",
    note: "Light, luminous forms for every day.",
    image: "/sunaar-ring.webp",
    href: "/collections/everyday-icons",
    tone: "ivory",
  },
  {
    name: "Sculpted Gold",
    note: "Fluid 22-karat forms, shaped by hand.",
    image: "/sunaar-bangles.webp",
    href: "/collections/sculpted-gold",
    tone: "graphite",
  },
];

const services = [
  {
    icon: CalendarDays,
    eyebrow: "Private viewing",
    title: "Your time. Your showroom.",
    copy: "Reserve a quiet, guided appointment with a jewellery advisor.",
    href: "/appointments",
    cta: "Choose a time",
  },
  {
    icon: Sparkles,
    eyebrow: "Bespoke atelier",
    title: "Begin with a feeling.",
    copy: "Bring a reference, a memory, or an old piece. We will shape the rest.",
    href: "/appointments?service=bespoke",
    cta: "Start a commission",
  },
  {
    icon: Video,
    eyebrow: "Video consultation",
    title: "See every detail, live.",
    copy: "Compare pieces, scale and finish with an expert from wherever you are.",
    href: "/appointments?service=video",
    cta: "Book a video call",
  },
];

export function HomeEditorial() {
  const reduceMotion = useReducedMotion();
  const whatsappPhone = process.env.NEXT_PUBLIC_WHATSAPP_PHONE?.replace(/\D/g, "");
  const conciergeHref = whatsappPhone ? `https://wa.me/${whatsappPhone}` : "/appointments";
  const motionProps = reduceMotion
    ? {}
    : {
        initial: "hidden" as const,
        whileInView: "visible" as const,
        viewport: { once: true, amount: 0.22 },
        variants: reveal,
        transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <main>
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="hero-media" aria-hidden="true">
          <Image
            src="/sunaar-hero.webp"
            alt=""
            fill
            priority
            unoptimized
            sizes="100vw"
            className="hero-image"
          />
          <div className="hero-vignette" />
          <div className="hero-grain" />
        </div>

        <motion.div
          className="hero-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="eyebrow eyebrow-on-dark">
            <span className="eyebrow-line" /> The house of Sunaar
          </p>
          <h1 id="hero-title">
            Gold, shaped
            <br />
            like <em>memory.</em>
          </h1>
          <p className="hero-lede">
            Modern Indian jewellery, crafted with the patience of an heirloom and the
            lightness of now.
          </p>
          <div className="hero-actions">
            <Link className="button button-light" href="/collections">
              Explore the house <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link className="button button-ghost-light" href="/appointments">
              Book a private viewing
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="hero-assurance"
          initial={reduceMotion ? false : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, delay: 0.35 }}
        >
          <span>22K</span>
          <div>
            <strong>916 purity</strong>
            <small>BIS hallmark ready</small>
          </div>
        </motion.div>

        <a className="hero-scroll" href="#collections" aria-label="Scroll to collections">
          <ArrowDown size={16} aria-hidden="true" />
          <span>Discover</span>
        </a>
      </section>

      <section className="trust-ribbon" aria-label="Purchase assurances">
        <div><ShieldCheck size={18} aria-hidden="true" /> BIS &amp; HUID transparency</div>
        <div><Gem size={18} aria-hidden="true" /> Certified diamonds &amp; gemstones</div>
        <div><Sparkles size={18} aria-hidden="true" /> Lifetime care by Sunaar</div>
      </section>

      <section id="collections" className="section section-collections">
        <motion.div className="section-heading split-heading" {...motionProps}>
          <div>
            <p className="eyebrow">Curated worlds</p>
            <h2>Find the piece that feels inevitable.</h2>
          </div>
          <p>
            Each collection begins with an Indian craft language and ends in a form made
            for the life you live now.
          </p>
        </motion.div>

        <div className="collection-bento">
          {collections.map((collection, index) => (
            <motion.article
              className={`collection-tile collection-tile-${collection.tone}`}
              key={collection.name}
              initial={reduceMotion ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.18 }}
              transition={{
                duration: reduceMotion ? 0 : 0.7,
                delay: reduceMotion ? 0 : index * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <Link href={collection.href} aria-label={`Explore ${collection.name}`}>
                <Image
                  src={collection.image}
                  alt={`${collection.name} jewellery editorial`}
                  fill
                  unoptimized
                  sizes="(max-width: 800px) 100vw, 40vw"
                  className="collection-tile-image"
                />
                <span className="collection-tile-shade" />
                <span className="collection-index">0{index + 1}</span>
                <span className="collection-tile-copy">
                  <strong>{collection.name}</strong>
                  <span>{collection.note}</span>
                  <span className="round-link" aria-hidden="true">
                    <ArrowUpRight size={19} />
                  </span>
                </span>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="craft-section" id="craft">
        <div className="craft-orbit" aria-hidden="true">
          <span className="craft-orbit-ring" />
          <span className="craft-orbit-gem" />
          <span className="craft-orbit-label">Hand · Heart · Heritage</span>
        </div>
        <motion.div className="craft-copy" {...motionProps}>
          <p className="eyebrow eyebrow-on-dark">Made slowly</p>
          <h2>Every curve carries a hand.</h2>
          <p>
            A Sunaar piece moves through sketch, wax, fire, stone-setting and polish. The
            finish is precise; the human trace remains.
          </p>
          <Link className="text-link text-link-light" href="/collections">
            Enter the atelier <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </motion.div>
        <div className="craft-stats" aria-label="Craftsmanship facts">
          <div><strong>6</strong><span>measured stages of making</span></div>
          <div><strong>1</strong><span>final human quality check</span></div>
          <div><strong>∞</strong><span>care after your purchase</span></div>
        </div>
      </section>

      <section className="section rate-section">
        <motion.div className="rate-intro" {...motionProps}>
          <p className="eyebrow">Price, without mystery</p>
          <h2>Know what your jewellery is made of—and what you are paying for.</h2>
          <p>
            The live Arihant connection will revalidate metal rate, exact weight and stock
            before payment. This preview is running on clearly marked sample catalogue data.
          </p>
        </motion.div>
        <motion.div
          className="rate-card"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="rate-card-top">
            <span className="status-dot" />
            <span>Arihant sync preview</span>
            <span className="demo-pill">Demo data</span>
          </div>
          <div className="price-equation" aria-label="Jewellery price formula">
            <div><small>01</small><strong>Metal value</strong><span>purity × exact net weight</span></div>
            <span className="equation-plus">+</span>
            <div><small>02</small><strong>Making</strong><span>craft and setting charges</span></div>
            <span className="equation-plus">+</span>
            <div><small>03</small><strong>Stones &amp; tax</strong><span>certified value + applicable GST</span></div>
          </div>
          <div className="rate-card-foot">
            <ShieldCheck size={19} aria-hidden="true" />
            <span>Final price and stock are always verified server-side before checkout.</span>
          </div>
        </motion.div>
      </section>

      <section className="section services-section">
        <motion.div className="section-heading" {...motionProps}>
          <p className="eyebrow">More personal, by design</p>
          <h2>Meet Sunaar your way.</h2>
        </motion.div>
        <div className="service-grid">
          {services.map((service, index) => {
            const Icon = service.icon;
            return (
              <motion.article
                className="service-card"
                key={service.title}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: reduceMotion ? 0 : 0.62, delay: index * 0.08 }}
              >
                <span className="service-icon"><Icon size={22} aria-hidden="true" /></span>
                <p>{service.eyebrow}</p>
                <h3>{service.title}</h3>
                <span>{service.copy}</span>
                <Link href={service.href} className="text-link">
                  {service.cta} <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </motion.article>
            );
          })}
        </div>
      </section>

      <section className="concierge-banner">
        <div>
          <MessageCircleMore size={24} aria-hidden="true" />
          <p><span>Sunaar concierge</span> Ask about sizing, delivery, certificates or a private viewing.</p>
        </div>
        <Link
          className="button button-dark"
          href={conciergeHref}
          rel={whatsappPhone ? "noreferrer" : undefined}
          target={whatsappPhone ? "_blank" : undefined}
        >
          Begin on WhatsApp <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
