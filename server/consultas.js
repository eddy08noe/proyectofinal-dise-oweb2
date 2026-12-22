const STOPWORDS = new Set(['para', 'como', 'este', 'esta', 'esto', 'estos', 'estas', 'del', 'los',
  'las', 'con', 'por', 'una', 'unos', 'unas', 'que', 'cual', 'cuales', 'tiene', 'tienen', 'hay',
  'plato', 'platos', 'cuesta', 'cuestan', 'tarda', 'tardan', 'precio', 'precios', 'tiempo',
  'tiempos', 'mesa', 'menu', 'carta', 'entrega', 'demora', 'minuto', 'minutos'])

const escapar = texto => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const contiene = (texto, palabra) => new RegExp('(^|\\s)' + escapar(palabra) + '(s|es)?(\\s|$)').test(texto)

const dinero = valor => 'Bs ' + Number(valor).toFixed(2)

const tiempoTotal = (plato, margen) => Math.round(Number(plato.tiempo) || 0) + margen

function buscarPlatos(pregunta, menu) {
  const texto = normalizar(pregunta)
  const publicados = menu.filter(plato => plato.publicado !== false)
  const exactos = publicados.filter(plato => contiene(texto, normalizar(plato.nombre)))
  if (exactos.length) return exactos
  const puntuados = publicados.map(plato => {
    const tokens = normalizar(plato.nombre).split(' ').filter(token => token.length >= 4 && !STOPWORDS.has(token))
    const aciertos = tokens.filter(token => contiene(texto, token)).length
    return { plato, aciertos, total: tokens.length }
  }).filter(item => item.aciertos > 0)
  if (!puntuados.length) return []
  puntuados.sort((a, b) => b.aciertos - a.aciertos || b.aciertos / b.total - a.aciertos / a.total)
  const mejor = puntuados[0]
  return puntuados.filter(item => item.aciertos === mejor.aciertos).map(item => item.plato)
}

function clasificar(pregunta) {
  const texto = normalizar(pregunta)
  return {
    precio: /\b(precio|precios|cuesta|cuestan|vale|valen|costo|costos)\b/.test(texto) ||
      /cuanto (es|esta|cuesta|vale|sale)/.test(texto),
    tiempo: /\b(tarda|tardan|demora|demoran|demoras|tiempo|tiempos|espera|listo|lista|listos|entrega|entregar|minuto|minutos|mesa)\b/.test(texto) ||
      /cuanto (tarda|demora)/.test(texto),
    disponible: /\b(disponible|disponibles|agotado|agotados|queda|quedan|tienen|tiene|hay)\b/.test(texto),
    lista: /\b(menu|carta|platos|opciones|recomienda|recomiendan|sugiere|sugieren)\b/.test(texto) ||
      /que (hay|tienen|ofrecen)/.test(texto),
    barato: /\b(barato|baratos|economico|economica|economicos|economicas)\b/.test(texto) ||
      /mas barato|menos caro/.test(texto),
    rapido: /\b(rapido|rapida|rapidos|rapidas)\b/.test(texto) || /menos tiempo/.test(texto),
  }
}

function resumenPlato(plato, margen) {
  const estado = plato.disponible === false ? 'Agotado por ahora' : 'Disponible'
  return `${plato.nombre}: ${dinero(plato.precio)}, listo en ~${tiempoTotal(plato, margen)} min a la mesa. ${estado}. ${plato.descripcion}`
}

function respuestaPlato(plato, flags, margen) {
  const partes = []
  if (flags.precio) partes.push(`${plato.nombre} cuesta ${dinero(plato.precio)}.`)
  if (flags.tiempo) {
    partes.push(`Tiempo estimado a la mesa: ~${tiempoTotal(plato, margen)} min ` +
      `(${plato.tiempo} de preparación + ${margen} de servicio).`)
  }
  if (flags.disponible) {
    partes.push(plato.disponible === false ? `${plato.nombre} está agotado por ahora.` : `${plato.nombre} está disponible.`)
  }
  return partes.join(' ')
}

function listarPlatos(menu, margen) {
  const publicados = menu.filter(plato => plato.publicado !== false)
  if (!publicados.length) return 'Todavía no hay platos publicados en el menú.'
  const lineas = publicados.map(plato =>
    `• ${plato.nombre} — ${dinero(plato.precio)} — ~${tiempoTotal(plato, margen)} min` +
    (plato.disponible === false ? ' — agotado' : ''))
  return `Estos son los platos disponibles (tiempos con ${margen} min de servicio):\n${lineas.join('\n')}`
}

function sugerencias(menu) {
  const plato = menu.find(item => item.publicado !== false)
  const lista = []
  if (plato) {
    lista.push(`¿Cuánto cuesta el ${plato.nombre}?`, `¿Cuánto tarda el ${plato.nombre}?`,
      `¿Está disponible el ${plato.nombre}?`)
  }
  lista.push('¿Qué platos hay?')
  return lista
}

export function resolverConsulta(pregunta, menu, margen) {
  const flags = clasificar(pregunta)
  const platos = buscarPlatos(pregunta, menu)

  if (platos.length) {
    const pideDatos = flags.precio || flags.tiempo || flags.disponible
    const respuesta = pideDatos
      ? platos.map(plato => respuestaPlato(plato, flags, margen)).filter(Boolean).join('\n')
      : platos.map(plato => resumenPlato(plato, margen)).join('\n')
    return { resolved: true, intent: pideDatos ? 'ficha' : 'resumen', answer: respuesta, platos: platos.map(plato => plato.id) }
  }

  const publicados = menu.filter(plato => plato.publicado !== false)
  const disponibles = publicados.filter(plato => plato.disponible !== false)
  const candidatos = disponibles.length ? disponibles : publicados

  if (flags.barato && candidatos.length) {
    const plato = [...candidatos].sort((a, b) => a.precio - b.precio)[0]
    return {
      resolved: true, intent: 'barato', platos: [plato.id],
      answer: `El plato más económico es ${plato.nombre}: ${dinero(plato.precio)}, listo en ~${tiempoTotal(plato, margen)} min.`,
    }
  }

  if (flags.rapido && candidatos.length) {
    const plato = [...candidatos].sort((a, b) => tiempoTotal(a, margen) - tiempoTotal(b, margen))[0]
    return {
      resolved: true, intent: 'rapido', platos: [plato.id],
      answer: `El plato más rápido es ${plato.nombre}: ~${tiempoTotal(plato, margen)} min a la mesa, ${dinero(plato.precio)}.`,
    }
  }

  if (flags.lista) {
    return { resolved: true, intent: 'lista', answer: listarPlatos(menu, margen), platos: publicados.map(plato => plato.id) }
  }

  if ((flags.precio || flags.tiempo || flags.disponible) && publicados.length) {
    const ejemplo = publicados[0]
    return {
      resolved: true, intent: 'sin-plato', platos: [],
      answer: `Indica el plato que quieres consultar. Por ejemplo: "¿Cuánto cuesta el ${ejemplo.nombre}?".`,
    }
  }

  return { resolved: false, sugerencias: sugerencias(menu) }
}
