import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

await import('./build.mjs')
const host = '127.0.0.1'
const port = Number(process.env.ENGINEERING_NOTES_PORT ?? 4173)
const output = new URL('./dist/', import.meta.url)
const assetTypes = {
  '/site.css': 'text/css; charset=utf-8',
  '/fonts/type.css': 'text/css; charset=utf-8',
  '/fonts/lora-latin.woff2': 'font/woff2',
  '/fonts/poppins-regular-latin.woff2': 'font/woff2',
  '/fonts/poppins-semibold-latin.woff2': 'font/woff2',
  '/images/engineering-workbench.webp': 'image/webp',
  '/fonts/noto-sans-sc.woff2': 'font/woff2',
  '/fonts/noto-serif-sc.woff2': 'font/woff2',
  '/fonts/noto-sans-sc-extended.woff2': 'font/woff2',
  '/fonts/noto-serif-sc-extended.woff2': 'font/woff2',
  '/fonts/noto-serif-sc-additional.woff2': 'font/woff2',
  '/fonts/noto-sans-sc-ofl.txt': 'text/plain; charset=utf-8',
  '/fonts/noto-serif-sc-ofl.txt': 'text/plain; charset=utf-8',
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname
  const isFigure = /^\/(?:writing|projects)\/([a-z0-9-]+)\/\1-figures\/[a-z0-9-]+\.svg$/.test(path)
  const assetType = isFigure ? 'image/svg+xml' : assetTypes[path]
  if (!assetType && !/^\/(?:[a-z0-9-]+\/)*$/.test(path)) {
    response.writeHead(404).end()
    return
  }
  try {
    const file = new URL(assetType ? path.slice(1) : `${path.slice(1)}index.html`, output)
    const data = await readFile(file)
    response.writeHead(200, { 'Content-Type': assetType ?? 'text/html; charset=utf-8' })
    response.end(data)
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
  }
}).listen(port, host, () => console.log(`Local: http://${host}:${port}/`))
