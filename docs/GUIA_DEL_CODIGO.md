# Guía del código

Esta guía explica los bloques funcionales del código fuente que se mantiene a mano. Los bundles de `dist/`, los recursos copiados a Android y `node_modules/` son salidas o dependencias; no se editan directamente. Para una explicación del comportamiento completo, consulta también [Arquitectura](ARQUITECTURA.md).

## Raíz del proyecto

| Archivo o carpeta | Responsabilidad |
| --- | --- |
| `package.json` | Nombre/versión del paquete npm y comandos `dev`, `build`, `preview`, `android`, `ios`; enumera dependencias de ejecución y desarrollo. |
| `package-lock.json` | Versiones exactas resueltas por npm; permite instalaciones reproducibles con `npm ci`. |
| `index.html` | Documento HTML inicial, metadatos, viewport que bloquea zoom de página y `#root`. |
| `vite.config.ts` | Activa el plugin oficial de React para Vite. |
| `capacitor.config.ts` | Identidad de app, carpeta compilada (`dist`), opciones del WebView y agente de usuario por plataforma. |
| `tsconfig.json` | Configuración raíz de TypeScript que referencia la configuración de la app y de Vite. |
| `tsconfig.app.json` | Comprobación estricta de TypeScript para `src/`; usa DOM, ES2022 y JSX React. |
| `tsconfig.node.json` | Tipos/opciones para los archivos de configuración de Vite ejecutados con Node. |
| `public/menu.json` | Fuente local para grupos y productos del menú. |
| `public/images/` | Logo, galería y fotografías referenciadas por el catálogo y la interfaz. |
| `.gitignore` | Excluye dependencias, archivos locales, compilaciones y secretos. |
| `android/` | Proyecto nativo generado/configurado para Android Studio y Gradle. |
| `docs/` | Esta referencia de código, arquitectura y guía GitHub. |

## `src/main.tsx`

- Importa React, `createRoot`, el componente `App` y la hoja de estilos general.
- Busca `#root` y monta la aplicación con `<React.StrictMode>` para avisos de desarrollo de React.
- No contiene lógica del menú ni del pedido.

## `src/types.ts`

- Exporta `DeliveryLocation`: `label` es el texto breve de la ubicación, `address` la dirección introducida, `lat` y `lng` las coordenadas y `reference` la torre/apartamento u otra indicación opcional.
- `App.tsx` y `LocationPicker.tsx` comparten este tipo para que el formulario, el almacenamiento y el callback de confirmación tengan una estructura consistente.

## `src/App.tsx`

### Importaciones y tipos (parte superior)

- Importa hooks de React para estado, efectos, selección derivada y carga diferida.
- `Browser` abre enlaces externos usando el plugin de Capacitor. `Capacitor.isNativePlatform()` elige entre navegador nativo y pestaña web.
- Importa iconos Lucide, `public/menu.json`, `DeliveryLocation` y carga diferida `LocationPicker`.
- Declara tipos locales `Variant`, `Product`, `Group` y `CartEntry`; describen acompañantes, platos, categorías y líneas del pedido.
- `groups` y `products` son vistas tipadas de las listas dentro del JSON.
- `whatsapp` es el número de destino en formato internacional sin `+`; confirma este valor con Easy Meal antes de publicar.
- `money` formatea números como pesos dominicanos (`DOP`) sin decimales.
- `openExternal` usa `Browser.open` en móvil o `window.open` en navegador web.

### Estado del componente `App`

