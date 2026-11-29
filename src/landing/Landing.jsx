import { Hero } from './Hero.jsx';
import { Manifesto } from './Manifesto.jsx';
import { TroiChapter } from './chapters/TroiChapter.jsx';
import { GiaThatChapter } from './chapters/GiaThatChapter.jsx';
import { ThoChapter } from './chapters/ThoChapter.jsx';
import { ConBaoNhieuChapter } from './chapters/ConBaoNhieuChapter.jsx';
import { GoRoiChapter } from './chapters/GoRoiChapter.jsx';
import { DemNayChapter } from './chapters/DemNayChapter.jsx';
import { Privacy } from './Privacy.jsx';
import { Finale } from './Finale.jsx';

/** One day, top to bottom: 05:30 before dawn to 00:00 over a moonlit sea. */
export function Landing({ inert }) {
  return (
    <main id="main" class="journey" inert={inert} aria-hidden={inert ? 'true' : undefined}>
      <Hero />
      <Manifesto />
      <TroiChapter />
      <GiaThatChapter />
      <ThoChapter />
      <ConBaoNhieuChapter />
      <GoRoiChapter />
      <DemNayChapter />
      <Privacy />
      <Finale />
    </main>
  );
}
