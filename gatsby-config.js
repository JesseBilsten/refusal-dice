module.exports = {
  siteMetadata: {
    title: 'Refusal Dice',
    // The live site, for canonical links and the sitemap (src/lib/seo.js has the same)
    siteUrl: 'https://refusaldice.com',
  },
  plugins: [
    'gatsby-plugin-postcss',
    {
      // /sitemap-index.xml: every page but the design system, error pages and old redirects
      resolve: 'gatsby-plugin-sitemap',
      options: {
        excludes: [
          '/design/',
          '/design/*',
          '/404/',
          '/404.html',
          '/dev-404-page/',
          '/odds/',
          '/practice/',
          '/second-call-predictor/',
        ],
      },
    },
    {
      resolve: `gatsby-plugin-manifest`,
      options: {
        name: 'Refusal Dice',
        short_name: 'Refusal Dice',
        start_url: '/',
        description: 'Learn the bar dice game Refusal, then learn the odds.',
        background_color: '#faf8f5', // --color-background (light)
        theme_color: '#1e5c46', // the felt
        display: 'standalone',
        // The site's 5 die on the felt, inside the maskable safe zone, so it fills a phone's icon shape
        // (rendered at 1024px; also the favicon and the Apple touch icon)
        icon: 'src/images/app-icon.png',
        icon_options: { purpose: 'any maskable' },
      },
    },
    {
      resolve: `gatsby-source-filesystem`,
      options: {
        name: `src`,
        path: `${__dirname}/src/`,
      },
    },
  ],
}
