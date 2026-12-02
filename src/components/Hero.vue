<template>
  <section class="hero-shell" ref="heroRef">
    <div class="hero-radial hero-radial-a" aria-hidden="true"></div>
    <div class="hero-radial hero-radial-b" aria-hidden="true"></div>
    <div class="hero-grid-atmosphere" ref="gridOverlayRef" aria-hidden="true"></div>

    <div class="hero-top container" ref="heroTopRef">
      <h1 class="hero-title" ref="titleRef">
        <img class="hero-title-logo" src="/brand-lockup.svg" alt="Scrum Day Nigeria" />
      </h1>
      <p class="hero-date">{{ displayDate }} &middot; {{ venueName }}, {{ venueAddress }}</p>
      <p class="hero-organizer">
        Organized by
        <a href="https://www.valuehut.co/" target="_blank" rel="noopener noreferrer" aria-label="ValueHut Consulting website">
          <img class="organizer-logo" src="/valuehut-logo.svg" alt="ValueHut Consulting Limited" />
        </a>
      </p>
      <p class="hero-copy">{{ theme }}.</p>

      <div class="hero-actions" ref="actionsRef">
        <a :href="ticketUrl" :target="ticketUrl.startsWith('http') ? '_blank' : undefined" :rel="ticketUrl.startsWith('http') ? 'noopener noreferrer' : undefined" class="cta cta-primary">
          <span>Get Tickets</span>
          <svg class="cta-icon cta-icon-ticket" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M2.5 6.2a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v1.1a1.25 1.25 0 0 0 0 2.5V11a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9.8a1.25 1.25 0 0 0 0-2.5V6.2Z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
            <path d="M8 6.7v3.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          </svg>
        </a>
        <a href="/schedule" class="cta cta-dark">
          <span>View Schedule</span>
          <svg class="cta-icon cta-icon-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M3 8h8M10 5l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          </svg>
        </a>
      </div>

      <p class="hero-subcopy">{{ expectedParticipants }} people expected to attend</p>

      <div v-if="heroPartners.length || partnersNote" class="support-row" aria-label="Supporting partners">
        <span class="support-label">In partnership with</span>
        <div v-if="heroPartners.length" class="support-logos">
          <a
            v-for="partner in heroPartners"
            :key="partner.name"
            :href="partner.url"
            target="_blank"
            rel="noopener noreferrer"
            class="support-logo"
            :class="{ 'has-bg': partner.background }"
            :style="partner.background ? { background: partner.background } : undefined"
          >
            <img :src="partner.logo" :alt="partner.name" loading="lazy" decoding="async" />
          </a>
        </div>
        <span v-else class="support-pending">{{ partnersNote }}</span>
      </div>
    </div>

    <div
      class="hero-marquee"
      ref="marqueeRef"
      role="region"
      aria-label="Scrum Day Nigeria moments"
      @pointerenter="onMarqueeHover(true, $event)"
      @pointerleave="onMarqueeHover(false, $event)"
    >
      <svg class="marquee-curve" viewBox="0 0 1440 220" preserveAspectRatio="none" role="presentation" aria-hidden="true">
        <path d="M0,0 L0,46 C320,108 1120,108 1440,46 L1440,0 Z"></path>
      </svg>
      <div class="marquee-track" ref="trackRef">
        <img
          v-for="(item, i) in loopedMarqueeImages"
          :key="i"
          class="marquee-tile"
          :class="`is-${item.img.shape}`"
          :data-copy="item.copy"
          :src="item.img.src"
          :srcset="item.img.srcset"
          :sizes="item.img.shape === 'wide'
            ? '(max-width: 640px) 400px, (max-width: 900px) 538px, 650px'
            : '(max-width: 640px) 256px, (max-width: 900px) 344px, 416px'"
          :alt="item.copy === 0 ? item.img.alt : ''"
          :aria-hidden="item.copy === 0 ? undefined : 'true'"
          :loading="i < 4 ? 'eager' : 'lazy'"
          :fetchpriority="i < 2 ? 'high' : 'auto'"
          decoding="async"
          @load="$event.target.classList.add('is-loaded')"
        />
      </div>
    </div>
  </section>
</template>

<script setup>
import { animate } from 'motion';
import { onMounted, ref } from 'vue';

