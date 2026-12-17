<template>
  <section class="tickets" id="tickets" aria-labelledby="tickets-title">
    <div class="container">
      <div class="head">
        <h2 id="tickets-title" class="display">Get your ticket.</h2>
        <p class="subtitle">{{ subtitle }}</p>
      </div>

      <div class="ticket-layout" :class="{ 'is-single': staticCount === 0 }">
      <div
        class="tiers"
        :class="{ 'tiers--single': staticCount === 0 }"
        :style="{ '--static-count': staticCount }"
        aria-live="polite"
      >
        <article
          v-for="card in tiers"
          :key="card.id"
          class="tier"
          :class="{ 'tier--bands': card.bands }"
        >
          <!-- Attendee-count ticket: the price is the headline; the buyer form opens on demand. -->
          <template v-if="card.bands">
            <p v-if="quoteFor(card).earlyBirdEnds || card.badge" class="tag">
              <template v-if="quoteFor(card).earlyBirdEnds">Early bird · ends {{ quoteFor(card).earlyBirdEnds }}</template>
              <template v-else>{{ card.badge }}</template>
            </p>
            <h3 class="tier-title">{{ card.title }}</h3>
            <p class="small">{{ card.dates }} · {{ card.description }}</p>

            <template v-if="quoteFor(card).band">
              <div class="price">
                <strong>{{ money(card, quoteFor(card).price) }}</strong>
                <s v-if="quoteFor(card).oldPrice">{{ money(card, quoteFor(card).oldPrice) }}</s>
              </div>
              <p class="small">per person · {{ quoteFor(card).band.label.toLowerCase() }}</p>
            </template>
            <template v-else>
              <div class="price"><strong>Let’s talk</strong></div>
              <p class="small">Groups of {{ maxCount(card) }} or more get a tailored quote.</p>
            </template>

            <div class="picker">
              <label class="picker-label" :for="`attendees-${card.id}`">Attendees</label>
              <div class="stepper">
                <button
                  type="button"
                  class="stepper-btn"
                  aria-label="Fewer attendees"
                  :disabled="countFor(card) <= 1"
                  @click="setCount(card, countFor(card) - 1)"
                >&minus;</button>
                <input
                  :id="`attendees-${card.id}`"
                  class="stepper-input"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  :max="maxCount(card)"
                  :value="countFor(card)"
                  @change="setCount(card, $event.target.value)"
                />
                <button
                  type="button"
                  class="stepper-btn"
                  aria-label="More attendees"
                  :disabled="countFor(card) >= maxCount(card)"
                  @click="setCount(card, countFor(card) + 1)"
                >+</button>
                <span v-if="countFor(card) >= maxCount(card)" class="stepper-plus">or more</span>
              </div>
              <p v-if="quoteFor(card).band && countFor(card) > 1" class="total">
                Total <strong>{{ money(card, quoteFor(card).price * countFor(card)) }}</strong>
              </p>
            </div>

            <ul class="bands" aria-label="Group pricing per person">
              <li v-for="band in card.bands" :key="band.min">
                <button
                  type="button"
                  class="band"
                  :class="{ active: quoteFor(card).band === band }"
                  :aria-pressed="quoteFor(card).band === band"
                  @click="setCount(card, band.min)"
                >
                  <span>{{ rangeLabel(band) }}</span>
                  <span class="band-price">
                    <s v-if="priceFor(band).oldPrice">{{ money(card, priceFor(band).oldPrice) }}</s>
                    {{ money(card, priceFor(band).price) }}{{ band.max > 1 ? ' each' : '' }}
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  class="band"
                  :class="{ active: !quoteFor(card).band }"
                  :aria-pressed="!quoteFor(card).band"
                  @click="setCount(card, maxCount(card))"
                >
                  <span>{{ maxCount(card) }}+ people</span>
                  <span class="band-price">Contact us</span>
                </button>
              </li>
            </ul>

            <template v-if="quoteFor(card).band">
              <button
                v-if="!formOpen[card.id]"
                type="button"
                class="btn btn-primary cta"
                @click="openForm(card)"
              >
                Buy {{ countFor(card) > 1 ? `${countFor(card)} tickets` : 'ticket' }} <span class="arrow" aria-hidden="true">→</span>
              </button>

              <form v-else class="buyer-form" novalidate @submit.prevent="checkout(card)">
                <div class="field">
                  <label :for="`buyer-name-${card.id}`">Full name</label>
                  <input
                    :id="`buyer-name-${card.id}`"
                    v-model="buyer.name"
                    type="text"
                    autocomplete="name"
                    required
                    minlength="2"
                  />
                </div>
                <div class="field">
                  <label :for="`buyer-email-${card.id}`">Email for your receipt</label>
                  <input
                    :id="`buyer-email-${card.id}`"
                    v-model="buyer.email"
                    type="email"
                    autocomplete="email"
                    inputmode="email"
                    required
                  />
                </div>
                <button class="btn btn-primary cta" type="submit" :disabled="submitting">
                  <template v-if="submitting">Opening secure checkout&hellip;</template>
                  <template v-else>
                    Pay {{ money(card, quoteFor(card).price * countFor(card)) }} <span class="arrow" aria-hidden="true">→</span>
                  </template>
                </button>
                <p v-if="checkoutError" class="error" role="alert">{{ checkoutError }}</p>
              </form>
              <p v-if="!checkoutError" class="hint">Secure payment by Paystack: card, bank transfer or USSD.</p>
            </template>
            <template v-else>
              <a class="btn btn-primary cta" :href="quoteMailto(card)">Contact us for pricing <span class="arrow" aria-hidden="true">→</span></a>
              <p class="hint">We’ll put together a quote for your team.</p>
            </template>
          </template>

          <!-- Static ticket (fixed price or free registration). -->
          <template v-else>
            <p v-if="card.badge && card.badge.toLowerCase() !== String(card.price).toLowerCase()" class="tag tag--quiet">{{ card.badge }}</p>
            <h3 class="tier-title">{{ card.title }}</h3>
            <p class="small">{{ card.dates }}</p>
            <div class="price price--static">
              <strong>{{ card.price }}</strong>
              <s v-if="card.oldPrice">{{ card.oldPrice }}</s>
            </div>
            <p v-if="card.priceNote" class="small">{{ card.priceNote }}</p>
            <p class="copy">{{ card.description }}</p>

            <a v-if="card.url" class="btn btn-ghost cta" :href="card.url" target="_blank" rel="noopener noreferrer">
              {{ card.ctaLabel }} <span class="arrow" aria-hidden="true">→</span>
            </a>
            <span v-else class="btn cta is-pending" aria-disabled="true">{{ card.pendingLabel }}</span>
          </template>
        </article>
      </div>

      <aside class="ticket-aside">
      <p v-if="hackathon" class="hackathon-line">
        <span>{{ hackathon.note ? `Joining the hackathon? ${hackathon.note}.` : 'Joining the hackathon?' }}</span>
        <a :href="hackathon.href">What to expect <span class="arrow" aria-hidden="true">→</span></a>
        <a v-if="hackathon.registerUrl" :href="hackathon.registerUrl" target="_blank" rel="noopener noreferrer">
          {{ hackathon.registerLabel }} <span class="arrow" aria-hidden="true">→</span>
        </a>
      </p>

      <div v-if="included.length" class="included">
        <h3 class="included-title">Every conference ticket includes</h3>
        <ul>
          <li v-for="item in included" :key="item">{{ item }}</li>
        </ul>
      </div>
      </aside>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';

