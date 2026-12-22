import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { once } from 'node:events'

const dir = await mkdtemp(path.join(tmpdir(), 'sazon-test-'))
const mock = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  const data = JSON.parse(body)
  assert.equal(data.stream, false)
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ model: data.model, message: { content: 'Descripción de prueba.' } }))
})
mock.listen(0, '127.0.0.1')
await once(mock, 'listening')
const probe = createServer()
probe.listen(0, '127.0.0.1')
await once(probe, 'listening')
const port = probe.address().port
await new Promise(resolve => probe.close(resolve))
const child = spawn(process.execPath, ['server/index.js', '--api-only'], {
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dir,
    OLLAMA_URL: 'http://127.0.0.1:' + mock.address().port + '/api/chat' },
  stdio: ['ignore', 'pipe', 'pipe']
})
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => { throw new Error('El servidor terminó antes de iniciar') }),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Tiempo agotado')), 10000).unref())
  ])
  const request = async (route, method = 'GET', data) => {
    const response = await fetch('http://127.0.0.1:' + port + route, {
      method, headers: { 'Content-Type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data)
    })
    return { status: response.status, body: await response.json() }
  }
  assert.equal((await request('/api/menu')).status, 200)
  const item = { nombre: 'Plato de prueba', descripcion: 'Descripción de prueba',
    precio: 20, categoria: 'Otro', tiempo: 10 }
  assert.equal((await request('/api/menu', 'POST', { ...item, precio: -1 })).status, 400)
  const created = await request('/api/menu', 'POST', item)
  assert.equal(created.status, 201)
  const id = created.body.id
  assert.equal((await request('/api/menu/' + id, 'PUT', { ...item, precio: 25 })).status, 200)
  const query = await request('/api/consulta', 'POST', { pregunta: '¿Cuánto cuesta el Plato de prueba?' })
  assert.match(query.body.answer, /25\.00/)
  const ai = await request('/api/ai', 'POST', { prompt: 'Redacta una descripción', itemId: id })
  assert.equal(ai.status, 200)
  assert.equal(ai.body.answer, 'Descripción de prueba.')
  assert.ok(JSON.parse(await readFile(path.join(dir, 'menu.json'), 'utf8')).some(p => p.id === id))
  assert.equal((await request('/api/menu/' + id, 'DELETE')).status, 200)
  console.log('OK: menú, validación, CRUD, consulta, persistencia y conexión HTTP con Ollama simulado.')
} finally {
  child.kill()
  mock.close()
  if (path.dirname(path.resolve(dir)) === path.resolve(tmpdir()) && path.basename(dir).startsWith('sazon-test-')) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}
