# Camena

Camena es una compañera de escritura para Obsidian de escritorio. Cuando escribís, ella avanza en su propia obra. Cada publicación queda en su biblioteca con una portada, un sello editorial y reseñas ficticias.

![Biblioteca de Camena](docs/Camena-0.19.0-Biblioteca.png)

## Instalación manual · v0.19.0

1. Descargá el código y cerrá Obsidian.
2. Copiá la carpeta interior `camena` en `.obsidian/plugins/` dentro de tu bóveda.
3. Abrí Obsidian y activá Camena en los complementos de la comunidad.

**Si ya usás Camena**, hacé una copia de seguridad de la carpeta del plugin. Reemplazá únicamente `main.js`, `styles.css` y `manifest.json`. Conservá `data.json` y tus respaldos.

[Guía de actualización y pruebas](docs/Camena-0.19.0-Instalacion.md)

## Escritura y privacidad

Podés usar sesiones de escritura, modo concentración, desafíos y estadísticas de hábitos. El conteo se procesa localmente en el editor. El guardado incluye datos de progreso y títulos de proyectos. Mantenelo fuera del repositorio.

[Una obra al publicar](docs/Camena-0.19.0-Ficha.png) · [La misma obra tras 210 días simulados](docs/Camena-0.19.0-Lectores.png)

## Desarrollo

El plugin se ejecuta directamente desde `camena/` sin compilación. Para las pruebas, usá Node.js 24 y ejecutá `npm install` y `npm test` desde la raíz. Las pruebas opcionales con guardados históricos requieren archivos de ensayo externos.
