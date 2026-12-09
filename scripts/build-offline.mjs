import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('../', import.meta.url))
const dist = join(project, 'dist')
const destination = resolve(process.argv[2] ?? join(project, 'dist-offline'))
const html = await readFile(join(dist, 'index.html'), 'utf8')
const script = html.match(/<script type="module" crossorigin src="\.\/(assets\/[\w.-]+\.js)"><\/script>/)
const stylesheet = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[\w.-]+\.css)"\s*\/?>/)
if (!script || !stylesheet || (await readdir(join(dist, 'assets'))).length !== 2) {
  throw new Error('Offline export expects one bundled script and one stylesheet. Build the website first.')
}

const code = await readFile(join(dist, script[1]), 'utf8')
const originalCss = await readFile(join(dist, stylesheet[1]), 'utf8')
if (/<\/script|sourceMappingURL\s*=/i.test(code) || /<\/style|sourceMappingURL\s*=|@import\s/i.test(originalCss)) {
  throw new Error('Build contains markup or references that prevent inlining.')
}

const font = await makeDataUrl('media/manrope-latin.woff2', 'font/woff2')
const mark = await makeDataUrl('mark.svg', 'image/svg+xml')
const css = originalCss
  .replaceAll('url(../media/manrope-latin.woff2)', 'url(' + font + ')')
  .replaceAll('url(../mark.svg)', 'url(' + mark + ')')
  .replaceAll('url(../media/', 'url(./media/')
if (/url\(\s*['"]?(?:\.\.\/|\/|https?:)/i.test(css) || !css.includes(font) || !css.includes(mark)) {
  throw new Error('Offline stylesheet contains unresolved assets.')
}

const legacyAvatars = ['bei-chen', 'lin-yu', 'mo-ying', 'shan-gui', 'ye-lan', 'yu-wu']
const mediaFiles = new Set([...code.concat(css).matchAll(/\/media\/([\w-]+\.webp)/g)].map(([, file]) => file))
for (const alias of legacyAvatars) mediaFiles.add(alias + '.webp')
const bundledMedia = await readdir(join(dist, 'media'))
for (const file of bundledMedia) {
  if (/^roster-\d{2}\.webp$/.test(file) && code.includes('/media/roster-')) mediaFiles.add(file)
}

const packages = ['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler', 'lucide-react', 'cookie', 'set-cookie-parser']
const licenses = new Map()
for (const name of packages) {
  const folder = join(project, 'node_modules', name)
  const file = (await readdir(folder)).find((item) => /^license(?:\.md|\.txt)?$/i.test(item))
  if (!file) throw new Error('Missing license from ' + name)
  const terms = (await readFile(join(folder, file), 'utf8')).trim()
  licenses.set(terms, [...(licenses.get(terms) ?? []), name])
}
const fontTerms = (await readFile(join(dist, 'media/manrope-OFL.txt'), 'utf8')).trim()
const dependencyTerms = [...licenses].map(([terms, names]) => names.join(', ') + '\n' + terms).join('\n\n')
if (/\*\/|<\/(?:script|style)/i.test(fontTerms + dependencyTerms)) throw new Error('Cannot embed license as a comment.')

const entry = html
  .replace(script[0], () => '<script type="module">\n/*\n' + dependencyTerms + '\n*/\n' + code + '\n</script>')
  .replace(stylesheet[0], () => '<style>\n/*\n' + fontTerms + '\n*/\n' + css + '\n</style>')
await mkdir(dirname(destination), { recursive: true })
await mkdir(destination)
await mkdir(join(destination, 'media'))
await Promise.all([
  copyFile(join(dist, 'mark.svg'), join(destination, 'mark.svg')),
  ...[...mediaFiles].sort().map((file) => copyFile(join(dist, 'media', file), join(destination, 'media', file))),
])
await writeFile(join(destination, 'index.html'), entry)
console.log(`Exported index.html, mark.svg and ${mediaFiles.size} WebP files to ${destination}`)

async function makeDataUrl(relativePath, type) {
  const data = await readFile(join(dist, relativePath))
  return 'data:' + type + ';base64,' + data.toString('base64')
}
