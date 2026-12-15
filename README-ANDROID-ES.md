# Sell the Anime Figures — preparación para Android

Este proyecto contiene el código fuente recibido y la configuración inicial para empaquetarlo como aplicación Android con Capacitor.

## Importante

Este ZIP todavía **no es un APK**. En el entorno donde se preparó no hay acceso a npm para descargar dependencias ni está instalado el Android SDK/Gradle, por lo que no fue posible compilar ni probar una APK. El proyecto original tampoco incluía `package.json`, `index.html` ni configuración de empaquetado; se añadieron aquí.

## Cómo generar el APK

Requisitos: Node.js 20+, Android Studio y Android SDK.

1. Descomprime este ZIP en un ordenador.
2. Abre una terminal dentro de la carpeta del proyecto.
3. Ejecuta `npm install`.
4. Ejecuta `npm run build`.
5. Ejecuta `npx cap add android` (solo la primera vez).
6. Ejecuta `npx cap sync android`.
7. Ejecuta `npx cap open android`.
8. En Android Studio espera la sincronización de Gradle y selecciona **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
9. Android Studio generará el APK de depuración dentro de `android/app/build/outputs/apk/debug/`.

## Notas

- El código tiene entrada táctil y usa APIs del navegador; el empaquetado con WebView es el enfoque inicial.
- Las funciones de multijugador que dependen del SDK/servicios del entorno original pueden no funcionar fuera de ese entorno. La modalidad local debe probarse en dispositivo.
- Algunas pistas de música están referenciadas mediante URLs externas, por lo que requieren conexión a Internet.
- La APK no se ha compilado ni probado; revisa errores de TypeScript/Gradle y prueba el juego en tu dispositivo antes de distribuirlo.
