<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import PlatoArt from './components/PlatoArt.vue'
import { categorias } from './data'

const view = ref('menu')
const menu = ref([])
const config = ref({ margenServicio: 5 })
const category = ref('Todos')
const search = ref('')
const loading = ref(true)
const error = ref('')
const notice = ref('')
const editing = ref(false)
const form = ref(null)
const saving = ref(false)
const aiItem = ref('')
const chatPrompt = ref('')
const chatBusy = ref(false)
const aiError = ref('')
const messages = ref([])
const chatLog = ref(null)

const activeItems = computed(() => menu.value.filter(item => item.publicado))
const visibleItems = computed(() => activeItems.value.filter(item =>
  (category.value === 'Todos' || item.categoria === category.value) &&
  (item.nombre + ' ' + item.descripcion).toLowerCase().includes(search.value.toLowerCase().trim())))
const categoriesUsed = computed(() => [...new Set(activeItems.value.map(item => item.categoria))])
const agotados = computed(() => menu.value.filter(item => !item.disponible).length)
const margen = computed(() => {
  const value = Number(config.value.margenServicio)
  return Number.isFinite(value) ? value : 0
})
const money = value => 'Bs ' + Number(value).toFixed(2)
const tiempoMesa = item => Math.round(Number(item.tiempo) || 0) + margen.value

