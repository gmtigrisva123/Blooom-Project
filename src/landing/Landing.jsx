import { Hero } from './Hero.jsx';
import { CHAPTERS } from './chapters.jsx';
import { Chapter } from './Chapter.jsx';
import { Closing } from './Closing.jsx';

/**
 * One day, top to bottom: sunrise over the water, six stops — each a working
 * preview of one instrument under the sky of its hour — and midnight.
 */
export function Landing({ inert }) {
  return (
    <main id="main" class="journey" inert={inert} aria-hidden={inert ? 'true' : undefined}>
      <Hero />
      {CHAPTERS.map((chapter, i) => (
        <Chapter key={chapter.id} index={i + 1} {...chapter} />
      ))}
      <Closing />
    </main>
  );
}
