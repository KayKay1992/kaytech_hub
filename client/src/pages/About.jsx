import SEO from '../components/common/SEO';
import { ABOUT_TITLE, ABOUT_DESCRIPTION, organizationLd } from '../content/founder';
import AcademyStory from '../components/about/AcademyStory';
import VisionMission from '../components/about/VisionMission';
import FounderProfile from '../components/about/FounderProfile';
import WhyChooseKayTech from '../components/about/WhyChooseKayTech';

export default function About() {
  return (
    <>
      {/* Organization page: ranks for "KayTech Hub". The founder's own page
          (/kenneth-nwankpa) carries the Person schema and ranks for his name. */}
      <SEO titleOverride={ABOUT_TITLE} description={ABOUT_DESCRIPTION} jsonLd={organizationLd()} />
      <AcademyStory />
      <VisionMission />
      <FounderProfile />
      <WhyChooseKayTech />
    </>
  );
}
