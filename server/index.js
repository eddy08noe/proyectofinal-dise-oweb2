import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { seed } from './seed.js'
import { resolverConsulta } from './consultas.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, 'data')
const dataFile = path.join(dataDir, 'menu.json')
const dist = path.join(root, 'dist')
const apiOnly = process.argv.includes('--api-only')
const port = Number(process.env.PORT) || (apiOnly ? 3001 : 8080)
const host = process.env.HOST || '0.0.0.0'
const ollama = process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat'
const model = process.env.OLLAMA_MODEL || 'qwen-coder-eddynoe:latest'
const allowedOrigins = new Set((process.env.CORS_ORIGIN || '').split(',').map(value => value.trim()).filter(Boolean))
const margenServicio = (() => {
  const value = Number(process.env.SERVICE_MARGIN)
  return Number.isFinite(value) && process.env.SERVICE_MARGIN !== '' ? Math.max(0, Math.min(60, Math.round(value))) : 5
})()
const categories = ['Plato típico', 'Panadería', 'Bebida', 'Postre', 'Otro']
const images = ['majadito', 'horneado', 'mocochinchi', 'general']

function normalizarPlato(item) {
  const tiempo = Number(item?.tiempo)
  return {
    ...item,
    tiempo: Number.isFinite(tiempo) && tiempo > 0 ? Math.min(180, Math.round(tiempo)) : 15,
    disponible: item?.disponible !== false,
  }
}

let menu
try {
  const parsed = JSON.parse(await readFile(dataFile, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error('Datos de menú inválidos')
  menu = parsed.map(normalizarPlato)
} catch (error) {
  if (error.code !== 'ENOENT') throw error
  menu = structuredClone(seed)
}

let writes = Promise.resolve()
function persist() {
  const snapshot = JSON.stringify(menu, null, 2)
  const operation = writes.then(async () => {
    await mkdir(dataDir, { recursive: true })
    await writeFile(dataFile + '.tmp', snapshot)
    await rename(dataFile + '.tmp', dataFile)
  })
  writes = operation.catch(() => {})
  return operation
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function body(req) {
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (Buffer.byteLength(text) > 32768) throw Object.assign(new Error('Solicitud demasiado grande.'), { status: 413 })
  }
  try { return JSON.parse(text) } catch { throw Object.assign(new Error('JSON inválido.'), { status: 400 }) }
}

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('Los datos del plato son inválidos.'), { status: 400 })
  }
  const nombre = String(data.nombre ?? '').trim()
  const descripcion = String(data.descripcion ?? '').trim()
  const precio = Number(data.precio)
  const precioValido = (typeof data.precio === 'number' ||
    (typeof data.precio === 'string' && data.precio.trim() !== '')) && Number.isFinite(precio)
  const tiempo = data.tiempo === undefined || data.tiempo === '' ? 15 : Number(data.tiempo)
  const tiempoValido = Number.isFinite(tiempo) && tiempo >= 1 && tiempo <= 180
  if (!nombre || nombre.length > 80 || !descripcion || descripcion.length > 500 ||
      !precioValido || precio < 0 || !categories.includes(data.categoria) || !tiempoValido) {
    throw Object.assign(new Error('Revisa el nombre, la descripción, el precio, el tiempo (1 a 180 min) y la categoría.'), { status: 400 })
  }
  return { nombre, descripcion, precio, categoria: data.categoria,
    imagen: images.includes(data.imagen) ? data.imagen : 'general', tiempo: Math.round(tiempo),
    disponible: data.disponible !== false, publicado: data.publicado !== false }
}

