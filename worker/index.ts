import { GET, POST } from '../api/call.js'

/**
 * Cloudflare runs this only for vachan.nextgenrl.com/api/*. GitHub Pages serves the rest.
 * Keys are Worker secrets, which reach the handler through process.env.
 */
export default {
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== '/api/call') return new Response('Not found', { status: 404 })
    if (request.method === 'GET') return GET()
    if (request.method === 'POST') return POST(request)
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } })
  },
}
