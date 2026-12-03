import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getCounselors, getConcerns, urlFor } from "../lib/sanity";
import {replaceCounselorWithProvider} from "../lib/providerDisplayText";

const FILTER_SPECIALTIES = [
  'Grief & Loss',
  'Relationship & Family',
  'Major Life Changes',
  'Anxiety',
  'Depression',
  'EMDR & Brainspotting',
  'Medication',
];

const roleLine = (c) => {
  const role = c.isFounder && (c.role || '').toLowerCase() === 'founder' ? null : c.role;
  return [c.isFounder ? 'Founder' : null, role, c.title, c.pronouns].filter(Boolean).join(' · ');
};

export default function CounselorGrid({homePage}) {
  const [counselors, setCounselors] = useState([]);
  const [concerns, setConcerns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilters, setActiveFilters] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [colCount, setColCount] = useState(() => window.innerWidth >= 768 ? 3 : 2);
  const [searchParams] = useSearchParams();
  const detailRef = useRef(null);
  const intro = homePage?.counselorsIntro || {};
  const supporting = homePage?.counselorsSupporting || 'Every path is different. Filter by what matters to you and find the right fit for your journey.';
  const eyebrow = replaceCounselorWithProvider(intro.eyebrow || 'Our providers');
  const heading = replaceCounselorWithProvider(intro.heading || 'Find your');
  const accent = replaceCounselorWithProvider(intro.accent || 'provider');

  useEffect(() => {
    let active = true;
    getCounselors()
      .then((data) => { if (active) setCounselors(data); })
      .catch((err) => console.error('Failed to load counselors', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getConcerns()
      .then((data) => { if (active && data?.configured) setConcerns(data.items || []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const filterSpecialties = useMemo(() => {
    const configured = concerns.length
      ? concerns.filter((c) => c.showAsFilter).map((c) => c.name)
      : FILTER_SPECIALTIES;
    return [...new Set([...configured, 'Medication'])];
  }, [concerns]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (e) => setColCount(e.matches ? 3 : 2);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Deep-link support: ?filter=Anxiety (from "What therapy might I need")
  // pre-selects that filter pill when arriving at the counselors section.
  useEffect(() => {
    const filter = searchParams.get('filter');
    if (filter && filterSpecialties.includes(filter)) {
      setActiveFilters([filter]);
    }
  }, [searchParams, filterSpecialties]);

  function toggleFilter(specialty) {
    if (specialty === "All") {
      setActiveFilters([]);
    } else {
      setActiveFilters((prev) =>
        prev.includes(specialty)
          ? prev.filter((s) => s !== specialty)
          : [...prev, specialty]
      );
    }
    setExpandedId(null);
  }

  const filtered =
    activeFilters.length === 0
      ? counselors
      : counselors.filter((c) => {
          const names = c.concernNames?.length ? c.concernNames : (c.specialties || []);
          return names.some((s) => activeFilters.includes(s));
        });

  function handleExpand(id) {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  }

  useEffect(() => {
    if (expandedId && detailRef.current) {
      const isMobile = window.innerWidth < 768;
      if (isMobile) {
        detailRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [expandedId]);

  const expanded = counselors.find((c) => c.id === expandedId);

  return (
    <section id="counselors" className="py-16 lg:py-24 px-6 lg:px-20 bg-white scroll-mt-24">
      <style>{`
        .cg-card {
          cursor: pointer;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .cg-provider-card {
          flex: 0 1 calc((100% - 1rem) / 2);
          min-width: 0;
        }
        @media (min-width: 768px) {
          .cg-provider-card {
            flex-basis: calc((100% - 2rem) / 3);
          }
        }
        .cg-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(56, 56, 56, 0.08);
        }
        .cg-card:hover .cg-photo img {
          transform: scale(1.05);
        }
        .cg-pill {
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .cg-enter {
          animation: cgFadeUp 0.35s ease forwards;
        }
        @keyframes cgFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .cg-detail-panel {
          flex: 0 0 100%;
          animation: cgSlideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes cgSlideDown {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="max-w-[1100px] mx-auto">
        {/* Section header */}
        <div className="mb-14 max-w-2xl">
          <p className="text-[#82a396] text-[9px] tracking-[0.4em] uppercase font-medium mb-6 flex items-center gap-2 font-[var(--font-mono)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#82a396] inline-block" /> {eyebrow}
          </p>
          <h2 className="font-[var(--font-display)] text-[clamp(2.5rem,5vw,4rem)] font-light text-[#383838] leading-[1.05] mb-6">
            {heading} <em className="text-[#82a396] italic">{accent}</em>
          </h2>
          <p className="font-[var(--font-body)] text-[#a38d7a] font-light text-lg leading-relaxed">
            {supporting}
          </p>
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-2 mb-10 justify-center">
          <button
            className="cg-pill"
            onClick={() => toggleFilter("All")}
            aria-pressed={activeFilters.length === 0}
          >
            <span className={`inline-block text-[10px] tracking-[0.15em] uppercase font-medium font-[var(--font-mono)] px-4 py-2 rounded-full transition-all ${
              activeFilters.length === 0
                ? 'bg-[#82a396] text-white'
                : 'bg-transparent text-[#a38d7a] border border-[#383838]/10 hover:border-[#82a396] hover:text-[#82a396]'
            }`}>
              All
            </span>
          </button>
          {filterSpecialties.map((s) => {
            const isActive = activeFilters.includes(s);
            return (
              <button
                key={s}
                className="cg-pill"
                onClick={() => toggleFilter(s)}
                aria-pressed={isActive}
              >
                <span className={`inline-block text-[10px] tracking-[0.15em] uppercase font-medium font-[var(--font-mono)] px-4 py-2 rounded-full transition-all ${
                  isActive
                    ? 'bg-[#82a396] text-white'
                    : 'bg-transparent text-[#a38d7a] border border-[#383838]/10 hover:border-[#82a396] hover:text-[#82a396]'
                }`}>
                  {s}
                </span>
              </button>
            );
          })}
        </div>

        {/* Card grid — detail panel injects inline after the clicked card's row */}
        <div className="flex max-w-[960px] mx-auto w-full flex-col gap-4">
          {loading
            ? <div className="flex w-full flex-wrap justify-center gap-4">{Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="cg-provider-card rounded-xl overflow-hidden bg-[#f5f2ed]/60 border border-[#383838]/5 aspect-[3/4] animate-pulse"
                />
              ))}</div>
            : (() => {
            const cols = colCount;
            const rows = [];
            for (let i = 0; i < filtered.length; i += cols) {
              const rowItems = filtered.slice(i, i + cols);
              const rowIndex = i / cols;
              const rowHasExpanded = rowItems.some((c) => c.id === expandedId);

              rows.push(
                <div key={`row-${rowIndex}`} className="flex w-full flex-wrap justify-center gap-4">
                  {rowItems.map((c, j) => {
                    const photoUrl = urlFor(c.photo)?.width(600).height(600).fit('crop').auto('format').url();
                    return (
                    <button
                      type="button"
                      key={c.id}
                      className="cg-card cg-provider-card cg-enter rounded-xl overflow-hidden bg-[#f5f2ed]/60 border border-[#383838]/5 text-left"
                      onClick={() => handleExpand(c.id)}
                      aria-label={`${expandedId === c.id ? 'Close' : 'View'} ${c.name}'s provider details`}
                      aria-expanded={expandedId === c.id}
                      style={{
                        animationDelay: `${(i + j) * 0.06}s`,
                        animationFillMode: "backwards",
                        outline: expandedId === c.id ? '2px solid #82a396' : 'none',
                        outlineOffset: '2px',
                      }}
                    >
                      <div className="cg-photo relative overflow-hidden aspect-square bg-[#e8e4dc]">
                        {photoUrl && <img
                          src={photoUrl}
                          alt={c.photo?.decorative ? '' : c.photo?.alt || `${c.name}${c.title ? `, ${c.title}` : ''}`}
                          className="w-full h-full object-cover transition-transform duration-700"
                          loading="lazy"
                        />}
                        {photoUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />}
                        <div className="absolute top-2 right-2">
                          <span className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-sm text-[9px] tracking-[0.1em] uppercase font-medium px-2 py-0.5 rounded-full">
                            <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'open' ? 'bg-[#82a396]' : c.status === 'full' ? 'bg-[#dd9e6f]' : c.status === 'unavailable' ? 'bg-[#383838]/40' : 'bg-[#a38d7a]'}`} />
                            <span className={c.status === 'open' ? 'text-[#82a396]' : c.status === 'full' ? 'text-[#dd9e6f]' : c.status === 'unavailable' ? 'text-[#383838]/60' : 'text-[#a38d7a]'}>
                              {c.status === 'open' ? 'Open' : c.status === 'full' ? 'Full' : c.status === 'unavailable' ? 'Unavailable' : 'Waitlist'}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="p-3">
                        <p className="font-[var(--font-heading)] text-[#383838] text-sm mb-0.5">{c.name}</p>
                        <p className="text-[#a38d7a] text-xs font-[var(--font-body)] font-light leading-tight">
                          {roleLine(c)}
                        </p>
                      </div>
                    </button>
                    )})}

                  {/* Detail panel — appears right after the row containing the selected card */}
                  {rowHasExpanded && expanded && (
                    <div
                      ref={detailRef}
                      className="cg-detail-panel w-full"
                    >
                      <div
                        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#383838]/5 overflow-hidden shadow-lg shadow-[#383838]/5"
                      >
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p className="font-[var(--font-display)] text-[#383838] text-xl mb-1">{expanded.name}</p>
                              <p className="text-[#a38d7a] text-sm font-[var(--font-body)] font-light">
                                {roleLine(expanded)}
                              </p>
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleExpand(expanded.id); }}
                              className="w-7 h-7 flex items-center justify-center rounded-full text-[#a38d7a] hover:text-[#383838] cursor-pointer bg-[#f5f2ed] border-none transition-colors text-lg leading-none flex-shrink-0"
                              aria-label="Close"
                            >
                              &times;
                            </button>
                          </div>

                          {expanded.quote && <p className="font-[var(--font-display)] italic text-[#82a396] text-sm mb-4 leading-relaxed">&ldquo;{expanded.quote}&rdquo;</p>}

                          {(expanded.shortIntro || expanded.concernNames?.length > 0 || expanded.specialties?.length > 0 || expanded.populations?.length > 0 || expanded.therapyApproaches?.length > 0) && <div className="flex flex-wrap gap-1.5 mb-4">
                            {(expanded.concernNames?.length ? expanded.concernNames : (expanded.specialties || [])).map((s) => (
                              <span
                                key={s}
                                className="text-[9px] font-[var(--font-mono)] uppercase tracking-wider text-[#383838]/60 bg-[#f5f2ed] px-2 py-0.5 rounded-full"
                              >
                                {s}
                              </span>
                            ))}
                            {(expanded.populations || []).map((item) => <span key={`population-${item}`} className="text-[9px] font-[var(--font-mono)] uppercase tracking-wider text-[#383838]/60 bg-[#f5f2ed] px-2 py-0.5 rounded-full">{item}</span>)}
                            {(expanded.therapyApproaches || []).map((item) => <span key={`approach-${item}`} className="text-[9px] font-[var(--font-mono)] uppercase tracking-wider text-[#383838]/60 bg-[#f5f2ed] px-2 py-0.5 rounded-full">{item}</span>)}
                          </div>}

                          {(expanded.shortIntro || expanded.bio) && <p className="font-[var(--font-body)] text-[#a38d7a] text-[15px] font-light leading-relaxed mb-5">{expanded.shortIntro || expanded.bio}</p>}
                          {expanded.shortIntro && expanded.bio && <p className="font-[var(--font-body)] text-[#a38d7a] text-sm font-light leading-relaxed mb-5">{expanded.bio}</p>}
                          {(expanded.inPersonAvailable || expanded.telehealthAvailable) && <p className="text-xs text-[#a38d7a] mb-4">{[expanded.inPersonAvailable && 'In person', expanded.telehealthAvailable && 'Telehealth'].filter(Boolean).join(' · ')}</p>}
                          {expanded.services?.length > 0 && <ul className="flex flex-wrap gap-2 mb-5">{expanded.services.map((service) => <li key={service.id} className="text-xs text-[#6b8f80]">{service.title}</li>)}</ul>}
                          {expanded.slug && <Link to={`/counselors/${expanded.slug}`} className="mb-4 inline-flex text-sm text-[#82a396] underline underline-offset-2" onClick={(e) => e.stopPropagation()}>View full profile</Link>}

                          {expanded.status === "unavailable" ? (
                            <p className="font-[var(--font-mono)] text-[10px] tracking-[0.15em] uppercase text-[#a38d7a]">
                              Not currently accepting new clients
                            </p>
                          ) : expanded.consultationUrl ? (
                            <a href={expanded.consultationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#82a396] text-white text-[10px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-full hover:bg-[#6b8f80] transition-all" onClick={(e) => e.stopPropagation()}>
                              {expanded.status === 'open' ? 'Request a consultation' : 'Join waitlist'}
                            </a>
                          ) : expanded.publicEmail || expanded.status !== 'unavailable' ? (
                            <a
                              href={`mailto:${expanded.publicEmail || 'info@akconfluence.com'}?subject=${encodeURIComponent(`Inquiry for ${expanded.name}`)}`}
                              className="inline-flex items-center gap-2 bg-[#82a396] text-white text-[10px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-full hover:bg-[#6b8f80] active:scale-[0.98] transition-all"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {expanded.status === "open" ? "Send a message" : "Join waitlist"}
                            </a>
                          ) : null}
                          {expanded.publicPhone && <a className="mt-3 block text-sm text-[#82a396]" href={`tel:${expanded.publicPhone.replace(/[^+\d]/g, '')}`}>{expanded.publicPhone}</a>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            return rows;
          })()}
        </div>

        {/* Bottom note */}
        <div className="mt-16 text-center">
          <p className="text-[#a38d7a]/60 text-sm font-light font-[var(--font-body)] max-w-lg mx-auto leading-relaxed">
            Not sure who's the right fit? That's completely okay, <Link to="/contact" className="text-[#82a396] underline underline-offset-2 hover:text-[#6b8f80] transition-colors">reach out to us</Link> and we'll help you find the best match.
          </p>
        </div>
      </div>
    </section>
  );
}
