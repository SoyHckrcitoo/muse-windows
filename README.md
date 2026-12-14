# Muse para Windows (no oficial)

App de escritorio portable para Windows con una pestaña por IA:
**Muse · ChatGPT · Gemini · Claude · Grok · Copilot · Perplexity · DeepSeek**.

Cada pestaña tiene su sesión persistente separada: inicias sesión una vez
en cada servicio con tu propia cuenta y la app lo recuerda, igual que el
navegador. No guarda contraseñas ni cambia de cuenta.

> Proyecto no oficial, sin afiliación con Meta, OpenAI, Google, Anthropic,
> xAI, Microsoft, Perplexity ni DeepSeek.

## Descargar

La última versión está en la pestaña **Releases** de este repositorio
y en la web del proyecto. Es un único `.exe` portable: doble clic y listo.

Windows puede mostrar el aviso de SmartScreen porque el ejecutable no
está firmado: **Más información → Ejecutar de todas formas**.

## Atajos

| Atajo | Acción |
| --- | --- |
| `Ctrl+1` … `Ctrl+8` | Cambiar de IA |
| `Ctrl+Tab` | Siguiente pestaña |
| `Ctrl+R` | Recargar pestaña |
| `Ctrl+H` | Inicio de la pestaña |
| `Ctrl+Q` | Salir |

Cerrar la ventana la minimiza a la bandeja del sistema.

## Desarrollo

```bash
npm install
npm start          # ejecutar en local
npm run build:win  # compilar el .exe portable para Windows
```

La web de descarga vive en `site/` (un solo HTML, sin dependencias) y se
publica en Render con el blueprint `render.yaml`. Al subir una etiqueta
`vX.Y.Z`, GitHub Actions compila el ejecutable y crea la Release; la web
enlaza siempre a la última.

Hecho por [SoyHckrcitoo](https://www.youtube.com/@SoyHckrcitoo).