async function request(url, options = {}) {
  let response
  try {
    const apiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
    response = await fetch(apiBase + url, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } })
  } catch { throw new Error('No se pudo conectar con el servidor.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'La solicitud falló.')
  return data
}
async function loadConfig() {
  try { config.value = await request('/api/config') } catch { /* usa el margen por defecto */ }
}
async function loadMenu() {
  loading.value = true
  error.value = ''
  try { menu.value = await request('/api/menu') }
  catch (e) { error.value = e.message }
  finally { loading.value = false }
}
onMounted(() => {
  loadConfig()
  loadMenu()
})
function switchView(next) {
  view.value = next
  notice.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function openForm(item = null) {
  form.value = item ? { ...item } : { nombre: '', categoria: 'Plato típico', precio: '', descripcion: '', imagen: 'general', tiempo: 15, disponible: true, publicado: true }
  error.value = ''
  editing.value = true
}
async function saveItem() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    const id = form.value.id
    await request(id ? '/api/menu/' + id : '/api/menu', { method: id ? 'PUT' : 'POST', body: JSON.stringify(form.value) })
    editing.value = false
    notice.value = id ? 'Plato actualizado.' : 'Plato registrado.'
    await loadMenu()
  } catch (e) { error.value = e.message }
  finally { saving.value = false }
}
async function removeItem(item) {
  if (!window.confirm('¿Eliminar ' + item.nombre + ' del menú?')) return
  try {
    await request('/api/menu/' + item.id, { method: 'DELETE' })
    notice.value = 'Plato eliminado.'
    await loadMenu()
  } catch (e) { error.value = e.message }
}
function nombreSeleccionado() {
  return menu.value.find(item => item.id === aiItem.value)?.nombre || ''
}
function scrollChat() {
  nextTick(() => { if (chatLog.value) chatLog.value.scrollTop = chatLog.value.scrollHeight })
}
async function enviarConsulta(texto = chatPrompt.value) {
  const pregunta = String(texto).trim()
  if (!pregunta || chatBusy.value) return
  messages.value.push({ role: 'user', text: pregunta })
  chatPrompt.value = ''
  aiError.value = ''
  chatBusy.value = true
  scrollChat()
  try {
    const consulta = await request('/api/consulta', { method: 'POST', body: JSON.stringify({ pregunta, itemId: aiItem.value }) })
    if (consulta.resolved) {
      messages.value.push({ role: 'assistant', text: consulta.answer, source: 'datos' })
      return
    }
    const data = await request('/api/ai', { method: 'POST', body: JSON.stringify({ prompt: pregunta, itemId: aiItem.value }) })
    messages.value.push({ role: 'assistant', text: data.answer, source: 'ia', itemId: aiItem.value })
  } catch (e) { aiError.value = e.message }
  finally { chatBusy.value = false; scrollChat() }
}
function preguntarPlato(plantilla) {
  const nombre = nombreSeleccionado()
  if (!nombre) {
    aiError.value = 'Selecciona un plato de referencia para consultar precio, tiempo o disponibilidad.'
    return
  }
  enviarConsulta(plantilla.replace('{plato}', nombre))
}
function useSuggestion(mensaje) {
  const item = menu.value.find(entry => entry.id === mensaje.itemId)
  if (!item) return
  openForm(item)
  form.value.descripcion = mensaje.text.slice(0, 500)
}
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <button class="brand" type="button" @click="switchView('menu')">
        <img src="/marca.svg" alt="" width="43" height="43" />
        <span>Sazón <b>SCZ</b><small>RESTAURANTE LOCAL</small></span>
      </button>
      <nav aria-label="Navegación principal">
        <button :class="{ active: view === 'menu' }" @click="switchView('menu')">Menú del restaurante</button>
        <button :class="{ active: view === 'admin' }" @click="switchView('admin')">Mi negocio</button>
        <button :class="{ active: view === 'ai' }" @click="switchView('ai')">✦ Asistente</button>
      </nav>
    </div>
  </header>
  <main class="container">
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="error && !editing" class="error" role="alert">{{ error }} <button @click="loadMenu">Reintentar</button></p>
    <template v-if="view === 'menu'">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">SANTA CRUZ DE LA SIERRA</span>
          <h1>El sabor de<br />nuestra tierra<span>.</span></h1>
          <p>Elige tu plato, consulta el precio y el tiempo estimado a la mesa. Cocina cruceña lista para servir.</p>
          <a class="primary" href="#menu">Ver el menú <span aria-hidden="true">↓</span></a>
        </div>
        <div class="hero-art"><PlatoArt tipo="majadito" /><span class="art-label">Cocina cruceña</span></div>
      </section>
      <section id="menu" class="menu-section">
        <div class="section-head"><div><span class="eyebrow">MENÚ DEL RESTAURANTE</span><h2>Platos para servir</h2>
          <p>Tiempos estimados con {{ margen }} min de servicio a mesa.</p></div>
          <span class="count">{{ visibleItems.length }} opciones</span></div>
        <div class="filters">
          <div class="chips">
            <button v-for="cat in ['Todos', ...categoriesUsed]" :key="cat" :class="{ selected: category === cat }" @click="category = cat">{{ cat }}</button>
          </div>
          <input v-model="search" type="search" placeholder="Buscar plato..." aria-label="Buscar plato" />
        </div>
        <p v-if="loading">Cargando menú…</p>
        <p v-else-if="!visibleItems.length" class="empty">No hay platos que coincidan.</p>
        <div class="cards">
          <article v-for="item in visibleItems" :key="item.id" class="food-card" :class="{ agotado: !item.disponible }">
            <PlatoArt :tipo="item.imagen" />
            <div class="card-body">
              <span class="tag">{{ item.categoria }}</span>
              <div class="card-title"><h3>{{ item.nombre }}</h3><strong>{{ money(item.precio) }}</strong></div>
              <p>{{ item.descripcion }}</p>
              <div class="card-meta">
                <span>⏱ ~{{ tiempoMesa(item) }} min a la mesa</span>
                <span v-if="item.disponible" class="available">Disponible</span>
                <span v-else class="soldout">Agotado</span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </template>
    <section v-else-if="view === 'admin'" class="workspace">
      <div class="section-head"><div><span class="eyebrow">GESTIÓN DEL RESTAURANTE</span><h1>Mi negocio</h1><p>Administra los platos, precios, tiempos y disponibilidad de tu menú.</p></div>
        <button class="primary" @click="openForm()">＋ Nuevo plato</button></div>
      <div class="stats">
        <div><small>Platos registrados</small><strong>{{ menu.length }}</strong></div>
        <div><small>Publicados</small><strong>{{ activeItems.length }}</strong></div>
        <div><small>Agotados</small><strong>{{ agotados }}</strong></div>
      </div>
      <div class="admin-list">
        <article v-for="item in menu" :key="item.id" class="admin-row">
          <div class="thumb"><PlatoArt :tipo="item.imagen" /></div>
          <div class="row-info"><h3>{{ item.nombre }}</h3>
            <p>{{ item.categoria }} · {{ money(item.precio) }} · ~{{ tiempoMesa(item) }} min a la mesa</p>
            <p>{{ item.publicado ? 'Publicado' : 'Borrador' }} · {{ item.disponible ? 'Disponible' : 'Agotado' }}</p></div>
          <button class="secondary" @click="openForm(item)">Editar</button>
          <button class="danger" @click="removeItem(item)">Eliminar</button>
        </article>
        <p v-if="!menu.length" class="empty">Todavía no hay platos registrados.</p>
      </div>
    </section>
    <section v-else class="workspace">
      <div class="section-head"><div><span class="eyebrow">ASISTENTE DEL RESTAURANTE</span><h1>Consultas y textos</h1>
        <p>Precios, tiempos y disponibilidad se responden con los datos del menú. La IA local solo redacta textos.</p></div></div>
      <div class="ai-panel">
        <label>Plato de referencia<select v-model="aiItem"><option value="">Selecciona un plato</option><option v-for="item in menu" :key="item.id" :value="item.id">{{ item.nombre }}</option></select></label>
        <div ref="chatLog" class="chat-log" aria-live="polite">
          <p v-if="!messages.length" class="empty">Pregunta por un precio, un tiempo de entrega, disponibilidad o pide una descripción.</p>
          <div v-for="(mensaje, index) in messages" :key="index" class="msg" :class="mensaje.role">
            <div class="msg-head">
              <span>{{ mensaje.role === 'user' ? 'Tú' : 'Asistente' }}</span>
              <span v-if="mensaje.source" class="source" :class="mensaje.source">{{ mensaje.source === 'datos' ? 'Datos del menú' : 'IA local' }}</span>
            </div>
            <p>{{ mensaje.text }}</p>
            <button v-if="mensaje.source === 'ia' && mensaje.itemId" class="secondary" @click="useSuggestion(mensaje)">Usar como descripción</button>
          </div>
        </div>
        <div class="ai-actions">
          <button class="secondary" @click="enviarConsulta('¿Qué platos hay?')">¿Qué platos hay?</button>
          <button class="secondary" @click="preguntarPlato('¿Cuánto cuesta el {plato}?')">Precio</button>
          <button class="secondary" @click="preguntarPlato('¿Cuánto tarda el {plato}?')">Tiempo a la mesa</button>
          <button class="secondary" @click="preguntarPlato('¿Está disponible el {plato}?')">Disponibilidad</button>
        </div>
        <label>¿Qué necesitas?<textarea v-model="chatPrompt" maxlength="1000" placeholder="Ej. ¿Cuánto tarda el majadito?" @keydown.enter.exact.prevent="enviarConsulta()"></textarea></label>
        <div class="ai-actions">
          <button class="primary" :disabled="chatBusy || !chatPrompt.trim()" @click="enviarConsulta()">{{ chatBusy ? 'Consultando…' : 'Enviar consulta' }}</button>
          <button class="secondary" :disabled="chatBusy" @click="enviarConsulta('Redacta una descripción breve para el menú.')">Descripción con IA</button>
          <button class="secondary" :disabled="chatBusy" @click="enviarConsulta('Escribe una promoción breve para redes sociales.')">Promoción con IA</button>
        </div>
        <p v-if="aiError" class="error" role="alert">{{ aiError }}</p>
      </div>
    </section>
  </main>
  <footer> Sazón SCZ · El sabor de nuestra tierra </footer>
  <div v-if="editing" class="overlay" @click.self="editing = false">
    <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="section-head"><h2 id="modal-title">{{ form.id ? 'Editar plato' : 'Nuevo plato' }}</h2><button class="secondary" @click="editing = false">Cerrar</button></div>
      <form @submit.prevent="saveItem">
        <label>Nombre<input v-model="form.nombre" required maxlength="80" /></label>
        <div class="form-grid"><label>Categoría<select v-model="form.categoria"><option v-for="cat in categorias" :key="cat">{{ cat }}</option></select></label>
          <label>Precio en Bs<input v-model.number="form.precio" type="number" min="0" step="0.01" required /></label></div>
        <div class="form-grid"><label>Tiempo de preparación (min)<input v-model.number="form.tiempo" type="number" min="1" max="180" step="1" required /></label>
          <label class="check"><input v-model="form.disponible" type="checkbox" /> Disponible hoy</label></div>
        <label>Descripción<textarea v-model="form.descripcion" required maxlength="500"></textarea></label>
        <label>Ilustración<select v-model="form.imagen"><option value="general">Plato</option><option value="majadito">Majadito</option><option value="horneado">Horneado</option><option value="mocochinchi">Bebida</option></select></label>
        <label class="check"><input v-model="form.publicado" type="checkbox" /> Publicar en el menú</label>
        <p v-if="error" class="error">{{ error }}</p>
        <button class="primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar plato' }}</button>
      </form>
    </section>
  </div>
</template>
