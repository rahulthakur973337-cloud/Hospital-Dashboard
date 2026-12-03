import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, Stethoscope, X } from "lucide-react";
import { api } from "../lib/api";
import { DEPARTMENTS } from "../lib/data";
import { AnimatePresence, EASE_OUT, NavPill, SPRING, motion, onSpotlightMove, useReducedMotion } from "../lib/motion";

const initials = (d) => `${d.firstName?.[0] || ""}${d.lastName?.[0] || ""}`;

const Doctors = () => {
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const department = params.get("department") || "";
  const [query, setQuery] = useState("");
  const [doctors, setDoctors] = useState(null);

  useEffect(() => {
    api.get("/doctors").then(({ data }) => setDoctors(data.doctors)).catch(() => setDoctors([]));
  }, []);

  const counts = useMemo(() => {
    const c = {};
    doctors?.forEach((d) => (c[d.department] = (c[d.department] || 0) + 1));
    return c;
  }, [doctors]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (doctors || []).filter(
      (d) =>
        (!department || d.department === department) &&
        (!q || `${d.firstName} ${d.lastName} ${d.department}`.toLowerCase().includes(q))
    );
  }, [doctors, department, query]);

  const pick = (name) => setParams(name && name !== department ? { department: name } : {});

  return (
    <section className="section page-top">
      <div className="container">
        <h1 className="h1 animate-in">Find a doctor</h1>
        <p className="lede animate-in">Browse our consultants and book straight into their calendar.</p>

        <div className="directory-tools animate-in">
          <label className="search-box">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search by name or department"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search doctors"
            />
            <AnimatePresence>
              {query && (
                <motion.button
                  className="icon-btn search-clear"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  initial={{ opacity: 0, transform: "scale(0.9)" }}
                  animate={{ opacity: 1, transform: "scale(1)" }}
                  exit={{ opacity: 0, transform: "scale(0.9)" }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                >
                  <X size={16} />
                </motion.button>
              )}
            </AnimatePresence>
          </label>
          {/* Selected chip gets a sliding dark pill instead of a hard colour swap */}
          <div className="chips" role="group" aria-label="Department">
            {[{ name: "" }, ...DEPARTMENTS].map((d) => {
              const selected = department === d.name;
              return (
                <button key={d.name || "all"} className="chip chip-pill pill-host" aria-pressed={selected} onClick={() => pick(d.name)}>
                  {selected && <NavPill id="dept-chip" className="chip-thumb" />}
                  <span>{d.name || "All"}</span>
                  {d.name && counts[d.name] ? <span className="chip-count">{counts[d.name]}</span> : null}
                </button>
              );
            })}
          </div>
          <p className="muted small result-count" aria-live="polite">
            {doctors ? `${shown.length} doctor${shown.length === 1 ? "" : "s"}${department ? ` in ${department}` : ""}` : " "}
          </p>
        </div>

        {doctors === null ? (
          <div className="doctor-grid">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ height: 220 }} />)}
          </div>
        ) : (
          <motion.div className="doctor-grid" layout={!reduce}>
            {/* popLayout lets remaining cards slide into the gaps while filtered-out ones fade away */}
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((d) => (
                <motion.article
                  key={d.id}
                  layout={!reduce}
                  className="doctor-card hover-lift spotlight"
                  onPointerMove={onSpotlightMove}
                  initial={{ opacity: 0, transform: "scale(0.96)" }}
                  animate={{ opacity: 1, transform: "scale(1)" }}
                  exit={{ opacity: 0, transform: "scale(0.96)" }}
                  transition={{ ...SPRING, opacity: { duration: 0.2, ease: EASE_OUT } }}
                >
                  <div className="doctor-top">
                    {d.avatarUrl ? (
                      <img src={d.avatarUrl} alt="" className="avatar avatar-lg" />
                    ) : (
                      <span className="avatar avatar-lg" aria-hidden="true">{initials(d)}</span>
                    )}
                    <span className="dept-tag">{d.department}</span>
                  </div>
                  <h2>Dr. {d.firstName} {d.lastName}</h2>
                  <p className="muted doctor-bio">{d.bio || `Consultant in ${d.department.toLowerCase()}.`}</p>
                  {d.bookable ? (
                    <Link to={`/patient/book?doctor=${d.id}`} className="btn btn-soft btn-sm doctor-book">
                      Book with Dr. {d.lastName} <ArrowRight size={15} className="arrow" />
                    </Link>
                  ) : (
                    <span className="btn btn-ghost btn-sm doctor-book" aria-disabled="true">Online booking soon</span>
                  )}
                </motion.article>
              ))}
            </AnimatePresence>
            {shown.length === 0 && (
              <motion.div
                className="empty doctor-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                <span className="empty-icon"><Stethoscope size={22} /></span>
                <strong>No doctors match</strong>
                <p>Try another department or clear the search.</p>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default Doctors;
