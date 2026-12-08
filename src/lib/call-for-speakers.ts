// The call for speakers stays open through the whole of its deadline day in Lagos (UTC+1),
// i.e. until 23:00 UTC. Pages are prerendered, so this is checked twice: at build time (a build
// after the deadline leaves it out entirely) and in the browser, via the `data-expires`
// attribute handled in Layout.astro, so it disappears on time even without a rebuild.

const LAGOS_END_OF_DAY_MS = 23 * 60 * 60 * 1000;

interface CallForSpeakersConfig {
  open: boolean;
  deadline: Date;
}

export const cfsClosesAt = (deadline: Date) => deadline.getTime() + LAGOS_END_OF_DAY_MS;

/** The config if the call is open as of this build, with its closing time in ms; else undefined. */
export function openCallForSpeakers<T extends CallForSpeakersConfig>(cfg: T | undefined) {
  if (!cfg?.open) return undefined;
  const closesAt = cfsClosesAt(cfg.deadline);
  return closesAt > Date.now() ? { ...cfg, closesAt } : undefined;
}
