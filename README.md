# Easy Meal — beta móvil

Beta móvil de Easy Meal para Android y iOS. Reutiliza una interfaz web con **React 19 + TypeScript + Vite**, empaquetada como aplicación móvil con **Capacitor 7**. El menú, logo y fotografías están incluidos como recursos locales; el mapa usa **Leaflet + teselas de OpenStreetMap**.

> Este repositorio contiene el código fuente de la beta. El menú es una copia local del catálogo consultado el 4 de noviembre de 2026; cambiar el sitio original no actualiza esta copia automáticamente.

## Qué puede hacer la app

- Explorar el menú por categorías, buscar platos y filtrar favoritos.
- Consultar precio, disponibilidad, descripción y acompañantes de cada plato.
- Agregar o quitar platos del carrito, conservarlo entre aperturas y revisar el subtotal.
- Completar nombre, teléfono, nota y dirección; enviar el resumen del pedido a Easy Meal por WhatsApp para confirmación.
- Elegir ubicación en un mapa que se puede mover, usar el GPS tras conceder permiso y añadir dirección y referencia.
- Mantener la dirección y el carrito localmente en el dispositivo. La ubicación se comparte con Easy Meal únicamente cuando el cliente envía el pedido por WhatsApp.

No procesa pagos ni crea órdenes en un backend. La disponibilidad, entrega y pago se confirman con el equipo por WhatsApp.

## Tecnologías

| Tecnología | Uso |
| --- | --- |
| React 19 | Componentes e interfaz, estado y ciclos de vida |
| TypeScript 5.8 | Tipos y comprobación estática del código de interfaz |
| Vite 6 | Servidor de desarrollo y empaquetado web |
| Capacitor 7 | Contenedor móvil, integración con Android/iOS y plugins nativos |
| Capacitor Geolocation | Permisos y lectura de la ubicación del dispositivo |
| Capacitor Browser | Apertura del enlace de WhatsApp en el navegador del sistema |
| Leaflet 1.9 | Mapa móvil interactivo y marcador fijo de selección |
| OpenStreetMap | Teselas raster y datos cartográficos; requiere conexión de red |
| lucide-react | Iconos de la interfaz |
| Android Studio + Gradle | Proyecto Android, compilación e instalación de la beta |
| Xcode | Compilación y firma de iOS (requiere macOS) |

## Requisitos para desarrolladores

- Node.js LTS y npm.
- Android Studio, Android SDK y JDK incluido en Android Studio para compilar Android.
- Un emulador o teléfono Android para ejecutar la app. En un teléfono, habilita depuración USB.
- Para compilar iOS: Mac con Xcode instalado. Xcode no está disponible en Windows.

## Ejecutar localmente

Desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

Vite muestra la dirección local para abrir la versión web en el navegador.

## Abrir y ejecutar Android en Android Studio

1. Instala dependencias y genera los archivos web:

   ```sh
   npm ci
   npm run build
   npx cap sync android
   ```

2. En Android Studio elige **Open** y selecciona la carpeta `android/`.
3. Espera la sincronización de Gradle. Selecciona el emulador o dispositivo y pulsa **Run**.

También se puede compilar desde la raíz:

```sh
npm run build
npx cap sync android
cd android
gradlew.bat assembleDebug       # Windows
./gradlew assembleDebug         # macOS/Linux
```

El APK de depuración queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Para instalarlo en un Android conectado con ADB:

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Cambios web y sincronización nativa

Después de cambiar React, CSS, datos o imágenes, vuelve a generar `dist/` y sincroniza los recursos con Capacitor:

```sh
npm run build
npx cap sync android
```

Abre Android Studio y ejecuta **Run**. Si Android Studio estaba abierto durante la sincronización, deja que Gradle vuelva a sincronizar el proyecto.

## iOS

La dependencia de Capacitor iOS está declarada, pero el directorio `ios/` se genera en macOS con Xcode instalado:

```sh
npm ci
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Abre el workspace resultante en Xcode, configura el equipo de firma y ejecuta en simulador o dispositivo. La app solicita ubicación solo al entrar al selector y la persona puede denegarla; también se puede mover el mapa y escribir la dirección manualmente.

## Flujo del pedido

```mermaid
flowchart TD
  A[Menú local: public/menu.json] --> B[Filtrar, buscar o abrir plato]
  B --> C[Seleccionar acompañante]
  C --> D[Agregar al carrito: localStorage]
  D --> E[Completar nombre, teléfono y nota]
  E --> F[Elegir dirección: mapa o texto]
  F --> G[Armar resumen y enlace WhatsApp]
  G --> H[El equipo confirma pedido, disponibilidad y entrega]
```

## Mapa y ubicación

El selector usa Leaflet con teselas raster públicas de OpenStreetMap, atribuidas en el propio mapa. El teléfono necesita internet para descargar el mapa; el GPS puede funcionar incluso si las teselas no cargan. El marcador queda fijo en el centro y se actualizan las coordenadas al mover el mapa. El botón de ubicación pide permiso nativo mediante Capacitor Geolocation y centra el mapa en la posición actual. También se exige introducir calle, número y sector; la referencia adicional es opcional.

La app declara `INTERNET`, `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION` en el manifiesto Android. En Android la app no fuerza el permiso antes de que el usuario use el selector. No se manda la dirección escrita al proveedor de mapas. Las condiciones de servicio de OpenStreetMap pueden cambiar; para tráfico de producción hay que revisar su política de teselas y contratar/configurar un proveedor de mapas con capacidad adecuada.

## Datos y configuración a revisar

- `public/menu.json`: catálogo, categorías, precio, inventario, variantes, etiquetas y referencias de imágenes.
- `public/images/`: logo, galería y fotos locales de platos.
- `src/App.tsx`: número de WhatsApp actualmente usado por los enlaces (`18092686629`). Confirma que sea el número oficial antes de distribuir la app.
- `capacitor.config.ts`: `appId` (`com.easymealrd.app`), nombre y comportamiento por plataforma.
- `android/app/src/main/AndroidManifest.xml`: permisos Android.

Los detalles de la arquitectura y la guía de archivos están en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) y [`docs/GUIA_DEL_CODIGO.md`](docs/GUIA_DEL_CODIGO.md). La guía para sesión GitHub, creación del repositorio privado y `git push` está en [`docs/GIT_Y_GITHUB.md`](docs/GIT_Y_GITHUB.md).

## Estado y límites de esta beta

- Menú y fotos son una instantánea local; no hay sincronización en tiempo real con el sitio.
- Favoritos son memoria de sesión. Carrito y ubicación se guardan en `localStorage` del dispositivo.
- El carrito permite agregar platos repetidos; el precio total es el subtotal, sin tarifa de entrega.
- El pedido se prepara como mensaje de WhatsApp y el equipo lo confirma manualmente.
- No hay backend, cuentas, pagos, notificaciones push ni panel de administración.
- Las teselas del mapa requieren red y el GPS requiere permiso y servicios de ubicación habilitados.

## Privacidad y secretos

No guardes contraseñas, tokens de GitHub, llaves privadas de firma ni credenciales en el repositorio. La sesión GitHub vive en Git Credential Manager/`gh`, fuera del código. El archivo Android `local.properties`, claves de firma y salidas de compilación están excluidos por `.gitignore`. Antes de un release público, revisa privacidad, licencias de las imágenes, permisos y credenciales de distribución.
