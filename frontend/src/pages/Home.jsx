import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, ChevronLeft, ChevronRight, Clock, Mail, MapPin, Phone, Plus, ShieldCheck, Stethoscope, Users } from "lucide-react";
import ContactForm from "../components/ContactForm";
import { api } from "../lib/api";
import { CONTACT, DEPARTMENTS } from "../lib/data";
import { CountUp, useReveal } from "../lib/ui";
import BookingPreview from "../components/BookingPreview";
import { EASE_OUT, Collapse, TiltCard, motion, useReducedMotion, onSpotlightMove as spot } from "../lib/motion";


const REASONS = [
  { icon: CalendarCheck, title: "Real-time booking", text: "See every doctor's open slots and pick the one that suits you. No phone queues." },
  { icon: Clock, title: "Confirmed in a day", text: "Our scheduling team reviews requests every working day and emails you the moment it's confirmed." },
  { icon: Stethoscope, title: "One named consultant", text: "You see the same specialist from first visit to follow-up, not a rotating team." },
  { icon: ShieldCheck, title: "Your record, protected", text: "Visit notes stay inside the clinical team. We never share your details with third parties." },
  { icon: Users, title: "Teaching hospital", text: "Our doctors train the next generation, so care is up to date with current evidence." },
];

const FAQ = [
  ["Do I need a referral?", "Not for an outpatient appointment. If your insurer requires one, bring it to your first visit."],
  ["How do I change or cancel?", "Open My appointments in your portal. You can reschedule or cancel online up to 24 hours before."],
  ["What should I bring?", "Photo ID, any recent test results, and a list of the medicines you take."],
  ["Is there parking?", "Yes, the visitor car park on Harbor Street is free for the first two hours."],
];

const HEADLINE = ["Specialist", "care,", "booked", "in", "minutes."];

