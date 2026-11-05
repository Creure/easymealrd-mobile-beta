# Arquitectura de Easy Meal

## Vista general

Easy Meal es una interfaz React de una sola página. Vite compila la interfaz a archivos estáticos (`dist/`) y Capacitor los incluye dentro de una aplicación Android o iOS. No hay servidor propio ni API de aplicación: el menú se importa desde JSON local, las imágenes se empaquetan con la app, y el estado persistente vive en `localStorage`.

```mermaid
flowchart LR
  U[Persona usuaria] --> UI[React: src/App.tsx]
  UI --> DATA[public/menu.json + public/images]
  UI --> LS[localStorage: carrito y dirección]
  UI --> LP[src/LocationPicker.tsx]
  LP --> LF[Leaflet]
  LF --> OSM[Teselas de OpenStreetMap por internet]
  LP --> GEO[Capacitor Geolocation]
  UI --> BROWSER[Capacitor Browser]
  BROWSER --> WA[WhatsApp: confirmación humana]
  VITE[Vite] --> DIST[dist/]
  DIST --> CAP[Capacitor]
  CAP --> AND[Android WebView]
  CAP --> IOS[iOS WebView]
```

## Arranque de la interfaz

1. `index.html` define el documento, el viewport móvil sin zoom de página y el elemento raíz `#root`.
2. `src/main.tsx` importa los estilos globales y monta `<App />` dentro de `#root` con React.
3. `src/App.tsx` importa el catálogo JSON, prepara el menú y administra las pantallas de detalle, carrito, checkout y selector de ubicación.
4. `LocationPicker` se importa con `lazy()`. React lo descarga cuando el usuario abre la ubicación y `Suspense` enseña una pantalla breve mientras carga.
5. `npm run build` ejecuta `tsc -b` y Vite; Vite genera recursos estáticos en `dist/`.
6. `npx cap sync android` copia esos recursos a la app nativa y actualiza los plugins. Android Studio compila el WebView con Gradle.

## Estado y datos

| Dato | Origen | Persistencia | Envío fuera del teléfono |
| --- | --- | --- | --- |
| Productos, categorías y variantes | `public/menu.json` | Incluidos en el paquete | No; no se consulta una API de menú |
| Logo y fotos | `public/images/` | Incluidos en el paquete | No |
| Favoritos | Estado React `favorites` | Solo mientras la app está abierta | No |
| Carrito | Estado React + `localStorage` con clave `easymeal-cart` | Entre aperturas del WebView | Se incluye en el enlace de pedido a WhatsApp |
| Dirección, referencia y coordenadas | Formulario del selector + GPS opcional | `localStorage` con clave `easymeal-location` | Se incluyen cuando se envía el mensaje a WhatsApp |
| Nombre, teléfono y nota | Formulario de checkout | Estado React, no se persiste | Se incluyen en el enlace a WhatsApp |

`src/types.ts` declara la estructura `DeliveryLocation`. `App.tsx` declara internamente los tipos de productos, grupos y entradas del carrito. El precio guardado en el carrito es una copia del objeto producto seleccionado; no hay recalculación desde un servidor.

## Navegación y reglas de negocio

- La vista principal reúne cabecera, bloque promocional, beneficios, barra de categorías, búsqueda, favoritos, catálogo y barra inferior móvil.
- `visible` filtra productos por la categoría, el texto ingresado y el conjunto de favoritos.
- `openProduct` abre la ficha y selecciona automáticamente el acompañante fijo o la primera variante disponible.
- `addProduct` añade una entrada al carrito; si se añade el mismo plato otra vez, se crea otra línea.
- El subtotal suma `product.price` por entrada. No incluye tarifa de entrega, impuestos o descuentos calculados por un servidor.
- En checkout, el botón de envío solo se activa con nombre, teléfono y dirección seleccionada.
- `sendOrder` compone texto legible, codifica el mensaje como URL y abre `https://api.whatsapp.com/send` con el número configurado en `App.tsx`.
- La app no detecta si WhatsApp envió o recibió el pedido: el cliente termina el envío en WhatsApp.

## Ubicación y mapa

`LocationPicker` inicializa el mapa Leaflet en Santo Domingo si aún no hay dirección guardada. Una dirección guardada centra el mapa en sus coordenadas. El elemento central dibuja el pin fijo; Leaflet emite `moveend` para actualizar las coordenadas bajo ese pin. `flyTo` recentra la vista al recibir GPS.

La capa base es `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, con atribución visible. Descargar teselas requiere internet y el acceso público está sujeto a la política de OpenStreetMap. El mapa puede mostrar el fondo de reserva si las teselas no se descargan. La lectura GPS y la visualización del mapa son funciones separadas: obtener coordenadas no garantiza que haya internet para descargar el mapa.

Android declara permisos de internet y ubicación en `AndroidManifest.xml`. `MainActivity.java` deshabilita el zoom de la página en WebView, conserva gestos del mapa y agrega un identificador al agente de usuario. `capacitor.config.ts` declara el mismo identificador para las plataformas y el contenedor Android no permite contenido mixto.

## Plataforma Android

- `android/` contiene el proyecto Gradle nativo que se abre en Android Studio.
- `android/app/build.gradle` declara el namespace/identificador `com.easymealrd.app`, versiones y dependencias del puente Capacitor.
- `AndroidManifest.xml` declara la actividad de inicio y permisos de red/ubicación.
- `MainActivity.java` extiende `BridgeActivity` de Capacitor y ajusta el WebView.
- `android/gradle/wrapper/` fija la versión de Gradle usada por el wrapper.
- `android/local.properties` es generado localmente y apunta al SDK de cada máquina; no se versiona.
- `android/app/src/main/assets/public/` se regenera con `cap sync`; los archivos generados no son el origen de la interfaz.

## Plataforma iOS

El identificador de app y opciones iOS están listos en `capacitor.config.ts`, y `@capacitor/ios` está instalado. El proyecto nativo todavía debe generarse con `npx cap add ios` en un Mac. Después, Capacitor crea el workspace de Xcode. Las descripciones de uso de ubicación y firma para distribución deberán revisarse en Xcode antes de lanzar una versión de producción.

## Seguridad y privacidad

- No se requiere cuenta ni contraseña para pedir.
- No se guarda información en un backend de Easy Meal desde esta beta.
- El carrito y la dirección quedan en almacenamiento local del WebView hasta que se borren los datos de la app.
- El proveedor de mapas recibe solicitudes de teselas y puede ver la IP del dispositivo; la dirección escrita no se pasa en la URL de teselas.
- El mensaje de WhatsApp contiene los datos introducidos, platos y enlace a coordenadas. El cliente decide si lo envía en WhatsApp.
- El número de WhatsApp y el contenido del catálogo son datos públicos integrados, no secretos.
- No subir claves de firma Android, tokens, contraseñas o archivos de configuración personal.

## Actualizar el menú

Edita `public/menu.json` y, si hace falta, agrega la imagen optimizada bajo `public/images/`. Los campos `image` deben referirse a una ruta servida desde la raíz, por ejemplo `/images/product-1.jpg`. Mantén `key` único por producto y `id` único por grupo y variante. Si cambia el número o el flujo de pedido, actualiza `src/App.tsx` y las guías asociadas.
