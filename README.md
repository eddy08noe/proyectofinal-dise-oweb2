# Sazón SCZ

Plataforma de menú digital para un restaurante de Santa Cruz de la Sierra. La interfaz pública presenta los platos publicados con su precio, tiempo de preparación y disponibilidad. El panel de gestión permite crear, consultar, editar y eliminar platos. El asistente responde precios, tiempos estimados a la mesa y disponibilidad con los datos del menú, y usa Ollama local solo para redactar descripciones y promociones.

## Proyecto base

Se tomó como referencia y base de Vue 3 con Composition API el proyecto [Todo List](https://github.com/mukhlisakhusanboyeva/Todo-List). Se adaptó su flujo de gestión de tareas al dominio gastronómico y se reorganizó la interfaz en una carta pública, un panel de gestión y un asistente. Vite mantiene la estructura de entrada de Vue del proyecto base.

## Requisitos

- Node.js 18 o superior y npm.
- Ollama con el modelo base disponible.
- OpenCode para las tareas de desarrollo documentadas en el informe.

## Modelo local

El archivo `Modelfile` define instrucciones de promoción gastronómica para un modelo personalizado. Desde la carpeta del proyecto ejecuta

```sh
ollama serve
```

Si Ollama ya está activo, deja el servicio como está. En otra terminal ejecuta

```sh
ollama pull qwen2.5-coder:1.5b
ollama create qwen-coder-eddynoe -f Modelfile
ollama list
curl http://127.0.0.1:11434/api/tags
```

El nombre predeterminado del modelo es `qwen-coder-eddynoe:latest`. Se puede cambiar con `OLLAMA_MODEL`. El servidor usa `OLLAMA_URL`, por defecto `http://127.0.0.1:11434/api/chat`.

## Ejecutar

```sh
npm install
npm run build
npm start
```

Abre http://localhost:8080. El servidor Node entrega los archivos de `dist` y atiende la API en el mismo puerto. Si el puerto ya está ocupado, detén el servicio anterior que tú hayas iniciado o usa `PORT=8081 npm start` para desarrollo.

Para desarrollo con recarga automática, deja `npm run server` activo en una terminal y ejecuta `npm run dev` en otra. Vite reenvía `/api` al puerto 3001. `npm start` sirve la web compilada y la API juntas en el puerto 8080.

## Publicación en el contenedor

Si el puerto 8080 ya está ocupado por Nginx, ejecuta `npm run build`, publica `dist` y deja `npm run server` activo en el puerto 3001. Nginx debe reenviar `/api/` al backend. Si Nginx y Node comparten el mismo entorno de red, la regla dentro de su bloque `server` es `location /api/ { proxy_pass http://127.0.0.1:3001; }`. Si están en contenedores distintos, usa la dirección del servicio Node accesible desde Nginx. Copiar solo `dist` no activa la API. Usa `npm start` únicamente cuando Node pueda ocupar el puerto 8080.

Cuando Nginx corre en Docker y Node en el host, monta una configuración con el proxy y declara el host gateway. Ejemplo de `compose.yml`:

```yaml
services:
  nginx:
    image: nginx:alpine
    ports:
      - "8080:80"
    extra_hosts:
      - "host.docker.internal:host-gateway"
    volumes:
      - ./web:/usr/share/nginx/html:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
```

Y en `nginx.conf`, dentro de `server`, conserva el resto de la configuración por defecto y agrega:

```nginx
location /api/ {
    proxy_pass http://host.docker.internal:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Host $http_host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 120s;
}
```

Reinicia el contenedor con `docker compose up -d` después de cambiar la configuración y comprueba que `http://172.25.4.225:8080/api/menu` responde 200. Si el build cambió, copia el contenido nuevo de `dist` a la carpeta publicada (`./web` en este ejemplo).

Como alternativa sin modificar Nginx, si el navegador puede alcanzar el puerto 3001, compila con una dirección de API explícita y autoriza el origen del sitio en el backend

```sh
VITE_API_BASE=http://172.25.4.225:3001 npm run build
CORS_ORIGIN=http://172.25.4.225:8080 npm run server
```

Publica el contenido actualizado de `dist`. Comprueba desde el navegador que `http://172.25.4.225:3001/api/menu` responde. Si la red bloquea el puerto 3001, esta alternativa requiere que el administrador permita el acceso o configure el proxy de Nginx.

Si Ollama está en otro contenedor, configura `OLLAMA_URL` con su dirección accesible desde Node. `127.0.0.1` identifica al entorno donde corre Node. Restringe la red de Ollama al acceso necesario.

## Funciones

- Menú público con búsqueda y categorías, precio, tiempo estimado a la mesa y estado de disponibilidad.
- Gestión de platos con precio, tiempo de preparación, descripción, ilustración, disponibilidad y estado de publicación.
- CRUD mediante `GET/POST /api/menu` y `PUT/DELETE /api/menu/:id`.
- Consultas numéricas con `POST /api/consulta`: precio, tiempo a la mesa, disponibilidad, plato más económico o más rápido y listado del menú. Se resuelven con los datos del menú, sin pasar por el modelo.
- Sugerencias de descripción y promoción con `POST /api/ai`. El modelo local no calcula precios ni tiempos; solo redacta textos. Se puede copiar una sugerencia al editor y revisarla antes de guardar.
- Persistencia en `data/menu.json`, creado al guardar el primer cambio. Conserva esa carpeta si necesitas mantener los datos.

El tiempo estimado a la mesa es el tiempo de preparación del plato más un margen de servicio configurable con `SERVICE_MARGIN` (5 minutos por defecto). La configuración se expone en `GET /api/config`.

El panel de gestión es una demostración académica sin autenticación. Para un negocio real se deben añadir cuentas y permisos antes de publicar la gestión en Internet. Las ilustraciones son gráficas vectoriales locales.

## OpenCode y evidencia

Instala OpenCode siguiendo su documentación oficial. La consigna indica configurar un proveedor externo, OpenCode o OpenRouter. Ejecuta `opencode`, usa `/connect` para configurar el proveedor y `/models` para elegir el modelo. No guardes claves en el repositorio. El archivo `opencode.json` contiene la configuración inicial del proyecto.

Encarga al agente al menos dos tareas reales, por ejemplo revisar la validación del CRUD y mejorar la adaptación móvil del asistente. Guarda capturas de los prompts y resultados. Registra qué cambios aceptaste, qué corregiste y cómo los verificaste. Consulta `docs/registro-opencode.md`.

## Informe

El informe actualizado está en [docs/Informe_IMRyD.pdf](docs/Informe_IMRyD.pdf). Su fuente es [docs/informe-entrega.md](docs/informe-entrega.md). Completa los datos personales y las evidencias reales antes de entregar. Consulta [docs/verificacion.md](docs/verificacion.md) para conocer el estado de las pruebas.

La prueba aislada del servidor se ejecuta con `node server/smoke-test.js` y utiliza un servicio Ollama simulado. Para regenerar el PDF y el ZIP después de incorporar las evidencias, ejecuta `python docs/generar-informe.py` y `python docs/crear-entrega.py`.

Repositorio del proyecto: https://github.com/eddy08noe/proyectofinal-dise-oweb2

La guía `docs/informe-esquema.md` organiza el informe IMRyD. Completa los datos de tu entorno y las evidencias reales antes de exportarlo a PDF con formato APA 7. Incluye la discusión del ODS 8, el eje transversal y el uso responsable de IA.

## Documentación técnica

- [Vue](https://vuejs.org/guide/)
- [Ollama](https://docs.ollama.com/)
- [OpenCode](https://opencode.ai/docs/)
