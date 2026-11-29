/**
 * The wordmark: "bl", three o's that grow like a breath drawn in (or a sun
 * clearing the horizon), "m". The last o is the only filled shape in the
 * brand — it is the sun the whole site is lit by. The drawing is hidden from
 * assistive technology; the name is announced as plain text.
 */
export function Logo({ class: cls = '', label = 'Blooom' }) {
  return (
    <span class={`logo ${cls}`}>
      <span class="logo__art" aria-hidden="true">
        <span class="logo__txt">bl</span>
        <span class="logo__o logo__o--1" />
        <span class="logo__o logo__o--2" />
        <span class="logo__o logo__o--3" />
        <span class="logo__txt">m</span>
      </span>
      <span class="sr-only">{label}</span>
    </span>
  );
}
