const ONE_SECOND = 1000
// The longest frame a loop reports, in milliseconds. A quarter of a second, as in
// Glenn Fiedler's "Fix Your Timestep!"
// (https://gafferongames.com/post/fix_your_timestep/), where it keeps a fixed-step
// world from the "spiral of death": a long frame owes many steps, those steps make
// the next frame long, and so on. It is well above any frame a working game makes
// (it allows down to 4 frames a second), so it never slows a slow device; a much
// lower cap, such as 1/60 s, would: at 30 frames a second the game would run at half
// speed, and a world turned faster than real time could never keep up.
const MAX_FRAME = 250
const NO_RATE = 0

/**
 * The milliseconds a frame may cover: `elapsed` as measured, but at most a quarter
 * of a second, or one interval when the loop's own rate is slower than that. A tab
 * left in the background stops its animation frames and slows its timers (Chrome
 * wakes chained timers at most once a minute after five minutes hidden:
 * https://developer.chrome.com/blog/timer-throttling-in-chrome-88), so the first
 * frame back can measure minutes: passed on whole, it would jump the world that far
 * ahead in one step. The engine leaves out the time a page was hidden anyway
 * (`skipGap`); the cap is for the gaps no event reports: a debugger's breakpoint, a
 * computer waking from sleep, a long freeze, and Node, where there is no page.
 */
export function cappedDt(elapsed, msPerUpdate = NO_RATE) {
  return Math.min(elapsed, Math.max(MAX_FRAME, msPerUpdate)) / ONE_SECOND
}
