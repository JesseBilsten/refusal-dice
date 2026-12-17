/**
 * Gatsby SSR APIs: https://www.gatsbyjs.com/docs/reference/config-files/gatsby-ssr/
 */
const React = require('react')

// Set the theme before first paint so dark mode doesn't flash
// (the same rule as src/components/Settings/theme.js)
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})()`

// Umami Cloud analytics (src/lib/analytics.js): cookieless, counted on the live domain only
const UMAMI = {
  src: 'https://cloud.umami.is/script.js',
  id: 'b17caf93-0553-4d07-8389-7b8e0618ec35',
  domains: 'refusaldice.com,www.refusaldice.com',
}

exports.onRenderBody = ({
  setHtmlAttributes,
  setPreBodyComponents,
  setHeadComponents,
}) => {
  setHtmlAttributes({ lang: 'en' })
  setHeadComponents([
    React.createElement('script', {
      key: 'umami',
      defer: true,
      src: UMAMI.src,
      'data-website-id': UMAMI.id,
      'data-domains': UMAMI.domains,
    }),
  ])
  setPreBodyComponents([
    React.createElement('script', {
      key: 'theme',
      dangerouslySetInnerHTML: { __html: THEME_SCRIPT },
    }),
  ])
}
