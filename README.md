# Mi Blog Personal (Estilo Blogspot Ethereal)

Sitio web de blog personal autónomo e independiente, inspirado fielmente en el diseño clásico **Ethereal** de Blogspot ([huremics.blogspot.com](https://huremics.blogspot.com/)) con su propio motor y un editor de entradas con las mismas herramientas y paneles que Blogger.

---

## 🚀 Cómo Iniciar

Puedes iniciarlo de dos maneras muy sencillas:

1. **Doble clic**: Ejecuta el archivo `iniciar_blog.bat` (abrirá el blog en tu navegador automáticamente).
2. **Por consola**:
   ```bash
   node server.js
   # o
   npm start
   ```

Una vez iniciado, abre en tu navegador:
- **Vista Principal del Blog**: [http://localhost:3000/](http://localhost:3000/)
- **Editor de Entradas (Estilo Blogspot)**: [http://localhost:3000/editor](http://localhost:3000/editor)
- **Panel de Administración de Entradas**: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 🎨 Características Visuales y Funcionales

### 1. Vista Principal (`/`)
- Réplica fiel del diseño **Ethereal** (fondo texturizado oscuro `#333`, contenedor central con bordes marrones `#83543e`, cabecera con tipografía Serif en color `#ffa575`, pestañas redondeadas `#fff5b7` y acento `#eddc83`).
- **Encabezados de fecha**: Fechas clásicas agrupadas por día (`jueves, 7 de agosto de 2014`).
- **Entradas con soporte para "Leer más" (`<!--more-->`)**: Si una entrada contiene el salto de lectura, la vista principal muestra el resumen y el enlace *"Más información »"*.
- **Paginador clásico de Blogger**: Navegación entre *"« Entradas más recientes"*, *"Página principal"* y *"Entradas antiguas »"*.
- **Barra lateral de widgets**:
  - **Buscador en tiempo real**: Filtra publicaciones por palabras clave.
  - **Datos personales**: Perfil con avatar, nombre de autor y biografía.
  - **Archivo del blog**: Árbol jerárquico navegable con zippy (`►` / `▼`) por Año > Mes > Entradas con conteo.
  - **Etiquetas**: Nube y lista de etiquetas con la cantidad de publicaciones asociadas.
  - **Disclaimer**: Texto personalizable de aviso legal.

### 2. Vista de Entrada Individual (`/post/:slug`)
- Permalinks limpios y compatibles (`/post/nombre-de-la-entrada` y `/:year/:month/:slug`).
- Entrada completa con formato enriquecido (imágenes alineadas, videos embebidos de YouTube, listas, citas clásicas, etc.).
- **Paginador entre publicaciones adyacentes**: *"« Entrada más reciente"* y *"Entrada antigua »"*.
- **Sistema de Comentarios autónomo**: Los lectores pueden comentar indicando su nombre, correo y sitio web sin necesidad de iniciar sesión.

### 3. Editor de Entradas Estilo Blogspot (`/editor`)
- **Modo Redactar (WYSIWYG) y Vista HTML (`<>`)**: Alterna fluidamente entre el editor visual y la edición directa de código HTML con sincronización automática.
- **Barra de herramientas completa**:
  - Deshacer / Rehacer.
  - Familia de fuentes (Arial, Times New Roman, Georgia, Courier New, Verdana, Trebuchet MS, Helvetica).
  - Tamaño de texto (Diminuto, Pequeño, Normal, Mediano, Grande, Más grande).
  - Formato de encabezados (Título principal `H2`, Subtítulo `H3`, Título secundario `H4`, Párrafo `P`).
  - Formatos: **Negrita**, *Cursiva*, <u>Subrayado</u>, <s>Tachado</s>.
  - Selector de color de texto y color de fondo (resaltador).
  - **Insertar enlace**: Modal con texto visible, URL, opción para abrir en pestaña nueva y atributo `rel=nofollow`.
  - **Insertar imagen**:
    - Subida directa desde la computadora (con guardado automático en `/uploads/`).
    - Inserción por URL externa.
    - Opciones de alineación (centrada, izquierda o derecha) y tamaño (pequeño, mediano, grande, original).
  - **Insertar video**: Genera reproductores adaptables de YouTube o código `<iframe>` (Vimeo, Bandcamp, Spotify).
  - Alineación de texto (izquierda, centrado, derecha, justificado).
  - Listas con viñetas y ordenadas, sangría / tabulación.
  - Cita (`<blockquote>`).
  - **Salto de línea (Leer más / Jump Break)**: Inserta visualmente la línea divisoria para la vista previa en portada.
  - Limpiar formato.
- **Panel lateral de configuración de la entrada**:
  - **Etiquetas**: Entrada con autocompletado y botones chip para agregar etiquetas existentes con un clic.
  - **Fecha de publicación**: Automática (momento actual) o selector de fecha y hora personalizada.
  - **Enlace permanente**: Automático (a partir del título) o personalizable con vista previa en vivo de la URL.
  - **Ubicación**: Campo de texto opcional de ubicación geográfica.
  - **Opciones**: Permitir o desactivar comentarios en la entrada.
- **Acciones superiores**:
  - **Vista previa en vivo**: Modal con un visor que muestra cómo se verá el post dentro del tema exacto del blog antes de publicarlo.
  - **Guardar como borrador**: Guarda los cambios sin mostrar la entrada en la vista principal.
  - **Publicar / Actualizar**: Publica y redirige inmediatamente a la entrada visible.

### 4. Panel de Administración (`/admin`)
- Resumen de estadísticas: Total de entradas, Publicadas, Borradores y Total de comentarios.
- Filtro por pestañas: *Todas*, *Publicadas* y *Borradores*.
- Búsqueda en el panel.
- Botones de acción rápida: Editar, Ver en el blog, Publicar/Pasar a borrador con un solo clic, y Eliminar entrada.
- Modal de **Configuración General del Blog**: Permite editar el título del blog, subtítulo/descripción, nombre del autor, biografía y disclaimer sin tocar código.

---

## 🗄️ Base de Datos y Almacenamiento

- Base de datos local **SQLite** (`blog.db`) integrada en Node.js 22 (`node:sqlite`), sin dependencias pesadas ni necesidad de instalar servidores de bases de datos adicionales.
- Las imágenes subidas desde el editor se guardan automáticamente en la carpeta local `/uploads/`.
