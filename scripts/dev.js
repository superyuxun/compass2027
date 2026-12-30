// Runs the board on this computer with sample data. Nothing to install.
import { readdirSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import './build.js'

const port = process.env.PORT || 8888
const root = fileURLToPath(new URL('..', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
}

// Send the same safety headers as the real site.
const headers = Object.fromEntries(
  [...readFileSync(join(root, 'public/_headers'), 'utf8').matchAll(/^ +([\w-]+): (.+)$/gm)].map((m) => [m[1], m[2]]),
)

const functions = {}
for (const file of readdirSync(join(root, 'netlify/functions'))) {
  const { default: run, config } = await import(join(root, 'netlify/functions', file))
  functions[config.path] = run
}

async function answer(request, ip) {
  const { pathname } = new URL(request.url)
  if (functions[pathname]) return functions[pathname](request, { ip, deploy: { context: 'dev' } })

  let file = normalize(pathname === '/' ? '/index.html' : pathname)
  if (!extname(file)) file += '.html'
  try {
    const content = await readFile(join(root, 'public', file))
    return new Response(content, {
      headers: { 'Cache-Control': 'no-store', 'Content-Type': types[extname(file)] || 'text/plain', ...headers },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}

createServer(async (req, res) => {
  try {
    const hasBody = !['GET', 'HEAD'].includes(req.method)
    const request = new Request(`http://localhost:${port}${req.url}`, {
      method: req.method, headers: req.headers, ...(hasBody && { body: req, duplex: 'half' }),
    })
    const response = await answer(request, req.socket.remoteAddress)
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(error)
    res.writeHead(500).end('Something went wrong')
  }
}).listen(port, 'localhost', () => {
  console.log(`Board:      http://localhost:${port}/`)
  console.log(`Big screen: http://localhost:${port}/screen`)
})
