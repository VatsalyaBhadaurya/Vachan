import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Serves api/call.ts during `npm run dev`, as the Cloudflare Worker does once deployed. */
function localApi(mode: string): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ['ANTHROPIC_', 'GEMINI_']))) {
        process.env[key] ??= value
      }
      server.middlewares.use('/api/call', async (req, res) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const handler = await server.ssrLoadModule('/api/call.ts')
          const run = handler[req.method ?? 'GET']
          const response: Response = run
            ? await run(
                new Request('http://localhost/api/call', {
                  method: req.method,
                  headers: { 'x-real-ip': req.socket.remoteAddress ?? 'local' },
                  body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
                }),
              )
            : new Response(null, { status: 405 })
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(await response.text())
        } catch (error) {
          server.config.logger.error(String(error))
          res.statusCode = 500
          res.end()
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApi(mode)],
  test: { include: ['tests/**/*.test.ts'] },
}))
