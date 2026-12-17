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
        background_color: '#ffffff',
        theme_color: '#2563eb', // --color-primary
        display: 'minimal-ui',
        icon: 'src/images/game-die.png', // This path is relative to the root of the site.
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