const Hero = ({ doctorCount }) => {
  const reduce = useReducedMotion();
  const orb = useRef(null);

  // Gentle parallax: the orb leans toward the pointer (decorative, marketing only).
  useEffect(() => {
    const el = orb.current;
    if (!el || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 24;
      const y = (e.clientY / window.innerHeight - 0.5) * 24;
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce]);

  return (
    <section className="hero">
      <div className="hero-orb-wrap" aria-hidden="true">
        <div className="hero-orb" ref={orb}>
          <span className="orb-ring r1" />
          <span className="orb-ring r2" />
          <span className="orb-ring r3" />
        </div>
      </div>

      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="status-pill animate-in">
            <span className="dot-live" /> Emergency department open 24/7
          </span>
          {/* Word-by-word reveal: first-visit marketing moment, so it gets the delight budget */}
          <h1 className="display hero-title" aria-label={HEADLINE.join(" ")}>
            {HEADLINE.map((w, i) => (
              <Fragment key={w}>
                <motion.span
                  className="word"
                  aria-hidden="true"
                  initial={{ opacity: 0, transform: reduce ? "none" : "translateY(40%)", filter: "blur(6px)" }}
                  animate={{ opacity: 1, transform: "translateY(0%)", filter: "blur(0px)" }}
                  transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.08 + i * 0.07 }}
                >
                  {w}
                </motion.span>
                {i === 1 ? <br /> : " "}
              </Fragment>
            ))}
          </h1>
          <p className="hero-sub animate-in" style={{ animationDelay: "420ms" }}>
            Nine departments, real-time appointment slots, and a team that confirms within a day.
          </p>
          <div className="hero-actions animate-in" style={{ animationDelay: "480ms" }}>
            <Link to="/patient/book" className="btn btn-primary btn-lg">
              Book an appointment <ArrowRight size={18} className="arrow" />
            </Link>
            <Link to="/doctors" className="btn btn-ghost btn-lg">Find a doctor</Link>
          </div>
          <div className="hero-proof animate-in" style={{ animationDelay: "560ms" }}>
            <div className="hero-stat">
              <strong><CountUp value={doctorCount} /></strong>
              <span className="sub">specialists</span>
            </div>
            <div className="hero-stat">
              <strong>9</strong>
              <span className="sub">departments</span>
            </div>
            <div className="hero-stat">
              <strong>&lt;24h</strong>
              <span className="sub">to confirm</span>
            </div>
          </div>
        </div>

        <motion.div
          className="hero-visual"
          initial={{ opacity: 0, transform: reduce ? "none" : "translateY(24px) scale(0.97)" }}
          animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
          transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.25 }}
        >
          <TiltCard className="hero-tilt">
            <BookingPreview />
          </TiltCard>
          <div className="float hero-chip chip-a">
            <span className="hero-card-icon"><Phone size={16} /></span>
            <div>
              <strong>{CONTACT.phone}</strong>
              <span className="sub">Mon–Fri, 8:00–19:00</span>
            </div>
          </div>
          <div className="float hero-chip chip-b">
            <span className="hero-card-icon green"><CalendarCheck size={16} /></span>
            <div>
              <strong>Reminder sent</strong>
              <span className="sub">the day before your visit</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const Reasons = () => {
  const track = useRef(null);
  const bar = useRef(null);
  const scroll = (dir) => track.current?.scrollBy({ left: dir * 340, behavior: "smooth" });

  // Scroll progress: transform-only so it never triggers layout.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      const p = max > 0 ? el.scrollLeft / max : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${0.15 + p * 0.85})`;
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section className="section">
      <div className="container">
        <div className="section-head reveal">
          <div>
            <h2 className="h2">Why ZeeCare?</h2>
            <p className="muted">Built around what patients told us matters.</p>
          </div>
          <div className="carousel-nav">
            <button className="icon-btn bordered" onClick={() => scroll(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
            <button className="icon-btn bordered" onClick={() => scroll(1)} aria-label="Next"><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>
      <div className="carousel" ref={track}>
        {REASONS.map(({ icon: Icon, title, text }, i) => (
          <article key={title} className="reason reveal spotlight" onPointerMove={spot} style={{ transitionDelay: `${i * 60}ms` }}>
            <span className="reason-num">0{i + 1}</span>
            <span className="reason-icon"><Icon size={22} /></span>
            <h3 className="h3">{title}</h3>
            <p className="muted">{text}</p>
          </article>
        ))}
      </div>
      <div className="container">
        <div className="carousel-track" aria-hidden="true">
          <span ref={bar} />
        </div>
      </div>
    </section>
  );
};

const Faq = () => {
  const [open, setOpen] = useState(0);
  return (
    <section className="section">
      <div className="container faq-grid">
        <div className="reveal">
          <h2 className="h2">Questions</h2>
          <p className="muted">Can&apos;t find an answer? <Link to="/#contact" className="text-link">Send us a message</Link>.</p>
        </div>
        <div className="faq reveal">
          {FAQ.map(([q, a], i) => (
            <div key={q} className={`faq-item ${open === i ? "is-open" : ""}`}>
              <button className="faq-q" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                {q}
                <Plus size={18} className="faq-icon" />
              </button>
              <Collapse open={open === i}>
                <p className="faq-a">{a}</p>
              </Collapse>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Home = () => {
  const [doctorCount, setDoctorCount] = useState(null);
  const ref = useReveal();

  useEffect(() => {
    api.get("/doctors").then(({ data }) => setDoctorCount(data.doctors.length)).catch(() => setDoctorCount(0));
  }, []);

  return (
    <div ref={ref}>
      <Hero doctorCount={doctorCount} />

      <section id="services" className="section">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <h2 className="h2">Departments</h2>
              <p className="muted">Pick a department to see its doctors and open times.</p>
            </div>
          </div>
          <div className="service-grid">
            {DEPARTMENTS.map(({ name, icon: Icon, blurb }) => (
              <Link key={name} to={`/doctors?department=${encodeURIComponent(name)}`} className="service reveal spotlight" onPointerMove={spot}>
                <span className="service-icon"><Icon size={22} strokeWidth={1.75} /></span>
                <h3>{name}</h3>
                <p>{blurb}</p>
                <span className="service-go" aria-hidden="true"><ArrowRight size={18} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Reasons />

      <section className="section">
        <div className="container">
          <div className="steps-card reveal">
            <h2 className="h2">Three steps to your visit</h2>
            <ol className="steps">
              <li><span>01</span><h3>Pick a slot</h3><p>Choose a department, doctor and a time that works.</p></li>
              <li><span>02</span><h3>Get confirmed</h3><p>We email you as soon as the team confirms it.</p></li>
              <li><span>03</span><h3>Come in</h3><p>We remind you the day before. Arrive 15 minutes early.</p></li>
            </ol>
            <Link to="/patient/book" className="btn btn-primary">Start booking <ArrowRight size={16} className="arrow" /></Link>
          </div>
        </div>
      </section>

      <Faq />

      <section id="contact" className="section">
        <div className="container contact-grid">
          <div className="reveal">
            <h2 className="h2">Get in touch</h2>
            <p className="muted">Billing, visiting or a referral question? The right team will reply within a working day.</p>
            <ul className="contact-list">
              <li><span className="contact-icon"><Phone size={18} /></span><a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a></li>
              <li><span className="contact-icon"><Mail size={18} /></span><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
              <li><span className="contact-icon"><MapPin size={18} /></span><span>{CONTACT.address.join(", ")}</span></li>
            </ul>
          </div>
          <div className="float contact-card reveal">
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
