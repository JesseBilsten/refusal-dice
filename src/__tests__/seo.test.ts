import fs from 'fs'
import path from 'path'

// Every page and template sets its own <head> (src/lib/seo.js) through Gatsby's
// Head API, so titles, descriptions and share previews are in the built HTML
const ROOT = path.join(__dirname, '..')

function files(dir: string, out: string[] = []): string[] {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) files(p, out)
    else if (/\.(js|jsx|tsx)$/.test(e.name)) out.push(p)
  })
  return out
}

const pages = [
  ...files(path.join(ROOT, 'pages')),
  ...files(path.join(ROOT, 'templates')),
].map((p) => ({ p: path.relative(ROOT, p), text: fs.readFileSync(p, 'utf8') }))

test('every page and template exports a Head that renders Seo', () => {
  const missing = pages
    .filter((f) => !/export const Head = /.test(f.text) || !/<Seo\b/.test(f.text))
    .map((f) => f.p)
  expect(missing).toEqual([])
})

test('no page sets its head with react-helmet (it never reached the built HTML)', () => {
  const helmet = fs
    .readdirSync(ROOT, { recursive: true } as any)
    .map(String)
    .filter((p) => /\.(js|jsx)$/.test(p) && !p.includes('node_modules'))
    .filter((p) => /from 'react-helmet'/.test(fs.readFileSync(path.join(ROOT, p), 'utf8')))
  expect(helmet).toEqual([])
})

test('the share image and robots.txt are in static/', () => {
  const stat = path.join(ROOT, '..', 'static')
  expect(fs.existsSync(path.join(stat, 'og-image.png'))).toBe(true)
  expect(fs.readFileSync(path.join(stat, 'robots.txt'), 'utf8')).toMatch(
    /Sitemap: https:\/\/refusaldice\.com\/sitemap-index\.xml/
  )
})