- `category`, `search`, `searching` guardan categoría activa y estado de búsqueda.
- `favoritesOnly` y `favorites` controlan filtro y favoritos (solo memoria de sesión).
- `cart` se inicializa desde `localStorage`; si el contenido existente no se puede analizar, comienza como una lista vacía.
- `active` contiene el plato cuya ficha está abierta; `selectedSides` contiene el acompañante elegido.
- `cartOpen` y `checkout` controlan el panel de pedido y su paso de confirmación.
- `name`, `phone` y `note` guardan campos del checkout durante la sesión.
- `toast` guarda el aviso temporal que confirma la adición de un plato.
- `deliveryLocation` inicializa con la dirección guardada o `null`; `locationOpen` controla el selector de ubicación.
- Un efecto actualiza `easymeal-cart` cada vez que cambia el carrito.
- Otro efecto actualiza o elimina `easymeal-location` si cambia la dirección.
- El efecto del aviso programa su cierre después de 2.2 segundos y limpia el temporizador al desmontar.
- `categories` construye la opción “Todos” y los nombres de grupos.
- `visible` deriva los platos que coinciden con categoría, nombre/descripción/etiquetas y filtro de favoritos.
- `count` cuenta unidades como líneas individuales; `subtotal` suma el precio de cada línea.
- `categoryLabel` adapta el título a categoría seleccionada o menú completo.

### Funciones de negocio

- `openProduct(product)`: abre el detalle; elige acompañante fijo o primera opción de la lista cuando el plato lo requiere.
- `addProduct(product, sides)`: agrega una línea, cierra el detalle y muestra un aviso.
- `changeQty(index, delta)`: el comportamiento actual elimina la línea cuando `delta < 0`; no existe contador de cantidad dentro de una línea.
- `toggleFavorite(key)`: alterna la clave del producto entre favoritos.
- `sendOrder()`: no hace nada si nombre o teléfono están vacíos; crea las líneas, el total, datos de contacto y ubicación; abre el enlace de WhatsApp codificado y cierra el checkout/carrito.
- `getAvailability(product)`: usa inventario declarado directamente o suma inventario de las variantes; devuelve `null` si el catálogo no declara disponibilidad.

### Estructura visual JSX

- `app-shell`: raíz con espaciado para navegación móvil.
- `header.topbar`: logo/inicio, selector de ubicación y acceso al carrito.
- `section.hero`: mensaje de marca, CTA que desplaza al menú, imagen de plato e indicadores.
- `section.benefits`: tres atributos promocionales.
- `section.menu-section`: encabezado, filtro de favoritos, chips de categoría, búsqueda, cantidad y grilla de platos. Cada tarjeta abre detalle o alterna favorito.
- `section.bottom-promo` y `footer`: cierre promocional y enlace de ayuda por WhatsApp.
- `cart-bar`: barra fija inferior que aparece si existe carrito y ofrece abrir pedido o checkout.
- `active`: overlay y ficha del plato con variantes, precio y acción de agregar.
- `cartOpen`: hoja del carrito. Muestra vacío, lista de platos, subtotal o formulario del checkout.
- El formulario del checkout permite abrir el selector de dirección antes de enviar.
- `locationOpen`: monta `LocationPicker` con `Suspense`; su callback guarda la ubicación y cierra el selector.
- `toast`: aviso emergente de acción.
- `mobile-nav`: navegación inferior para inicio, menú, favoritos y pedido.

## `src/LocationPicker.tsx`

- Importa hooks React, el plugin nativo de geolocalización, `Capacitor`, iconos, Leaflet y el tipo compartido. Importa también su CSS y los estilos de Leaflet.
- `Coordinates` tipa latitud y longitud; `Props` define ubicación inicial, cierre y callback de confirmación.
- `DEFAULT_CENTER` inicia en Santo Domingo.
- `mapElement` referencia el elemento HTML donde Leaflet crea el mapa; `map` guarda la instancia para centrarla y destruirla.
- `autoLocateStarted` evita arrancar el intento automático de GPS más de una vez por montaje.
- `coordinates` guarda coordenadas actuales sin esperar un render de React; `point` refleja dichas coordenadas en la vista.
- `address`, `reference`, `locating` y `error` controlan campos, indicador de búsqueda y mensaje de error.
- El primer `useEffect` crea la instancia Leaflet, añade la capa OSM y escucha `moveend` para sincronizar el centro con `point`. Al desmontarse elimina el mapa y borra la referencia para evitar mapas duplicados.
- El segundo efecto, solo para dirección nueva, intenta centrar el mapa en GPS tras un retraso breve.
- `useCurrentLocation()` marca el estado de carga, verifica y solicita permiso nativo si hace falta, lee posición, actualiza coordenadas y llama `flyTo`. Los errores se muestran en el formulario y el estado de carga termina en `finally`.
- `confirmLocation()` exige calle, número y sector. Si hay dirección devuelve una estructura `DeliveryLocation` al padre.
- El JSX crea barra superior, mapa, marcador fijo, aviso de gesto, botón GPS, latitud/longitud, campos, errores y botón de confirmación.

