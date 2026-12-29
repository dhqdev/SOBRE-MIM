import Hero from '@/components/home/Hero';
import Projects from '@/components/home/Projects';
import Trajectory from '@/components/home/Trajectory';
import { usePage } from '@/hooks/usePage';
import { useSite } from '@/hooks/useSite';
import { PAGES } from '@/lib/seo';

const Index = () => {
  const { openExperiences } = useSite();
  usePage(PAGES.home);

  return (
    <>
      <Hero />
      <Projects />
      <Trajectory onOpenExperiences={openExperiences} />
    </>
  );
};

export default Index;
