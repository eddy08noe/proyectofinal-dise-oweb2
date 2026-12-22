## Introducción

Una carta digital facilita la consulta de precios y disponibilidad de un restaurante. Sazón SCZ organiza esa información y ofrece herramientas para administrar platos y redactar textos promocionales. La IA local permite ejecutar un modelo en un equipo controlado por el responsable del servicio. Ollama proporciona una interfaz para acceder al modelo (Ollama, s. f.) y OpenCode permite trabajar sobre los archivos de un repositorio con asistencia de un modelo de lenguaje (OpenCode, s. f.).

El objetivo es integrar un modelo local en una aplicación Vue y documentar el uso de OpenCode en dos tareas de desarrollo. Se tomó como base Todo List por su estructura Vue y su flujo de gestión de registros. Se adaptó ese flujo a platos, con una carta pública y un panel de gestión. Se eligió qwen2.5-coder:1.5b como modelo base por su tamaño reducido y la posibilidad de ejecutarlo localmente. Su especialización en código exige evaluar la calidad de la redacción gastronómica.

## Métodos

La aplicación utiliza Vue 3, Vite y un servidor HTTP de Node.js. Vue permite construir interfaces mediante componentes (Vue.js, s. f.). Los componentes de la interfaz están en src/App.vue y src/components/PlatoArt.vue. El primero organiza la carta, la gestión y el asistente. El segundo presenta ilustraciones vectoriales. La API guarda cambios en data/menu.json y ofrece operaciones GET, POST, PUT y DELETE para gestionar platos.

El servidor envía solicitudes a /api/chat de Ollama mediante POST, con stream desactivado. La ruta /api/ai transmite el pedido de redacción y los datos del plato seleccionado. El modelo predeterminado es qwen-coder-eddynoe:latest. Las preguntas de precios, tiempos y disponibilidad se resuelven mediante /api/consulta a partir del menú publicado. El tiempo a la mesa suma el tiempo de preparación y el margen de servicio, que por defecto es de cinco minutos.

Para preparar Ollama se utilizan ollama pull qwen2.5-coder:1.5b y ollama create qwen-coder-eddynoe -f Modelfile. El servicio se puede comprobar con ollama list y una solicitud a http://localhost:11434/api/tags. Los anexos D y E registran los resultados de ollama ps y ollama list.

OpenCode permite conectar un proveedor mediante /connect y seleccionar el modelo con /models. El archivo opencode.json contiene la configuración inicial. Las sesiones de los anexos A, B y C muestran el análisis del proyecto, la adaptación al menú y el diagnóstico de consultas. Las capturas no identifican el proveedor ni el modelo de OpenCode utilizados.

## Resultados

El código implementa una carta con búsqueda y categorías, gestión de platos, consultas basadas en datos y redacción asistida. La interfaz emplea colores cálidos e ilustraciones locales para mantener una identidad gastronómica. La separación entre carta y gestión permite diferenciar la consulta pública de la edición. La prueba automatizada del servidor verificó el CRUD y la comunicación HTTP con un servicio simulado. La compilación quedó bloqueada por una dependencia opcional de Rollup ausente en el entorno examinado.

El servidor limita la longitud de los datos recibidos y devuelve errores cuando Ollama no responde. Las consultas numéricas se calculan directamente con los datos del menú. La validación del servidor comprueba nombre, descripción, precio, categoría y tiempo de preparación. La gestión conserva los cambios en un archivo JSON.

En el anexo A, el agente identifica la estructura de la aplicación. En el anexo B, propone separar las consultas numéricas de la redacción generativa y muestra acciones de edición. El código actual contiene la ruta /api/consulta y calcula el tiempo a la mesa con el margen de servicio. En el anexo C, el agente relaciona el error de origen con las solicitudes del navegador y muestra acciones de revisión y edición. La implementación actual incluye una función de validación de origen. Las capturas presentan fragmentos de las sesiones y no registran todas las decisiones manuales.

El anexo D muestra el modelo personalizado activo en CPU. El anexo E confirma que el modelo base y el personalizado figuran entre los modelos instalados. Una respuesta de redacción generada por el modelo permitiría verificar también su integración con la interfaz. La compilación y las pruebas del servidor se registran por separado en verificacion.md.

## Discusión

El procesamiento local puede reducir la exposición de datos a servicios externos cuando Ollama y Node se ejecutan en una red controlada. La configuración de OpenCode con un proveedor externo puede enviar contexto del código al proveedor. Conviene excluir credenciales y datos personales y revisar las condiciones del servicio. Las respuestas generadas pueden inventar ingredientes o afirmaciones. Una persona debe verificar los textos antes de publicarlos y revisar el código sugerido antes de aceptarlo (UNESCO, 2021).

OpenCode ofrece acceso al contexto del repositorio y permite proponer modificaciones y ejecutar verificaciones. La calidad depende del modelo y de la precisión de las instrucciones. Las sugerencias requieren revisión porque pueden introducir errores o cambios innecesarios. La aplicación es un prototipo académico y su panel de gestión carece de autenticación. Una publicación comercial requeriría controles de acceso y una estrategia de respaldo.

### ODS 8. Trabajo decente y crecimiento económico

La disponibilidad de herramientas locales puede facilitar el acceso a asistencia técnica para estudiantes y pequeños emprendimientos. El desarrollo del sistema permite practicar integración de servicios, mantenimiento de aplicaciones y revisión de código. Estas competencias se relacionan con la innovación y las actividades productivas contempladas en las metas 8.2 y 8.3 (Naciones Unidas, s. f.). Los recursos de cómputo y el mantenimiento siguen teniendo costos.

### Tecnologías emergentes y adaptabilidad digital

La integración de Vue con Ollama exige comprender solicitudes HTTP, estados de interfaz y configuración del entorno. La incorporación de OpenCode al flujo de trabajo requiere aprender a formular tareas verificables, revisar cambios y corregir resultados. Estas prácticas fortalecen la capacidad de adaptación a herramientas nuevas.

## Referencias

Mukhlisha. (s. f.). *Todo List* [Repositorio de código]. GitHub. https://github.com/mukhlisakhusanboyeva/Todo-List

Naciones Unidas. (s. f.). *Goal 8: Decent work and economic growth*. https://sdgs.un.org/goals/goal8

Ollama. (s. f.). *Introduction*. https://docs.ollama.com/api/introduction

OpenCode. (s. f.). *Providers*. https://opencode.ai/docs/providers/

UNESCO. (2021). *Recomendación sobre la ética de la inteligencia artificial*. https://www.unesco.org/es/legal-affairs/recommendation-ethics-artificial-intelligence

Vue.js. (s. f.). *Introduction*. https://vuejs.org/guide/introduction.html