## `src/styles.css`

- Variables `:root`: tipografía, fondo, texto y colores reutilizables (`--green`, `--lime`, `--line`, etc.).
- Reglas base: `box-sizing`, fuentes de controles, foco visible y fondo de documento.
- Bloques de escritorio: cabecera, marca, ubicación, carrito, hero, beneficios, catálogo, productos, paneles, checkout, toast y footer.
- `@media(max-width:760px)`: escala tipografía y espacios a móvil, ajusta hero y tarjetas, activa navegación inferior y hojas inferiores de carrito/detalle.
- Los selectores llevan nombres por componente/función para que se puedan localizar con `rg "\.product-card" src/styles.css`.
- No incluye lógica: cambiar la apariencia no cambia las reglas de pedido.

## `src/location.css`

- Estilos de pantalla completa para el selector de ubicación y su barra superior.
- `.location-map-wrap` reserva el área de mapa; `.location-map` crea la capa base Leaflet.
- `.location-pin` es el marcador de selección fijo centrado, independiente de las teselas. Su `z-index` debe mantenerse por encima de las capas Leaflet.
- `.map-hint` muestra estado/ayuda; `.gps-button` activa la lectura de ubicación.
- `.location-details` contiene coordenadas, formulario, privacidad, errores y confirmación.
- `.leaflet-container` y controles de atribución adaptan el mapa a la paleta visual.
- `.spin` y `@keyframes map-spin` animan el icono mientras se busca GPS.

## `public/menu.json`

Es el contrato de datos del menú. En cada grupo, `id` es una clave estable, `name` es la categoría y `items` agrupa productos. Cada producto incluye una clave única, nombre, precio, tipo de selección de acompañante y campos opcionales de descripción, disponibilidad, etiquetas e imagen. Cuando se usan variantes, cada variante tiene identificador, nombre de acompañante y disponibilidad. Consulta también la sección “Actualizar el menú” en la guía de arquitectura.

## `android/`

- `app/src/main/java/com/easymealrd/app/MainActivity.java`: extiende el puente de Capacitor; en `onStart` bloquea zoom de WebView y agrega identificador al user agent.
- `app/src/main/AndroidManifest.xml`: declara actividad launcher, acceso a internet y permisos aproximado/preciso de ubicación.
- `app/build.gradle`: namespace, `applicationId`, SDK y dependencias nativas.
- `app/src/main/res/values/strings.xml`: nombre visible, título y esquema de la aplicación.
- `app/src/main/res/values/styles.xml`: tema de la aplicación y pantalla de inicio.
- `app/src/main/res/mipmap-*` y `drawable*`: iconos y splash de Android.
- `gradle/wrapper/gradle-wrapper.properties`: distribución exacta de Gradle descargada por el wrapper.
- `local.properties`, `build/`, `app/build/` y assets web copiados son locales o generados; no son fuente editable.

## Comandos de mantenimiento

```sh
npm ci                  # instala exactamente lo descrito por package-lock.json
npm run dev             # servidor web de desarrollo
npm run build           # comprueba TypeScript y genera dist/
npm run preview         # sirve la compilación web para previsualizarla
npx cap sync android    # copia web y sincroniza plugins en Android
npx cap open android    # abre el proyecto en Android Studio
npx cap sync ios        # copia web y sincroniza plugins en iOS (Mac)
npx cap open ios        # abre el proyecto en Xcode (Mac)
```
