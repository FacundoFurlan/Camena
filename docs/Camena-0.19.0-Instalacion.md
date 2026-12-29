# Camena 0.19.0 · Editoriales y recepción literaria

**Español** · [English](Camena-0.19.0-Installation.md) · [README](../README.md)

Plugin de escritorio para Obsidian. El ZIP se instala sin compilar.

## Actualizar desde la v0.18.0

1. Esperá a que termine el guardado, cerrá Obsidian y dejá que finalice la sincronización.
2. Guardá una copia de `.obsidian/plugins/camena/` fuera de la bóveda. Confirmá que contenga `data.json`.
3. Extraé el ZIP en una carpeta temporal. Reemplazá únicamente `main.js`, `manifest.json` y `styles.css` en la carpeta del plugin. Conservá `data.json` y las copias anteriores. Actualizá un equipo por vez.
4. Antes de pasar del formato 31 al 32, Camena crea y verifica una copia exacta llamada `data-v0.18.0.backup.json`. Si ya existe una copia diferente, añade una marca de tiempo. Si la verificación falla, detiene la migración.
5. Al volver a abrir, revisá tu obra, saldo, biblioteca, inventario, logros, diario, rival, estadísticas, modo concentración y sesión. Las sesiones se recuperan en pausa. Para volver a la versión anterior, cerrá Obsidian, guardá el progreso nuevo aparte y restaurá la carpeta anterior completa.

Para una instalación nueva, copiá la carpeta camena del ZIP en `.obsidian/plugins/` y activala en Plugins de la comunidad.

## Biblioteca y recepción literaria

Abrí **Biblioteca** y elegí un libro. El símbolo al pie de la portada identifica a una de 16 editoriales ficticias. En la ficha aparecen su nombre, la recepción, la puntuación sobre cinco, las valoraciones, las ventas, las ediciones y hasta cuatro reseñas destacadas. Podés abrir la cápsula si la obra tiene una.

Camena usa la semilla de portada y el rango al publicar para asignar un sello estable. El título profesional aumenta la difusión inicial y la probabilidad de acceder a editoriales prestigiosas. Un ascenso puede reavivar las ventas de obras antiguas. La extensión influye moderadamente en la difusión y nunca en las estrellas. Cada 5.000 ejemplares se suma una edición.

La simulación es local. Se recalcula con los días completos transcurridos desde la publicación, incluso si Obsidian estuvo cerrado. La ficha se actualiza al volver a abrirla. Las reseñas se eligen de un repertorio ficticio en español e inglés. El sistema no analiza tus escritos ni envía datos. La recepción queda fuera de las estadísticas de escritura.

Las publicaciones anteriores usan su fecha original y el rango inicial como referencia porque el formato anterior no siempre guardaba el rango de lanzamiento. Los libros sin fecha mantienen una recepción inicial, sin atribuirles una antigüedad inventada. Los libros conservan sus títulos, fechas, regalías y cápsulas.

## Logros y economía

Las regalías siguen dependiendo de la extensión. Las ventas, estrellas y ediciones no pagan monedas. Hay dos premios únicos dentro del sistema de logros.

| Logro | Requisito | Monedas |
| --- | --- | ---: |
| De mano en mano | 10.000 ejemplares entre los libros de la biblioteca | 500 |
| Favorita del público | Una obra con 100 valoraciones o más y al menos 4,5 estrellas | 800 |

Camena comprueba los hitos al abrir Biblioteca o Logros y en la primera escritura del día. El progreso registra el máximo alcanzado. Al reiniciar los logros cuentan las nuevas publicaciones y se conservan los premios cobrados para evitar duplicados. El porcentaje general puede bajar al pasar de 70 a 72 objetivos.

## Prueba rápida de la v0.19.0

1. Revisá el saldo y las regalías y abrí una obra anterior. Comprobá el sello y la ficha. Si se desbloquea un logro, revisá el pago en el trofeo.
2. Publicá una obra y abrí su cápsula desde la ficha. Volvé a la biblioteca y comprobá los datos de la obra.
3. Cerrá y reabrí Obsidian. El sello y las reseñas deben mantenerse. En los días siguientes, volvé a abrir la ficha para ver cómo cambia la recepción.

