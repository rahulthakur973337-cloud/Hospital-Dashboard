import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CountUp, useReveal } from "../lib/ui";

const facts = [
  [1998, "Founded as a six-room clinic"],
  [320, "Inpatient beds"],
  [9, "Specialist departments"],
  [24, "Hours a day, emergency cover"],
];

const values = [
  ["See people quickly", "Most outpatient appointments are available within the week."],
  ["Explain things plainly", "Every visit ends with a clear plan you can take home."],
  ["Follow up", "Test results are discussed with you within five working days."],
];

const About = () => {
  const ref = useReveal();
  return (
    <div ref={ref}>
      <section className="section page-top">
        <div className="container">
          <h1 className="display animate-in">A neighbourhood hospital that grew up.</h1>
          <p className="lede animate-in">
            ZeeCare started as a six-room clinic on Harbor Street. Today it&apos;s a teaching hospital, but the idea is the
            same.
          </p>
          <div className="facts">
            {facts.map(([value, label]) => (
              <div key={label} className="fact reveal">
                <span className="fact-value"><CountUp value={value} duration={1200} /></span>
                <span className="muted">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="h2 reveal">What we hold ourselves to</h2>
          <div className="values">
            {values.map(([title, text], i) => (
              <div key={title} className="value reveal">
                <span className="value-num">0{i + 1}</span>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
          <div className="cta-band reveal">
            <div>
              <h2 className="h2">Ready when you are.</h2>
              <p className="muted">Book online in a couple of minutes.</p>
            </div>
            <Link to="/patient/book" className="btn btn-primary btn-lg">
              Book an appointment <ArrowRight size={18} className="arrow" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
