# Verificación del entorno de entrega

## Pruebas ejecutadas

Se ejecutó `node server/smoke-test.js`. El resultado fue satisfactorio para lectura del menú, rechazo de precio negativo, creación, edición, consulta de precio, persistencia y eliminación. La ruta de redacción respondió mediante un servidor HTTP simulado con el formato de Ollama. Esta prueba verifica el intercambio de datos del servidor y no la generación de un modelo real.

Se ejecutó `npm run build`. La compilación falló porque faltaba el módulo opcional @rollup/rollup-win32-x64-msvc. Una reinstalación sin conexión con `npm install --offline --include=optional --ignore-scripts` no resolvió el problema. Con acceso al registro npm, ejecutar `npm install --include=optional` y repetir la compilación.

La solicitud a http://127.0.0.1:11434/api/tags no respondió. Los comandos ollama y opencode no estuvieron disponibles en la búsqueda de ejecutables de esta sesión. No se obtuvo una respuesta real del modelo ni se realizaron sesiones de OpenCode desde este entorno.

## Evidencia pendiente

1. Instalar Ollama y registrar la salida de `ollama --version`, `ollama list` y la respuesta de `curl http://localhost:11434/api/tags`. Crear el modelo según README.md.
2. Ejecutar la aplicación y capturar una consulta de redacción respondida por Ollama. Registrar modelo, fecha y resultado observado.
3. Instalar OpenCode, configurar un proveedor externo y registrar versión, proveedor y modelo sin mostrar claves. Ejecutar dos tareas reales según registro-opencode.md.
4. Guardar las capturas de prompts y resultados, documentar cambios y ajustes manuales, e incorporarlos al PDF. Revisar los resultados de compilación y pruebas.
5. Añadir el enlace al repositorio público y generar el ZIP final. Subir el PDF y el ZIP a Moodle.
