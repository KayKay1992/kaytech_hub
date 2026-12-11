import { Link } from 'react-router-dom';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';
import {
  FOUNDER_NAME,
  FOUNDER_TITLE,
  FOUNDER_DESCRIPTION,
  FOUNDER_PHOTO,
  FOUNDER_PHOTO_ALT,
  FOUNDER_INTRO,
  FOUNDER_SECTIONS,
  personLd,
} from '../content/founder';

// /kenneth-nwankpa — the person page (ranks for the founder's name).
// /about stays the organization page. Copy lives in content/founder.js and
// uses only facts already stated on the About page.
export default function KennethNwankpa() {
  return (
    <>
      <SEO
        titleOverride={FOUNDER_TITLE}
        description={FOUNDER_DESCRIPTION}
        image={FOUNDER_PHOTO}
        type="profile"
        jsonLd={personLd()}
      />

      <section className="section">
        <Reveal as="div" className="founder-panel">
          <div className="founder-panel__photo-col">
            <div className="founder-panel__photo-frame">
              <div className="founder-panel__photo-decor" aria-hidden="true" />
              <img
                src={FOUNDER_PHOTO}
                alt={FOUNDER_PHOTO_ALT}
                className="founder-panel__photo"
                width="640"
                height="962"
              />
            </div>
          </div>

          <div className="founder-panel__bio">
            <span className="badge badge--on-dark">Founder &amp; CEO, KayTech Hub</span>
            <h1 className="founder-panel__name">{FOUNDER_NAME}</h1>
            <p className="founder-panel__text">{FOUNDER_INTRO}</p>
          </div>
        </Reveal>
      </section>

      <section className="section section--flush-top founder-page">
        <div className="prose">
          {FOUNDER_SECTIONS.map((section) => (
            <Reveal as="div" key={section.heading} className="founder-page__section">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((text) => <p key={text.slice(0, 40)}>{text}</p>)}
            </Reveal>
          ))}

          <Reveal as="div" className="founder-page__links">
            <Link to="/courses" className="btn btn--primary">Explore our courses</Link>
            <Link to="/about" className="btn btn--ghost">About KayTech Hub</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
