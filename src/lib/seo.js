import React from 'react'

/**
 * A page's <head>: title, description, canonical link and the share preview
 * (Open Graph and Twitter cards). Every page and template exports a Gatsby
 * `Head` that renders it, so the tags are in the built HTML that search
 * engines and link previews read (react-helmet only set them after
 * JavaScript ran).
 *
 *   export const Head = ({ location }) => (
 *     <Seo title="Rules" description="…" path={location.pathname} />
 *   )
 *
 * `title` is the page's own name ("Rules"); the site name is added after
 * it. Leave it out on the home page. `noindex` keeps a page out of search
 * (the design system, redirects).
 */

export const SITE_NAME = 'Refusal Dice'
export const SITE_URL = 'https://refusaldice.com'
export const SITE_DESCRIPTION =
  'Learn Refusal, the bar dice game, in a two-minute guided round, then get better at it: exact odds for every call, accept and refusal, a decision trainer, and full games against bots.'
/** The share preview image (1200 × 630, static/og-image.png) */
export const OG_IMAGE = '/og-image.png'

/** "/games/10-2" → "https://refusaldice.com/games/10-2/" (Gatsby's trailing slash) */
export function canonicalUrl(path = '/') {
  const clean = path.split(/[?#]/)[0] || '/'
  return SITE_URL + (clean.endsWith('/') ? clean : `${clean}/`)
}

export function pageTitle(title) {
  return title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: learn the dice game and its odds`
}

export default function Seo({
  title,
  description = SITE_DESCRIPTION,
  path = '/',
  noindex = false,
  children,
}) {
  const full = pageTitle(title)
  const url = canonicalUrl(path)
  const image = SITE_URL + OG_IMAGE
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex" />
      ) : (
        <link rel="canonical" href={url} />
      )}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title || SITE_NAME} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content="Refusal Dice: five dice and the words Learn the game, then the odds"
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title || SITE_NAME} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      {children}
    </>
  )
}
