# Registro de OpenCode

## Incorporar evidencia al PDF

Guarda capturas reales en `docs/evidencias/`. Crea allí `manifest.json` con una lista de entradas como la siguiente, sustituyendo los campos por los resultados observados.

```json
[
  {
    "archivo": "tarea-1.png",
    "titulo": "Revisión del CRUD",
    "prompt": "Prompt exacto utilizado",
    "resultado": "Cambios aceptados y verificación",
    "ajustes": "Correcciones manuales realizadas"
  }
]
```

Incluye también capturas de la segunda tarea y de una respuesta real de Ollama. Para insertar imágenes, instala Pillow con `python -m pip install Pillow`. Ejecuta `python docs/generar-informe.py` y luego `python docs/crear-entrega.py`. Revisa el PDF resultante y evita mostrar claves o datos privados en las capturas.

La evidencia debe provenir de sesiones reales. Estos son prompts propuestos para continuar el desarrollo.

## Tarea 1. Revisar validación

Prompt propuesto

> Revisa la validación del CRUD en server/index.js. Corrige los casos en que se aceptan datos inválidos y explica los cambios.

Registra la fecha, el proveedor, el modelo, los archivos modificados, el resultado de la revisión y la captura de la sesión.

## Tarea 2. Mejorar la interfaz

Prompt propuesto

> Revisa la vista móvil de Sazón SCZ. Mejora la legibilidad del panel de gestión sin cambiar las funciones del menú.

Registra la fecha, el proveedor, el modelo, los cambios aceptados o corregidos y la captura del resultado.

## Verificación

Ejecuta la compilación y comprueba manualmente el CRUD y una consulta real a Ollama. Guarda las capturas en el informe o su anexo. Añade los prompts exactos y las decisiones tomadas durante las sesiones.
