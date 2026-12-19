/**
 * Site analytics: Umami Cloud (free tier). No cookies, no personal data, so no consent banner.
 * The script tag lives in gatsby-ssr.js and only counts visits on refusaldice.com, so dev servers and deploy previews aren't counted.
 * Events say which features get used: never dice, picks or anything about the player.
 */

/** Count a named event, with a little non-personal detail; a no-op until (or unless) the script loads */
export function track(name, data) {
  try {
    if (typeof window !== 'undefined' && window.umami)
      window.umami.track(name, data)
  } catch (e) {
    // Analytics must never break the page
  }
}