const props = defineProps({
  tiers: { type: Array, required: true },
  included: { type: Array, default: () => [] },
  // Slim "Joining the hackathon?" line under the tickets: { note, href, registerUrl, registerLabel }.
  hackathon: { type: Object, default: null },
  contactEmail: { type: String, required: true },
  eventName: { type: String, default: 'Scrum Day Nigeria' },
  // Build time, so the server render and hydration agree; swapped for the visitor's clock on
  // mount so early-bird pricing expires on time even if the site isn't rebuilt.
  renderedAt: { type: Number, required: true },
  subtitle: {
    type: String,
    default: 'Sending your team? Group rates apply automatically from two people. Pay securely by card, bank transfer or USSD via Paystack.',
  },
});

const now = ref(props.renderedAt);
onMounted(() => {
  now.value = Date.now();
});

const staticCount = computed(() => props.tiers.filter((t) => !t.bands).length);

// ---- Attendee-count pricing ------------------------------------------------

const counts = reactive({});

// One past the last band = "N or more", which is the contact-us state.
const maxCount = (card) => card.bands[card.bands.length - 1].max + 1;
const countFor = (card) => counts[card.id] ?? 1;

const setCount = (card, value) => {
  const n = Math.round(Number(value));
  counts[card.id] = Number.isFinite(n) ? Math.min(Math.max(n, 1), maxCount(card)) : 1;
};

const priceFor = (band) => {
  const eb = band.earlyBird;
  if (eb && now.value < eb.endsAt) {
    return { price: eb.price, oldPrice: band.price, earlyBirdEndsAt: eb.endsAt };
  }
  return { price: band.price, oldPrice: null, earlyBirdEndsAt: null };
};

const endDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });

const quoteFor = (card) => {
  const count = countFor(card);
  const band = card.bands.find((b) => count >= b.min && count <= b.max);
  if (!band) return { band: null };
  const p = priceFor(band);
  return {
    band,
    ...p,
    earlyBirdEnds: p.earlyBirdEndsAt ? endDate.format(p.earlyBirdEndsAt - 1) : null,
  };
};

const rangeLabel = (band) =>
  band.min === band.max ? `${band.min} ${band.min === 1 ? 'person' : 'people'}` : `${band.min}–${band.max} people`;

const formatters = new Map();
const money = (card, amount) => {
  if (!formatters.has(card.currency)) {
    formatters.set(
      card.currency,
      new Intl.NumberFormat('en-NG', { style: 'currency', currency: card.currency, maximumFractionDigits: 0 })
    );
  }
  return formatters.get(card.currency).format(amount);
};

// ---- Checkout --------------------------------------------------------------
// The server recalculates the price from the content files; we only send who and how many.

const buyer = reactive({ name: '', email: '' });
const submitting = ref(false);
const checkoutError = ref('');
const formOpen = reactive({});

const openForm = async (card) => {
  formOpen[card.id] = true;
  await nextTick();
  document.getElementById(`buyer-name-${card.id}`)?.focus();
};

const checkout = async (card) => {
  checkoutError.value = '';
  const name = buyer.name.trim();
  const email = buyer.email.trim();
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    checkoutError.value = 'Please enter your full name and a valid email address.';
    return;
  }

  submitting.value = true;
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tierId: card.id, quantity: countFor(card), name, email }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || 'We could not start the payment. Please try again.');
    window.location.assign(data.url);
  } catch (err) {
    checkoutError.value = err.message || 'We could not start the payment. Please try again.';
    submitting.value = false;
  }
};

// Coming back via the browser's Back button from Paystack restores this page from the bfcache
// with the button still saying "Opening secure checkout…".
onMounted(() => {
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) submitting.value = false;
  });
});

