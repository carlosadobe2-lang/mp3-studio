# MP3 Studio

Aplicación web para convertir archivos de audio y video propios o autorizados a MP3. La interfaz estática se publica en GitHub Pages y el backend opcional usa FFmpeg para admitir más formatos.

## Uso
1. Abre la web de MP3 Studio.
2. Selecciona tu archivo de audio/video.
3. Elige 128, 192, 256 o 320 kbps y el nombre de salida.
4. Usa la conversión del navegador o configura la URL del backend y elige Convertir con servidor.

## Backend FFmpeg (Render)
- El servicio se puede desplegar desde este repositorio usando el Blueprint de Render (archivo render.yaml).
- En Render, crea un New Blueprint Instance y selecciona este repositorio.
- El servicio tendrá una URL similar a https://mp3-studio-api.onrender.com.
- Copia esa URL en el campo Servidor de conversión de la página.
- Límite inicial: 500 MB por archivo. El plan gratuito puede suspender el servicio por inactividad y tiene recursos/tiempos limitados.
- Para producción, cambia ALLOWED_ORIGINS a la URL exacta de GitHub Pages.

## YouTube
YouTube no ofrece una API oficial para descargar el audio de cualquier video mediante su URL. MP3 Studio no extrae ni elude restricciones de YouTube. Para convertir tus propios videos, descárgalos desde YouTube Studio o Google Takeout y súbelos a MP3 Studio. Usa únicamente material propio o con autorización.

## Privacidad
- La conversión local se realiza en el navegador.
- La conversión con servidor sube temporalmente el archivo al backend para procesarlo con FFmpeg; los temporales se eliminan al terminar la respuesta.
- No se conserva una biblioteca de archivos ni se requiere una cuenta.