const props = defineProps({
  displayDate: { type: String, required: true },
  venueName: { type: String, required: true },
  venueAddress: { type: String, required: true },
  theme: { type: String, required: true },
  ticketUrl: { type: String, required: true },
  heroPartners: { type: Array, default: () => [] },
  partnersNote: { type: String, default: '' },
  expectedParticipants: { type: String, required: true },
  marqueeImages: { type: Array, default: () => [] },
});

const heroRef = ref(null);
const heroTopRef = ref(null);
const titleRef = ref(null);
const actionsRef = ref(null);
const gridOverlayRef = ref(null);
const marqueeRef = ref(null);
const trackRef = ref(null);

// Three back-to-back copies: the loop wraps after exactly one copy's width, so the seam is
// invisible, and the extra copies keep ultrawide screens filled whichever way the strip drifts.
const loopedMarqueeImages = [0, 1, 2].flatMap((copy) =>
  props.marqueeImages.map((img) => ({ img, copy }))
);

// Hovering slows the strip to a stop so people can actually look at a photo; the loop eases
// towards this target rather than freezing abruptly.
let marqueeHoverTarget = 1;
const onMarqueeHover = (hovering, event) => {
  if (event.pointerType !== 'mouse') return;
  marqueeHoverTarget = hovering ? 0 : 1;
};