const quoteMailto = (card) => {
  const subject = `Group booking enquiry: ${maxCount(card)}+ attendees`;
  const body = `Hello,\n\nWe'd like to book tickets to ${props.eventName} for a group of ___ people. Please send us pricing.\n\nThanks`;
  return `mailto:${props.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
</script>

<style scoped>
.tickets {
  padding: clamp(96px, 11vw, 160px) 0;
}

.head {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 24px;
  margin-bottom: 56px;
}

.head h2 {
  grid-column: 1 / 8;
}

.subtitle {
  grid-column: 9 / 13;
  align-self: end;
  margin: 0;
  color: var(--text-muted);
}

.tiers {
  display: grid;
  grid-template-columns: 1.3fr repeat(var(--static-count), 1fr);
  gap: 20px;
  align-items: start;
}

/* Only the attendee ticket: the card takes the left, and what's included plus the hackathon line
   sit beside it as a short column instead of trailing underneath. */
.tiers--single {
  grid-template-columns: 1fr;
}

.ticket-layout.is-single {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 64px;
  align-items: start;
}

.is-single .ticket-aside {
  display: flex;
  flex-direction: column-reverse;
  gap: 40px;
  padding-top: 40px;
}

.is-single .included {
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

.is-single .included ul {
  flex-direction: column;
  gap: 14px;
}

.is-single .hackathon-line {
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding-top: 32px;
  border-top: 1px solid var(--line);
}

.tier {
  padding: 40px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface-2);
}

.tier--bands {
  background: linear-gradient(180deg, #1a1210, #0f1413 45%);
  border-color: rgb(241 91 48 / 55%);
  box-shadow: 0 0 0 1px rgb(241 91 48 / 15%), 0 30px 80px -30px rgb(241 91 48 / 45%);
}

.tag {
  display: inline-block;
  margin: 0 0 18px;
  padding: 4px 10px;
  border-radius: 3px;
  background: var(--brand-lime);
  color: var(--bg);
  font-size: var(--fs-caption);
  font-weight: var(--fw-title);
}

.tag--quiet {
  background: transparent;
  border: 1px solid rgb(209 226 126 / 50%);
  color: var(--brand-lime);
}

.tier-title {
  margin: 0 0 6px;
  font-size: var(--fs-title-lg);
  font-weight: var(--fw-title);
  letter-spacing: -0.02em;
  line-height: 1.12;
}

.small {
  margin: 0;
  font-size: var(--fs-small);
  color: var(--text-muted);
}

.copy {
  margin: 20px 0 28px;
  font-size: var(--fs-body);
  color: var(--text-soft);
}

.price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 14px;
  margin: 26px 0 6px;
}

.price strong {
  font-size: clamp(46px, 4.2vw, 60px);
  font-variation-settings: 'wdth' 78;
  font-weight: var(--fw-display);
  letter-spacing: -0.03em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.price--static strong {
  font-size: var(--fs-figure);
}

.price s {
  font-size: var(--fs-title);
  color: var(--text-dim);
}

/* ---- attendee picker ---- */
.picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin-top: 28px;
}

.picker-label {
  font-size: var(--fs-small);
  font-weight: var(--fw-strong);
}

.stepper {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stepper-btn {
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: transparent;
  color: var(--text);
  font-size: var(--fs-title);
  line-height: 1;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.stepper-btn:hover:not(:disabled) {
  border-color: var(--text);
  background: rgb(243 239 230 / 6%);
}

.stepper-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.stepper-input {
  width: 56px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: 600 16px var(--font-sans);
  text-align: center;
  -moz-appearance: textfield;
}

.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.stepper-plus {
  font-size: var(--fs-small);
  color: var(--text-muted);
}

.total {
  margin: 0 0 0 auto;
  font-size: var(--fs-small);
  color: var(--text-muted);
}

.total strong {
  margin-left: 6px;
  font-size: var(--fs-title);
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

/* ---- band table ---- */
.bands {
  list-style: none;
  margin: 24px 0 28px;
  padding: 0;
  border-top: 1px solid var(--line);
}

.band {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  width: calc(100% + 20px);
  padding: 13px 10px;
  margin: 0 -10px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  font: 400 16px var(--font-sans);
  font-variant-numeric: tabular-nums;
  text-align: left;
  cursor: pointer;
  transition: background 0.2s;
}

.band:hover {
  background: rgb(243 239 230 / 4%);
}

.band.active {
  background: rgb(241 91 48 / 12%);
  box-shadow: inset 2px 0 0 var(--brand-primary);
}

.band-price {
  color: var(--text-muted);
}

.band.active .band-price {
  color: var(--text);
}

.band-price s {
  margin-right: 6px;
  color: var(--text-dim);
}

/* ---- checkout ---- */
.cta {
  width: 100%;
}

.buyer-form {
  display: grid;
  gap: 14px;
}

.field {
  display: grid;
  gap: 6px;
}

.field label {
  font-size: var(--fs-small);
  font-weight: var(--fw-strong);
}

.field input {
  height: 48px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: 400 16px var(--font-sans);
  transition: border-color 0.2s;
}

.field input:focus {
  outline: none;
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 3px rgb(241 91 48 / 25%);
}

.buyer-form .cta {
  margin-top: 6px;
}

.cta:disabled {
  opacity: 0.7;
  cursor: progress;
}

.is-pending {
  border-color: var(--line);
  color: var(--text-muted);
  cursor: default;
}

.hint,
.error {
  margin: 14px 0 0;
  font-size: var(--fs-small);
  text-align: center;
}

.hint {
  color: var(--text-dim);
}

.error {
  color: #ff8a63;
}

/* ---- included ---- */
.hackathon-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 24px;
  margin: 28px 0 0;
  font-size: var(--fs-body);
  color: var(--text-muted);
}

.hackathon-line a {
  font-weight: var(--fw-strong);
  color: var(--text);
  text-decoration: none;
  transition: color 0.2s;
}

.hackathon-line a:hover {
  color: var(--brand-primary-hi);
}

.hackathon-line .arrow {
  display: inline-block;
  transition: transform 0.2s;
}

.hackathon-line a:hover .arrow {
  transform: translateX(3px);
}

.included {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 32px;
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.included-title {
  margin: 0;
  font-size: var(--fs-title);
  font-weight: var(--fw-title);
  color: var(--text);
  letter-spacing: -0.015em;
  line-height: 1.2;
}

.included ul {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 28px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.included li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--fs-small);
}

.included li::before {
  content: '';
  width: 14px;
  height: 14px;
  background: var(--brand-primary);
  mask: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7" stroke="black" stroke-width="2" fill="none"/></svg>') center / contain no-repeat;
}

@media (max-width: 900px) {
  .head h2,
  .subtitle {
    grid-column: 1 / -1;
  }

  .tiers,
  .ticket-layout.is-single {
    grid-template-columns: 1fr;
  }

  .ticket-layout.is-single {
    gap: 0;
  }

  .tier {
    padding: 28px 22px;
  }

  .total {
    margin-left: 0;
    flex-basis: 100%;
  }
}
</style>
