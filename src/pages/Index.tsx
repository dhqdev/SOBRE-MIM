import Featured from '@/components/home/Featured';
import Hero from '@/components/home/Hero';
import MoreProjects from '@/components/home/MoreProjects';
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
      <Featured />
      <MoreProjects />
      <Trajectory onOpenExperiences={openExperiences} />
    </>
  );
};

export default Index;
