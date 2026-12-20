import Reveal from '../common/Reveal';
import { BRAND_PURPOSE, BRAND_VISION, BRAND_MISSION } from '../../content/founder';

// Copy lives in content/founder.js (mirrored in the server prerender).
export default function VisionMission() {
  return (
    <section className="section section--muted">
      <div className="card-grid card-grid--two">
        <Reveal as="div" className="card" index={0}>
          <h2 className="vision-mission__heading">Our Purpose</h2>
          <p>{BRAND_PURPOSE}</p>
        </Reveal>
        <Reveal as="div" className="card" index={1}>
          <h2 className="vision-mission__heading">Our Vision</h2>
          <p>{BRAND_VISION}</p>
        </Reveal>
        <Reveal as="div" className="card" index={2}>
          <h2 className="vision-mission__heading">Our Mission</h2>
          <p>{BRAND_MISSION}</p>
        </Reveal>
      </div>
    </section>
  );
}