function origenPermitido(req, origin) {
  if (!origin) return true
  if (allowedOrigins.has(origin)) return true
  if (String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'same-origin') return true
  let parsed
  try { parsed = new URL(origin) } catch { return false }
  const originHost = parsed.host.toLowerCase()
  const originHostname = parsed.hostname.toLowerCase()
  const forwarded = String(req.headers['x-forwarded-host'] || '').split(',')
  const hosts = [req.headers.host, ...forwarded]
    .map(value => String(value || '').trim().toLowerCase())
    .filter(Boolean)
  return hosts.some(host => host === originHost || (!host.includes(':') && host === originHostname))
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' }

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const pathname = url.pathname
    const origin = req.headers.origin
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    }
    if (pathname.startsWith('/api/') && !origenPermitido(req, origin)) {
      return json(res, 403, { error: 'Origen no autorizado.' })
    }
    if (pathname.startsWith('/api/') && req.method === 'OPTIONS') {
      res.writeHead(204)
      return res.end()
    }
    if (pathname === '/api/config' && req.method === 'GET') {
      return json(res, 200, { margenServicio, categorias: categories, imagenes: images, moneda: 'Bs' })
    }
    if (pathname === '/api/menu' && req.method === 'GET') return json(res, 200, menu)
    if (pathname === '/api/menu' && req.method === 'POST') {
      const item = { id: randomUUID(), ...validate(await body(req)) }
      menu.push(item)
      await persist()
      return json(res, 201, item)
    }
    const match = pathname.match(/^\/api\/menu\/([\w-]+)$/)
    if (match && ['PUT', 'DELETE'].includes(req.method)) {
      const index = menu.findIndex(item => item.id === match[1])
      if (index < 0) return json(res, 404, { error: 'Plato no encontrado.' })
      if (req.method === 'DELETE') {
        menu.splice(index, 1)
        await persist()
        return json(res, 200, { ok: true })
      }
      const changes = validate(await body(req))
      menu[index] = { id: match[1], ...changes }
      await persist()
      return json(res, 200, menu[index])
    }
    if (pathname === '/api/consulta' && req.method === 'POST') {
      const data = await body(req)
      const pregunta = String(data.pregunta ?? '').trim().slice(0, 500)
      if (!pregunta) return json(res, 400, { error: 'Escribe una consulta.' })
      return json(res, 200, resolverConsulta(pregunta, menu, margenServicio))
    }
    if (pathname === '/api/ai' && req.method === 'POST') {
      const data = await body(req)
      const prompt = String(data.prompt ?? '').trim().slice(0, 1000)
      if (!prompt) return json(res, 400, { error: 'Escribe una consulta.' })
      const item = menu.find(entry => entry.id === data.itemId)
      const context = item ? JSON.stringify(item) : ''
      let response
      try {
        response = await fetch(ollama, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, stream: false, messages: [
            { role: 'system', content: 'Eres el asistente de redacción de Sazón SCZ, un restaurante de Santa Cruz de la Sierra. Responde en español, con textos breves. Tu única tarea es redactar descripciones y promociones. No calcules ni inventes precios, tiempos de entrega ni disponibilidad: si te piden esos datos, indica que se consulten en el menú. No inventes ingredientes. Tus textos son sugerencias para revisión.' },
            { role: 'user', content: `Datos del plato: ${context || 'Sin plato seleccionado'}. Solicitud: ${prompt}` },
          ] }), signal: AbortSignal.timeout(90000) })
      } catch { return json(res, 503, { error: 'No se pudo conectar con Ollama. Comprueba que esté activo.' }) }
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.message?.content) return json(res, 502, { error: result.error || 'Ollama no devolvió una respuesta válida.' })
      return json(res, 200, { answer: result.message.content, model: result.model || model })
    }
    if (pathname.startsWith('/api/')) return json(res, 404, { error: 'Ruta no encontrada.' })
    if (apiOnly) return json(res, 404, { error: 'Este puerto sirve la API del proyecto.' })
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Método no permitido.' })
    const relative = decodeURIComponent(pathname === '/' ? '/index.html' : pathname)
    const file = path.resolve(dist, '.' + relative)
    if (!file.startsWith(dist + path.sep)) return json(res, 403, { error: 'Ruta no permitida.' })
    let content
    try { content = await readFile(file) } catch { return json(res, 404, { error: 'Archivo no encontrado. Ejecuta npm run build.' }) }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
    res.end(req.method === 'HEAD' ? undefined : content)
  } catch (error) {
    if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor.' })
  }
})
server.listen(port, host, () => console.log(`Sazón SCZ disponible en http://localhost:${port} · Modelo ${model}`))
