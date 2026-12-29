# Camena

**Español** · [English](README.en.md)

**Una compañera de escritura para Obsidian** · v0.19.0 · Escritorio · Español e inglés

Mientras escribís en tus notas, Camena escribe sus propios libros. Cada palabra que sumás la acerca a una publicación. Con el tiempo, su escritorio se llena de objetos que elegiste y su biblioteca conserva un recuerdo de cómo trabajaban juntos cuando terminó cada obra.

<p align="center">
  <img src="docs/capturas/panel.png" width="285" alt="Panel de Camena con el estudio, el título profesional y el progreso de la obra">
  <img src="docs/capturas/concentracion.png" width="430" alt="El mismo estudio en modo concentración, con la ilustración y el contador">
</p>

[Instalación](#instalación) · [Proyectos](#proyectos-y-conteo) · [Sesiones](#sesiones-de-escritura) · [Inspiración](#inspiración) · [Desafíos](#desafíos) · [Tienda](#tienda-e-inventario) · [Biblioteca](#biblioteca-y-editoriales) · [Carrera](#carrera-y-logros) · [Diario](#diario-y-cápsulas-del-tiempo) · [Rivalidad](#rivalidad-literaria) · [Estadísticas](#estadísticas-y-hallazgos) · [Ajustes](#ajustes-y-accesibilidad) · [Privacidad](#privacidad-y-guardado) · [Licencia](#licencia)

## Instalación

Necesitás **Obsidian de escritorio 1.5.0 o posterior**. El plugin se instala sin compilar.

1. Descargá este repositorio desde **Code → Download ZIP**, extraelo y cerrá Obsidian.
2. Dentro de tu bóveda, abrí `.obsidian/plugins/`. Si no ves `.obsidian`, activá la visualización de archivos ocultos en tu explorador.
3. Copiá la carpeta interior [`camena/`](camena/). El archivo de manifiesto tiene que quedar en `.obsidian/plugins/camena/manifest.json`.
4. Volvé a abrir Obsidian y activá **Camena** en **Ajustes → Plugins de la comunidad**.

> **Si ya tenés una partida**, cerrá Obsidian y respaldá la carpeta del plugin fuera de la bóveda. Reemplazá únicamente `main.js`, `manifest.json` y `styles.css`. Conservá `data.json` y las copias de seguridad. [Guía de actualización desde la v0.18.0](docs/Camena-0.19.0-Instalacion.md).

**Para probarlo en un minuto**, abrí una nota Markdown y escribí una frase a mano. Mirá cómo avanza el contador y dejá de escribir durante tres segundos para ver cuándo se detienen las monedas. Si no encontrás el panel, buscá **Camena** en la paleta de comandos de Obsidian y elegí **Enfocar el panel**.

## Proyectos y conteo

Al empezar, podés darle un nombre a tu escriba o conservar **Camena**. En **Proyectos**, elegí una de cinco propuestas o escribí tu propio título y una meta de entre 1 y 9.999.999 palabras. El botón **Otros títulos** renueva las sugerencias sin borrar tu borrador. Hay 240 títulos en diez géneros, disponibles en ambos idiomas.

El proyecto es compartido por las notas de la bóveda. Podés pasar de una escena a tus apuntes, minimizar el panel y seguir sumando. Camena cuenta los cambios de escritura en el editor Markdown activo. Abrir una nota existente, pegar un párrafo, mover el cursor o deshacer un pegado no suma palabras.

| Elegí una obra | Seguí el progreso |
| --- | --- |
| ![Propuestas por género, título propio y objetivo de palabras](docs/capturas/proyectos.png) | ![Contador de la obra y objetivo independiente de la sesión](docs/capturas/sesion.png) |

Al alcanzar la meta, Camena publica el libro. Con **Pasar palabras excedentes al próximo proyecto** activado, si estás en 498/500 y escribís cinco palabras, la siguiente obra empieza con tres. Podés desactivarlo en el engranaje.

### Monedas y regalías

Empezás con **1 moneda por segundo activo**. Cada inserción admitida mantiene el ingreso activo durante tres segundos. Los intervalos superpuestos cuentan una sola vez. Al dejar de escribir o cerrar Obsidian, el saldo deja de crecer.

| Proyecto | Palabras | Regalías que suma por segundo activo |
| --- | ---: | ---: |
| Microrrelato | 500 | +0,1 |
| Cuento | 2.500 | +0,6 |
| Relato largo | 10.000 | +3 |
| Novela corta | 25.000 | +9 |
| Novela | 80.000 | +35 |

Las metas personalizadas también cuentan. Cada bloque de 500 palabras publicadas aporta +0,1 por segundo, con un adicional según la extensión de la obra. Las fracciones de bloque se acumulan para la próxima publicación. El saldo se muestra en monedas enteras.

## Sesiones de escritura

Abrí el **cronómetro** o buscá **Camena → Sesión de escritura**. Podés proponerte escribir 300 palabras hoy aunque Camena esté trabajando en una novela de 80.000. La sesión tiene su propia meta y puede continuar al cambiar de proyecto.

| Modo | Cuándo termina |
| --- | --- |
| Palabras | Alcanzás la cantidad elegida. |
| Tiempo | Se agotan los minutos disponibles. |
| Palabras con plazo | Completás la meta o se acaba el tiempo. |
| Libre | Elegís finalizar. |
| Pomodoro | Terminás el último bloque de trabajo. Por defecto son cuatro bloques de 25 minutos con descansos de cinco. |

| Configuración de Pomodoro | Informe de cierre |
| --- | --- |
| ![Controles de duración, descanso y cantidad de bloques](docs/capturas/pomodoro.png) | ![Palabras, tiempo activo, pausas, velocidad e inspiración máxima](docs/capturas/informe.png) |

Desde la franja de sesión podés pausar, reanudar, finalizar o saltar un descanso. Si cerrás Obsidian, la sesión se recupera en pausa. Se conserva la sesión en curso o el último informe, incluso si el historial estadístico está apagado.

### Modo concentración

Pulsá las **cuatro esquinas** del panel. Podés dejar solo la escena, mostrar siempre el contador de la obra o darle prioridad al de la sesión. Ajustá la opacidad entre el 25 % y el 100 %. Las celebraciones se silencian mientras trabajás.

| Durante la escritura | Al mostrar los controles |
| --- | --- |
| ![Escena reducida con la meta de palabras](docs/capturas/concentracion.png) | ![Controles para salir, abrir la sesión o cambiar los ajustes](docs/capturas/controles.png) |

Pasá el puntero por la escena o ejecutá **Enfocar el panel** para recuperar los controles. Al salir vuelve la disposición anterior.

## Inspiración

Camena estima la continuidad de la escritura a partir del tiempo activo. Pasá el puntero sobre el estudio para consultar el estado. A medida que avanzás, el instrumento de escritura muestra trazos, destellos o pulsos propios.

| Preparándose | En concentración | Con inspiración | En racha | En flujo | Inspiración absoluta |
| --- | --- | --- | --- | --- | --- |
| Inicio | 2 min | 5 min | 10 min | 20 min | 30 min |

Los tiempos corresponden a una sesión sin descensos. Tenés **90 segundos para pensar o corregir** antes de perder el primer nivel. Después bajás un nivel por minuto. Diez minutos sin escribir cierran el registro de continuidad. Esta tolerancia no prolonga los ingresos ni cambia el cronómetro de una sesión manual.

<details>
<summary>Ver los efectos de los instrumentos y el tiempo por estado</summary>

![Comparación de los efectos de inspiración en papel, pantallas y otros instrumentos](docs/capturas/efectos.png)

![Tiempo activo y pausas desglosados por estado de inspiración](docs/capturas/tiempos.png)

</details>

## Desafíos

La **diana** abre los objetivos de producción, inspiración y superación. Las flechas reemplazan un objetivo pendiente y conservan el avance que corresponda. El punto dorado avisa cuando hay premios disponibles. **Cobrar** transfiere las monedas pendientes una sola vez.

| Período | Objetivos | Reemplazos | Renovación local | Premio por objetivo |
| --- | ---: | ---: | --- | ---: |
| Diario | 3 | 3 | Medianoche | 35–95 monedas |
| Semanal | 5 | 5 | Lunes a medianoche | 105–285 monedas |

| Diario | Semanal |
| --- | --- |
| ![Desafíos del día con barras de progreso y premios por cobrar](docs/capturas/diarios.png) | ![Objetivos y reemplazos disponibles para la semana](docs/capturas/semanales.png) |

En **Referencia diaria** podés elegir entre 100 y 20.000 palabras. El valor inicial es 500. Con historial suficiente, Camena usa la mediana de tus días de escritura recientes para adaptar la dificultad.

## Tienda e inventario

Probá un artículo en la escena antes de comprarlo. El botón de dos columnas alterna entre la vista previa y tu equipo actual. Buscá por nombre o categoría, ordená por precio, filtrá por saldo y marcá favoritos con la estrella. En **Inventario** podés volver a equipar lo que ya compraste.

![Vista previa de un peinado en el estudio antes de comprarlo](docs/capturas/tienda.png)

- **Personaje.** Cambiá de género, combiná peinados compartidos, tintes, ropa por capas y anteojos. Algunos diseños incluyen luces, accesorios y efectos animados.
- **Estudio.** Combiná habitación, biblioteca, escritorio, silla, iluminación, mascotas y adornos. Podés escribir con lápiz, pluma, máquina, tableta o instrumentos mágicos y futuristas.
- **Estudios completos.** Los once conjuntos incluyen su biblioteca. Solo pagás las piezas que te faltan. Comprar una habitación por separado no desbloquea el conjunto.

<details>
<summary>Explorar los once estudios, el vestuario, los peinados y el inventario</summary>

![Los once estudios completos y sus combinaciones de mobiliario](docs/capturas/estudios.png)

![Prendas dibujadas delante y detrás del cuerpo](docs/capturas/vestuario.png)

![Ejemplos de cortes contemporáneos y detalles tecnológicos](docs/capturas/peinados.png)

| Favoritos | Inventario |
| --- | --- |
| ![Selección de estudios favoritos](docs/capturas/favoritos.png) | ![Conjunto disponible para equipar desde el inventario](docs/capturas/inventario.png) |

</details>

## Biblioteca y editoriales

Cada libro tiene una portada y un sello. Buscá por título, ordená por fecha, extensión o nombre y elegí una biblioteca desbloqueada o dejá que combine con la habitación.

![Biblioteca con cuatro libros, buscador, selector de estilo y regalías](docs/Camena-0.19.0-Biblioteca.png)

Al abrir una obra vas a encontrar su fecha, extensión, regalías, editorial, estrellas, valoraciones, ejemplares vendidos, ediciones y reseñas. Si eliminás un libro, podés **conservar o retirar sus regalías**. Eliminarlo también borra su cápsula.

| Al publicar | Tras 210 días simulados |
| --- | --- |
| ![El jardín de los ausentes con 118 ventas y una edición](docs/Camena-0.19.0-Ficha.png) | ![El mismo libro con 9.774 ejemplares, dos ediciones y nuevas reseñas](docs/Camena-0.19.0-Lectores.png) |

El sello se asigna entre **16 editoriales ficticias**. El título profesional influye en la difusión inicial y en la posibilidad de publicar con un sello prestigioso. Un ascenso puede devolverles lectores a libros anteriores. La extensión influye moderadamente en las ventas y nunca en las estrellas.

La recepción evoluciona con los días transcurridos, incluso con Obsidian cerrado. Cada 5.000 ejemplares aparece una nueva edición. Las ventas no generan monedas. Las reseñas se seleccionan localmente de un repertorio ficticio y no evalúan el texto de tus notas.

## Carrera y logros

El **trofeo** abre el resumen de carrera. Pulsá el título bajo el nombre de Camena para ver los **12 rangos**, desde Novata hasta Escritora legendaria. Cada ascenso combina logros únicos y palabras publicadas. En Trayectoria podés consultar ambos requisitos y equipar los cosméticos exclusivos que desbloqueaste.

| Trayectoria | Ascenso | Logros |
| --- | --- | --- |
| ![Rangos, requisitos y recompensas de carrera](docs/capturas/trayectoria.png) | ![Celebración al alcanzar Promesa literaria](docs/capturas/ascenso.png) | ![Logro De mano en mano y premio cobrado](docs/capturas/logros.png) |

Hay **72 logros en 16 categorías**. Podés buscar por requisito, filtrar los más cercanos o fijar hasta tres. El punto dorado del trofeo indica novedades sin interrumpir la escritura.

- **De mano en mano** otorga 500 monedas por 10.000 ejemplares vendidos entre los libros de la biblioteca.
- **Favorita del público** otorga 800 monedas por una obra con al menos 100 valoraciones y 4,5 estrellas.

Reiniciar el recorrido de logros conserva los títulos, los cosméticos y las monedas. Los premios ya cobrados no se pagan de nuevo.

## Diario y cápsulas del tiempo

Abrí el **cuaderno** o pulsá una frase del panel. El diario conserva los comentarios de Camena sobre encuentros, compras, publicaciones, ascensos, desafíos, inspiración y regresos. Podés combinar búsquedas por texto, firma, fecha y acontecimiento.

| Archivo de comentarios | Recuerdo de una publicación |
| --- | --- |
| ![Diario con filtros y comentarios ordenados por fecha](docs/capturas/diario.png) | ![Aniversario de una obra en Cápsulas del tiempo](docs/capturas/aniversario.png) |

Desde **Diario → Cápsulas del tiempo** o la ficha de un libro, alterná entre **Al publicar** y **Hoy**. La comparación conserva la firma, el rango, el aspecto y el estudio originales sin cambiar el equipo actual.

| Al publicar | Hoy |
| --- | --- |
| ![Camena en el estudio nocturno que tenía al publicar](docs/capturas/capsula.png) | ![La misma obra con el aspecto actual de la escritora y su habitación](docs/capturas/hoy.png) |

Camena recuerda los 30 días, los 100 días y los aniversarios anuales. Las escenas se guardan desde la v0.18.0. Borrar una cápsula conserva el libro y las regalías. **Borrar todo el diario también elimina las cápsulas.**

## Rivalidad literaria

La rivalidad es opcional y empieza desactivada. Elegí nombre, apariencia, personalidad y ritmo. Tu rival empieza con un estudio sencillo y una primera meta de 500 palabras. Con las publicaciones gana reconocimiento, equipa su estudio y construye su propia biblioteca.

| Estudio del rival | Correspondencia |
| --- | --- |
| ![Estudio, estado y manuscrito del rival](docs/capturas/rival.png) | ![Pregunta diaria y respuesta del rival](docs/capturas/cartas.png) |

Podés hacerle una pregunta por día local, consultar [sus publicaciones](docs/capturas/rival-libros.png) o pausar la simulación. Los días en pausa se omiten al reanudar. Su actividad queda separada de tus estadísticas, ingresos, desafíos y logros.

## Estadísticas y hallazgos

El historial empieza **desactivado** en una instalación nueva. Para registrar tus hábitos, abrí **Estadísticas** desde el gráfico de barras y activá el historial. Podés consultar un día, mes o año y cambiar de pestaña sin perder el período elegido.

| Resumen | Hábitos |
| --- | --- |
| ![Totales y comparación con el período anterior](docs/capturas/resumen.png) | ![Racha, franjas horarias y mapa de actividad](docs/capturas/habitos.png) |

| Pestaña | Qué podés consultar |
| --- | --- |
| Resumen | Palabras, días activos, mejor día y comparación con el período anterior. |
| [Producción](docs/capturas/produccion.png) | Palabras por hora, día o mes, tabla de valores y detalle de sesiones. |
| Hábitos | Hora pico, racha actual, récord y distribución por día y franja horaria. |
| [Inspiración](docs/capturas/tiempos.png) | Tiempo en cada estado, pausas, subidas, descensos y recuperación. |
| [Desafíos](docs/capturas/stats-desafios.png) | Objetivos completados, reemplazos, tiempo de resolución y premios. |
| [Hallazgos](docs/capturas/hallazgos.png) | Comparaciones entre horarios y días con el método y la muestra a la vista. |

<details>
<summary>Cómo interpretar un hallazgo y consultar los datos</summary>

Camena compara las palabras por sesión de la noche con las de otros horarios, la velocidad de la mañana con el resto del día y los minutos activos del fin de semana con los días hábiles. Podés consultar el período elegido o una ventana de 28 días.

Cada grupo necesita al menos seis sesiones completas en cuatro fechas distintas, con una extensión de siete días como mínimo. La comparación usa medianas. Si faltan observaciones, Camena indica qué datos necesita. Una diferencia entre horarios describe tus registros y no demuestra qué la causó.

![Explicación del método, grupos comparados y tamaño de la muestra](docs/capturas/metodo.png)

[Consultar un ejemplo de los datos de las sesiones](docs/capturas/datos.png)

</details>

## Ajustes y accesibilidad

Desde el **engranaje** podés cambiar el nombre, idioma, posición y tamaño del panel, el color de navegación, la legibilidad y el movimiento. Hay controles independientes para los efectos del personaje, el entorno y los avisos de ascenso.

| Color de navegación | Concentración | Movimiento |
| --- | --- | --- |
| ![Selector de color y muestra de la opción activa](docs/capturas/color.png) | ![Preferencias de contador y opacidad](docs/capturas/ajustes.png) | ![Opciones de animación del personaje y el estudio](docs/capturas/movimiento.png) |

En la paleta de comandos de Obsidian, buscá **Camena**. Podés asignar atajos a **Enfocar el panel**, **Anunciar progreso**, **Minimizar o expandir el panel** y **Alternar modo concentración**. Usá Tab y Mayús + Tab para recorrer los controles, Enter o Espacio para activarlos y Escape para cerrar una ventana. **Volver al editor** devuelve el foco a la nota.

## Privacidad y guardado

El conteo se hace localmente a partir de los cambios del editor enfocado y su contexto inmediato. Camena no captura el teclado global ni guarda el texto de las notas, sus rutas o una secuencia de pulsaciones. El nombre del personaje, los títulos de las obras, las preferencias y el progreso sí forman parte de la partida.

| Archivo en `.obsidian/plugins/camena/` | Contenido |
| --- | --- |
| `data.json` | Partida activa. |
| `data-v…backup.json` | Respaldo de una versión anterior, verificado antes de migrar. |
| `data-recovery.json` | Copia rotativa para recuperación. |
| `data-local-….json` | Copia local que Camena intenta conservar si detecta un conflicto. |

Si sincronizás la bóveda, esperá a que termine la sincronización antes de abrirla en otro equipo. Ante un error de escritura, revisá espacio y permisos y ejecutá **Reintentar guardado**. Si hubo un conflicto, cerrá Obsidian y conservá ambas copias antes de elegir cuál restaurar.

**Reinicio total** borra la partida activa y devuelve Camena al estado inicial. Requiere confirmación escrita con `ELIMINAR` en español o `DELETE` en inglés. Los respaldos externos y el historial de Git pueden conservar copias anteriores. Para borrar solo las estadísticas, usá **Borrar historial**.

## Licencia

**Copyright © 2026 Facundo Furlan.** Camena se distribuye con una [licencia personalizada de uso no comercial](LICENSE). El código está disponible para su inspección y auditoría.

- **Tus textos son tuyos.** Podés usar Camena gratis para trabajar, publicar y vender lo que escribís, sin pagar regalías ni incluir créditos en tus obras.
- Podés modificar tu instalación privada, proponer mejoras y mostrar Camena en tutoriales o reseñas con crédito al proyecto, incluso si monetizás el contenido.
- Vender el plugin, redistribuir copias o versiones modificadas e incorporar sus recursos en otros productos requiere permiso escrito, salvo las excepciones de la licencia o la ley aplicable.

[Autoría y permisos](COPYRIGHT.md) · [Arte y textos](ASSETS-LICENSE.md) · [Cómo contribuir](CONTRIBUTING.md) · [Componentes de terceros](THIRD-PARTY-NOTICES.md)

## Desarrollo

El código del plugin está en [camena/](camena/) y las pruebas en [tests/](tests/). Para ejecutarlas con Node.js 24, corré `npm install` y después `npm test` en la raíz del repositorio. Las pruebas opcionales de migración con partidas históricas requieren archivos de ensayo externos.

Las capturas y láminas de esta guía provienen de bóvedas de ensayo y de distintas versiones de Camena. Algunas muestran fechas simuladas, precios o disposiciones anteriores. Las funciones descritas corresponden a la v0.19.0.
