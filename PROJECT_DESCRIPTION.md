# Ocean Depths — Into the Abyss
## Project Description (Competition Submission — v2 Final)

**Ocean Depths: Into the Abyss** is a cinematic, scroll-driven storytelling experience
that immerses the user in a vertical descent through all five layers of the ocean —
from sunlit shores to the crushing hadal trenches of the Mariana deep.

The concept transforms passive reading into active, emotional exploration. A live depth
meter and pressure gauge update in real time as you scroll, grounding every pixel in
physical reality. Narrative text types itself onto the screen at each layer, shifting
tone from curious to mysterious to tense to near-silent awe.

---

## Bug Fixes (v2)

- **Text overlapping fixed** — The narrative bar is now a fixed bottom strip with a
  gradient backdrop, completely separated from section content and zone labels.
  It appears only for the currently active zone and fades out when scrolling away.

- **Sound auto-starts correctly** — Clicking "BEGIN DESCENT" now calls
  `AudioContext.resume()` properly after constructing the context, satisfying
  browser autoplay policies. The sound toggle also correctly resumes a suspended
  context. Both the icon state and gain are always in sync.

- **`.visible` class conflict resolved** — Reveal elements now each have their own
  explicit CSS rule, preventing the old blanket `!important` override from
  accidentally collapsing the narrative bar opacity.

---

## Key Features

- **Depth-adaptive ambient audio** — Synthesised entirely via the Web Audio API.
  Surface waves, deep rumble, and a Hadal heartbeat shift automatically with depth.
  Activates automatically on "BEGIN DESCENT" (user gesture). Sound toggle persists.

- **Cinematic film grain** — A live Canvas grain layer adds texture and atmosphere
  without any image assets.

- **Depth progress bar** — A glowing 2px strip at the very top of the viewport tracks
  scroll progress from surface to trench, lit in cyan-to-teal gradient.

- **Scanlines + depth vignette** — Subtle CRT scanlines overlay the entire experience.
  The vignette deepens dramatically in the Hadal zone for maximum claustrophobia.

- **Water-shimmer hero title** — "ABYSS" uses a live animated gradient clip-path
  that shimmers like light through water.

- **Surface light rays** — Diagonal ray pattern drifts slowly across the sunlight zone.

- **Narrative typing system** — Each section reveals a different emotional line,
  typed character-by-character in a fixed bottom strip that never overlaps content.
  The bar fades out cleanly when leaving a zone.

- **Glitch text effect** — Section titles exhibit a subtle chromatic-aberration glitch
  animation (cyan + amber ghost layers) that fires only when the title enters view.

- **Section entrance stagger** — Creature cards and impact cards animate in with
  individual `transitionDelay` values for a cascading entrance.

- **Interactive anglerfish lure** — Hover the bioluminescent light and the creature
  swims in from the darkness, with glowing prey particles rushing toward it.

- **Clickable sonar** — Click to send a sonar pulse and reveal three hidden objects
  (a giant squid, skeletal remains, a shipwreck) lurking on the abyssal plain.

- **Creature cards** — 3D perspective tilt on hover with scientific tooltips.

- **Hadal bar pulse** — The Mariana Trench bar in the depth comparison breathes with
  a living cyan glow animation.

- **Real-world impact section** — Animated counters with a flash effect reveal ocean
  statistics: 95% unexplored, 8M tons of annual plastic, 50% coral loss since 1950.
  Impact cards stagger in one by one.

- **Cinematic epilogue** — A staged, heartbeat-punctuated ending with the message:
  *"We have mapped more of the surface of Mars than the floor of our own oceans."*
  The ending sub-line flickers like a dying signal.

- **Resurface reset** — Full state reset when resurfacing: narrative bars, section
  reveals, sonar, counters, glitch titles, pressure circle and hadal vignette all
  clear cleanly for a repeatable experience.

---

## Stack

**HTML5 · CSS3 · Vanilla JavaScript · Canvas API · Web Audio API**

**Zero external dependencies.** Deploys as a static site on Vercel or Netlify.
Three files: `index.html`, `style.css`, `script.js`.