onMounted(() => {
  const cleanupFns = [];

  // Small, high-priority images can finish loading before Vue hydrates and binds
  // the @load handler below, which would otherwise leave them stuck at opacity: 0.
  if (heroRef.value) {
    heroRef.value.querySelectorAll('.marquee-track img').forEach((img) => {
      if (img.complete) img.classList.add('is-loaded');
    });
  }

  if (heroTopRef.value) {
    animate(heroTopRef.value, { opacity: [0, 1], y: [24, 0] }, { duration: 0.8 });
  }

  if (titleRef.value) {
    animate(titleRef.value, { opacity: [0, 1], y: [18, 0] }, { duration: 0.7, delay: 0.15 });
  }

  if (actionsRef.value) {
    animate(actionsRef.value, { opacity: [0, 1], scale: [0.96, 1] }, { duration: 0.55, delay: 0.3 });
  }

  if (heroRef.value && gridOverlayRef.value) {
    const updateGridShift = () => {
      const y = window.scrollY;
      const offsetX = (y * 0.04) % 8;
      const offsetY = (y * 0.03) % 6;
      gridOverlayRef.value.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
    };

    updateGridShift();
    window.addEventListener('scroll', updateGridShift, { passive: true });
    cleanupFns.push(() => window.removeEventListener('scroll', updateGridShift));
  }

  // One continuous, JS-driven loop: a slow constant drift, plus a momentum boost from page scroll
  // that decays smoothly back to the drift (scrolling up briefly runs the strip backwards).
  // Nothing ever snaps: position is integrated frame by frame and wrapped by exactly one copy.
  const track = trackRef.value;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (track && marqueeRef.value && !reduceMotion) {
    const BASE_SPEED = 34; // px per second
    const SCROLL_GAIN = 2.2; // px of strip travel per px scrolled
    const BOOST_DECAY = 3.2; // per second; higher settles faster
    const MAX_BOOST = 900;

    let copyWidth = 0;
    const measure = () => {
      const firstOfSecondCopy = track.querySelector('[data-copy="1"]');
      copyWidth = firstOfSecondCopy ? firstOfSecondCopy.offsetLeft - track.firstElementChild.offsetLeft : 0;
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(track);

    let offset = 0;
    let boost = 0;
    let hoverFactor = 1;
    let lastScrollY = window.scrollY;
    let lastTime = 0;
    let frame = 0;
    let visible = true;

    const onScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      if (visible) boost = Math.max(-MAX_BOOST, Math.min(MAX_BOOST, boost + dy * SCROLL_GAIN * BOOST_DECAY));
    };

    const tick = (time) => {
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;
      hoverFactor += (marqueeHoverTarget - hoverFactor) * Math.min(1, dt * 4);
      boost *= Math.exp(-BOOST_DECAY * dt);
      if (copyWidth > 0) {
        offset += (BASE_SPEED * hoverFactor + boost) * dt;
        offset = ((offset % copyWidth) + copyWidth) % copyWidth;
        // Sit in the middle copy so both directions always have photos queued up.
        track.style.transform = `translate3d(${-(offset + copyWidth).toFixed(2)}px, 0, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame) return;
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Don't burn frames while the hero is scrolled out of view.
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    intersectionObserver.observe(marqueeRef.value);

    window.addEventListener('scroll', onScroll, { passive: true });
    start();

    cleanupFns.push(() => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
    });
  }

  return () => {
    cleanupFns.forEach((cleanup) => cleanup());
  };
});
</script>

<style scoped>
.hero-shell {
  background: #ffffff;
  position: relative;
  overflow: visible;
  overflow-x: clip; /* the decorative radials bleed past the right edge on phones */
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-top: clamp(4.8rem, 8vw, 7.2rem);
}

.hero-radial {
  position: absolute;
  pointer-events: none;
  z-index: 0;
  border-radius: 999px;
  filter: blur(34px);
  opacity: 0.11;
  will-change: transform;
}

.hero-radial-a {
  left: -12%;
  top: 8%;
  width: min(760px, 68vw);
  height: min(760px, 68vw);
  background: radial-gradient(circle at 44% 42%, rgba(241, 91, 48, 0.18) 0%, rgba(241, 91, 48, 0.1) 34%, rgba(241, 91, 48, 0) 72%);
  animation: hero-radial-drift-a 36s ease-in-out infinite alternate;
}

.hero-radial-b {
  right: -16%;
  top: 24%;
  width: min(680px, 60vw);
  height: min(680px, 60vw);
  background: radial-gradient(circle at 56% 48%, rgba(14, 73, 79, 0.14) 0%, rgba(14, 73, 79, 0.09) 36%, rgba(14, 73, 79, 0) 74%);
  animation: hero-radial-drift-b 28s ease-in-out infinite alternate;
}

@keyframes hero-radial-drift-a {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  100% { transform: translate3d(22px, -16px, 0) scale(1.03); }
}

@keyframes hero-radial-drift-b {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  100% { transform: translate3d(-18px, 20px, 0) scale(1.04); }
}

.hero-grid-atmosphere {
  position: absolute;
  inset: 0 0 28% 0;
  pointer-events: none;
  z-index: 1;
  opacity: 0.35;
  background-image:
    linear-gradient(rgba(26, 44, 56, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(26, 44, 56, 0.055) 1px, transparent 1px),
    radial-gradient(ellipse 62% 46% at 50% 26%, rgba(40, 90, 122, 0.11), transparent 74%);
  background-size: 42px 42px, 42px 42px, 100% 100%;
  background-position: 0 0, 0 0, center;
  transform: translate3d(0, 0, 0);
  will-change: transform;
  mask-image: radial-gradient(ellipse at 50% 34%, #000 44%, rgba(0, 0, 0, 0.05) 76%, transparent 100%);
}

.hero-top {
  position: relative;
  z-index: 2;
  text-align: center;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-bottom: 2.25rem;
}

.hero-date {
  margin: 0 0 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  font-size: 0.86rem;
  color: #5d6467;
  font-weight: 600;
}

.hero-organizer {
  margin: 0 0 1.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.72rem;
  color: #7a8083;
  font-weight: 600;
}

.organizer-logo {
  height: 22px;
  width: auto;
  display: block;
}

.hero-title {
  margin: 0 0 1.3rem;
  display: flex;
  justify-content: center;
}

.hero-title-logo {
  width: clamp(140px, 13vw, 200px);
  height: auto;
  display: block;
}

.hero-copy {
  margin: 0.3rem auto 0;
  max-width: 21ch;
  font-size: clamp(1.7rem, 3.6vw, 2.8rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.01em;
  color: #1c2022;
  font-family: "Space Grotesk", "Segoe UI", sans-serif;
}

.hero-actions {
  margin-top: 1.05rem;
  display: flex;
  justify-content: center;
  gap: 0.48rem;
}

.cta {
  border-radius: 999px;
  text-decoration: none;
  font-weight: 700;
  padding: 0.66rem 1.1rem 0.66rem 1.24rem;
  font-size: 1.02rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  line-height: 1;
}

.cta-icon {
  width: 1rem;
  height: 1rem;
  flex: none;
  display: block;
}

.cta-icon-ticket {
  width: 1.06rem;
  height: 1.06rem;
  transform: translateY(0.5px);
}

.cta-icon-arrow {
  transform: translateY(0.2px);
}

.cta-primary {
  background: var(--brand-primary, #f15b30);
  color: #fff;
}

.cta-dark {
  background: var(--brand-teal, #0e494f);
  color: #fff;
}

.hero-subcopy {
  margin: 0.5rem 0 0;
  color: #3b4042;
  font-weight: 600;
  font-size: 0.92rem;
}




.support-row {
  margin-top: 1.55rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.support-label {
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #596063;
  font-size: 0.85rem;
}

.support-logos {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.6rem 1.6rem;
}

.support-logo {
  display: inline-flex;
  align-items: center;
  transition: opacity 180ms ease;
}

.support-logo:hover {
  opacity: 0.75;
}

/* Logos that need their brand colour behind them (e.g. MTN yellow) get a small pill. */
.support-logo.has-bg {
  padding: 0.3rem 0.6rem;
  border-radius: 8px;
}

.support-logo img {
  display: block;
  height: 1.75rem;
  width: auto;
  max-width: 9rem;
  object-fit: contain;
}

.support-pending {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  color: #303639;
  font-weight: 700;
  font-style: italic;
}

.support-pending::before {
  content: "";
  width: 1.4rem;
  height: 1px;
  background: #b9bfc2;
}

.hero-marquee {
  --tile-h: 520px;
  --tile-gap: 10px;
  position: relative;
  overflow: hidden;
  margin-top: auto;
  margin-bottom: -74px;
  /* White, not transparent: the gutters between photos must read as clean white seams all the
     way down, including the part of the strip that overlaps the next section. */
  background: #ffffff;
  z-index: 4;
  padding: 0;
  line-height: 0;
  clip-path: polygon(
    0 0, 100% 0, 100% 89%, 92% 85%, 78% 81%, 64% 78%, 50% 76.5%, 36% 78%, 22% 81%, 8% 85%, 0 89%
  );
}

.marquee-curve {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 136px;
  z-index: 2;
  pointer-events: none;
}

.marquee-curve path {
  fill: #ffffff;
}

.marquee-track {
  position: relative;
  z-index: 1;
  display: flex;
  gap: var(--tile-gap);
  width: max-content;
  will-change: transform;
}

/* Alternating wide (5:4) and narrow (4:5) tiles give the strip an editorial rhythm and let group
   shots keep everyone in frame. The sources are pre-cropped to these exact ratios in index.astro,
   so object-fit never has to scale them up. */
.marquee-tile {
  flex: none;
  height: var(--tile-h);
  width: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
  display: block;
  background: #e9edee;
  opacity: 0;
  transition: opacity 0.6s ease;
}

.marquee-tile.is-narrow {
  aspect-ratio: 4 / 5;
}

.marquee-tile.is-loaded {
  opacity: 1;
}

/* A quiet hover lift lets the eye land on one photo while the strip eases to a stop. */
@media (hover: hover) and (pointer: fine) {
  .marquee-track .marquee-tile.is-loaded {
    transition: opacity 0.6s ease, filter 0.4s ease;
  }

  .hero-marquee:hover .marquee-tile.is-loaded {
    filter: saturate(0.85) brightness(0.92);
  }

  .hero-marquee:hover .marquee-tile.is-loaded:hover {
    filter: none;
  }
}

@media (max-width: 900px) {
  .hero-date {
    letter-spacing: 0.1em;
  }

  .hero-actions {
    flex-direction: column;
    align-items: center;
  }

  .cta {
    width: min(280px, 92vw);
    justify-content: center;
  }

  .hero-marquee {
    margin-bottom: -48px;
    clip-path: polygon(
      0 0, 100% 0, 100% 91%, 92% 87%, 78% 83%, 64% 80%, 50% 78.5%, 36% 80%, 22% 83%, 8% 87%, 0 91%
    );
  }

  .marquee-curve {
    height: 102px;
  }

  .hero-marquee {
    --tile-h: 430px;
    --tile-gap: 8px;
  }
}

@media (max-width: 640px) {
  .hero-title-logo {
    width: clamp(120px, 34vw, 170px);
  }

  .hero-title {
    margin-bottom: 1.1rem;
  }

  .hero-organizer {
    margin-bottom: 1.3rem;
  }

  .hero-copy {
    max-width: 18ch;
  }

  .hero-radial {
    opacity: 0.09;
    filter: blur(28px);
  }

  .hero-grid-atmosphere {
    inset: 0 0 34% 0;
    opacity: 0.29;
    background-size: 34px 34px, 34px 34px, 100% 100%;
  }

  .hero-marquee {
    --tile-h: 320px;
    --tile-gap: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-radial {
    animation: none;
    transform: none;
  }

  .hero-grid-atmosphere {
    transform: none !important;
  }
}
</style>
