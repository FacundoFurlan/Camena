'use strict';
const {Plugin, Modal, Notice, MarkdownView, PluginSettingTab, setIcon} = require('obsidian');
const {EditorView} = require('@codemirror/view');

// Inspect only editor-identified typing. No key listeners, document cache or raw
// composition strings. Context is bounded even on a long, unbroken paragraph.
const dictionaryScript=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('es',{granularity:'word'}):null;
function countWords(text){
  let n=0;
  // Join internal apostrophes/hyphens and decimal or grouping separators.
  const normalized=text.normalize('NFC')
    .replace(/([\p{L}\p{N}\p{M}])['’ʼ‐‑-](?=[\p{L}\p{N}])/gu,'$1')
    .replace(/(\p{N})[.,\u00a0\u202f](?=\p{N})/gu,'$1');
  for(const match of normalized.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}\u200c\u200d]*/gu)){
    if(segmenter&&dictionaryScript.test(match[0])){
      for(const part of segmenter.segment(match[0]))if(part.isWordLike)n++;
    }else n++;
  }
  return n;
}
function typing(tr){
  return tr.docChanged&&(tr.isUserEvent('input.type')||tr.isUserEvent('input.dictate'));
}
function measure(tr,composing=false,prefixAt=-1){
  let nextPrefix=-1;
  let delta=0,active=false,defer=false;
  if(!typing(tr))return {delta,active};
  const doc=tr.startState.doc;
  tr.changes.iterChanges((a,b,_c,_d,inserted)=>{
    if(inserted.length)active=true;
    // A replacement cannot remove more credit than its inserted text can earn.
    // Only count old text until that upper bound has been reached.
    if(!inserted.length&&!composing)return;
    const text=inserted.toString();
    // A typed prefix touching an existing word becomes a new word only
    // when separated. Retain one numeric boundary per editor, never text.
    if(!composing&&a===b&&!tr.changes.empty&&tr.changes.newLength-doc.length===text.length){
      if(prefixAt===a&&/^\s+$/u.test(text)){delta++;return;}
      if(/^[\p{L}\p{N}\p{M}]+$/u.test(text)&&
         /^[\p{L}\p{N}]/u.test(doc.sliceString(a,Math.min(doc.length,a+2)))&&
         (prefixAt===a||!/[\p{L}\p{M}\p{N}’'-]$/u.test(doc.sliceString(Math.max(0,a-2),a))))nextPrefix=_d;
    }
    const complex=dictionaryScript.test(text);
    if(!composing&&!complex&&!/[\p{L}\p{N}]/u.test(text))return;
    // A dictionary can revise its previous boundary when another glyph arrives.
    // Delay only short, contiguous dictionary input, never retain the glyphs.
    const revisable=complex&&!composing&&text.length<=4&&!/\s/u.test(text);
    defer ||= revisable;
    const left=doc.sliceString(Math.max(0,a-64),a);
    const right=doc.sliceString(b,Math.min(doc.length,b+64));
    const after=countWords(left+text+right);
    let before;
    if(b-a<=1024)before=countWords(left+doc.sliceString(a,b)+right);
    else{
      // Stream large replaced ranges without materializing the original note.
      // Each complete whitespace-delimited chunk can be counted independently.
      let part=left;
      before=0;
      for(let i=a;i<b;i+=1024){
        part+=doc.sliceString(i,Math.min(i+1024,b));
        const cut=Math.max(part.lastIndexOf(' '),part.lastIndexOf('\n'),part.lastIndexOf('\t'));
        if(cut>=0){before+=countWords(part.slice(0,cut));part=part.slice(cut+1);}
        if(before>=after&&!composing)return;
        if(part.length>4096){
          if(!composing&&after<=1)return;
          before+=countWords(part.slice(0,-64));part=part.slice(-64);
        }
      }
      before+=countWords(part+right);
    }
    if(complex||after!==before)nextPrefix=-1;
    delta+=(composing||revisable)?after-before:Math.max(0,after-before);
  });
  return {delta,active,defer,nextPrefix};
}
function addedWords(tr){return Math.max(0,measure(tr).delta);}
// UI dictionaries are independent of persistent IDs, book titles and note text.
const english={
  "Wolf cut": "Wolf cut",
  "Mullet moderno": "Modern mullet",
  "Corte mariposa": "Butterfly cut",
  "Flequillo cortina": "Curtain bangs",
  "French crop": "French crop",
  "Degradado bajo": "Low fade",
  "Shag en capas": "Layered shag",
  "Wolf cut lunar": "Moonlit wolf cut",
  "Long bob solar": "Solar long bob",
  "Mariposa del bosque": "Forest butterfly",
  "Pixie de escarcha": "Frost pixie",
  "Wolf cut de radio": "Radio wolf cut",
  "Long bob de matriz": "Matrix long bob",
  "Mullet de plasma": "Plasma mullet",
  "Bob de rubí": "Ruby bob",
  "Long bob": "Long bob",
  "Color de pelo": "Hair color",
  "Pixie de otoño": "Autumn pixie",
  "Erudita": "Scholar",
  "Trenzas élficas": "Elven braids",
  "Coletas estelares": "Star twins",
  "Princesa de loto": "Lotus princess",
  "Afro solar": "Sun afro",
  "Guardiana del bosque": "Forest guardian",
  "Pintora de Montmartre": "Montmartre painter",
  "Estela de cometa": "Comet trail",
  "Espartano": "Spartan",
  "Erudito del archivo": "Archive scholar",
  "Explorador élfico": "Elven ranger",
  "Tormenta de verano": "Summer storm",
  "Babilonio": "Babylonian",
  "Afro redondo": "Rounded afro",
  "Caballero fénix": "Phoenix knight",
  "Poeta de invierno": "Winter poet",
  "Espadachín de jade": "Jade swordsman",
  "Color original": "Original color",
  "Negro azabache": "Jet black",
  "Avellana": "Hazelnut",
  "Cobre": "Copper",
  "Rubio miel": "Honey blond",
  "Borgoña": "Burgundy",
  "Blanco nieve": "Snow white",
  "Plata": "Silver",
  "Rosa cerezo": "Cherry blossom",
  "Lila": "Lilac",
  "Violeta arcano": "Arcane purple",
  "Azul profundo": "Deep blue",
  "Turquesa": "Turquoise",
  "Verde menta": "Mint green",
  "Verde bosque": "Forest green",
  "Rojo fénix": "Phoenix red",
  "Fucsia eléctrico": "Electric pink",

  "Bob geométrico": "Geometric bob",
  "Trenza corona": "Crown braid",
  "Rizos nube": "Cloud curls",
  "Ondas de época": "Vintage waves",
  "Bruja lunar": "Lunar witch",
  "Asimétrico neón": "Neon asymmetry",
  "Corte angular": "Angular fade",
  "Trenzas pegadas": "Cornrows",
  "Afro alto": "High afro",
  "Copete retro": "Retro pompadour",
  "Mago errante": "Wandering mage",
  "Cresta lateral": "Side crest",

  "Pared":"Wall",
  "Ventana":"Window",
  "Suelo":"Floor",
  "Invernadero de lluvia":"Rain garden",
  "Archivo de Alejandría":"Alexandria archives",
  "Taller de copista":"Copyist’s workshop",
  "Torre de alquimia":"Alchemy tower",
  "Redacción nocturna":"Night newsroom",
  "Estudio frente al río":"Riverside studio",
  "Observatorio orbital":"Orbital observatory",
  "Mesa de pino":"Pine table",
  "Mesa de cedro":"Cedar table",
  "Atril inclinado":"Sloping desk",
  "Mesa rúnica":"Runic desk",
  "Escritorio de metal":"Steel desk",
  "Mesa regulable":"Standing desk",
  "Consola curva":"Curved console",
  "Lápiz de carpintero y cuaderno":"Carpenter’s pencil and notebook",
  "Estilográfica y carta":"Fountain pen and letter",
  "Cálamo y papiro":"Reed pen and papyrus",
  "Pluma de ganso y códice":"Goose quill and codex",
  "Pluma flotante y grimorio":"Floating quill and grimoire",
  "Máquina de escribir portátil":"Portable typewriter",
  "Notebook":"Laptop",
  "Tableta y lápiz digital":"Tablet and stylus",
  "Teclado luminoso y tinta electrónica":"Glowing keyboard and e-paper",
  "Tetera de hierro":"Cast iron teapot",
  "Parlantes de escritorio":"Desktop speakers",
  "Pared original":"Original wall",
  "Mapa del Mediterráneo":"Mediterranean map",
  "Tapiz del ciervo":"Stag tapestry",
  "Repisa de elixires":"Elixir shelf",
  "Corcho con recortes":"News clippings",
  "Ventana original":"Original window",
  "Helecho de ventana":"Window fern",
  "Farol de papel":"Paper lantern",
  "Prisma solar":"Sun prism",
  "Suelo original":"Original floor",
  "Proyector de estrellas":"Star projector",
  "Canasto de mantas":"Blanket basket",
  "Pila de manuscritos":"Manuscript stack",
  "Lluvia entre hojas":"Rain among leaves",
  "A orillas del Nilo":"On the Nile",
  "La última miniatura":"The last miniature",
  "El gabinete arcano":"Arcane cabinet",
  "Cierre de edición":"Press deadline",
  "Río al amanecer":"River at dawn",
  "Más allá de Saturno":"Beyond Saturn",

  "Logros":"Achievements",
  "Abrir logros":"Open achievements",
  "Mostrar un aviso breve al desbloquear logros":"Show a brief notification when achievements unlock",
  "Escritura activa a tu ritmo actual · ":"Active writing at your current rate · ",
  "Incluye un adicional por extensión de +":"Includes a length bonus of +",
  "Con el traslado desactivado, perderías ":"With carryover off, you would lose ",
  " palabras. Aumentá la meta o activá el traslado.":" words. Increase the goal or enable carryover.",
  "Abajo a la derecha": "Bottom right",
  "Abajo a la izquierda": "Bottom left",
  "Arriba a la derecha": "Top right",
  "Arriba a la izquierda": "Top left",
  "Pequeño": "Small",
  "Normal": "Normal",
  "Grande": "Large",
  "Microrrelato": "Flash fiction",
  "Cuento": "Short story",
  "Relato largo": "Long story",
  "Novela corta": "Novella",
  "Novela": "Novel",
  "La última luz": "The Last Light",
  "El jardín": "The Garden",
  "Los secretos": "The Secrets",
  "El eco": "The Echo",
  "Las cartas": "The Letters",
  "La casa": "The House",
  "El reloj": "The Clock",
  "Una promesa": "A Promise",
  "La canción": "The Song",
  "La sombra": "The Shadow",
  "El faro": "The Lighthouse",
  "El mapa": "The Map",
  "del invierno": "of Winter",
  "de las luciérnagas": "of Fireflies",
  "de ceniza": "of Ash",
  "del bosque azul": "of the Blue Forest",
  "de los ausentes": "of the Missing",
  "de medianoche": "of Midnight",
  "del río": "of the River",
  "de los días perdidos": "of Lost Days",
  " monedas/s": " coins/s",
  "+0,1/s · ": "+0.1/s · ",
  "Obras breves: ": "Short works: ",
  " / 500 para ": " / 500 for ",
  "otro ": "another ",
  "Adornos": "Decor",
  "Sillas": "Chairs",
  "Iluminación": "Lighting",
  "Plantas": "Plants",
  "Mascotas": "Pets",
  "Peinados": "Hairstyles",
  "Rayas marineras": "Sailor stripes",
  "Camisa de lino": "Linen shirt",
  "Franela a cuadros": "Plaid flannel",
  "Buzo de caramelo": "Caramel hoodie",
  "Delantal de taller": "Studio apron",
  "Impermeable de otoño": "Autumn raincoat",
  "Saco de tweed": "Tweed blazer",
  "Gabardina de detective": "Detective trench coat",
  "Kimono de cerezo": "Cherry blossom kimono",
  "Capa del bosque": "Woodland cloak",
  "Encaje victoriano": "Victorian lace",
  "Armadura del alba": "Dawn armor",
  "Chaqueta de pulsos": "Pulse jacket",
  "Manto de fénix": "Phoenix mantle",
  "Capa de constelaciones": "Constellation cloak",
  "Aurora holográfica": "Holographic aurora",
  "Vestuario": "Clothing",
  "Anteojos": "Glasses",
  "Habitaciones": "Rooms",
  "Escritorios": "Desks",
  "Escritura": "Writing tools",
  "Fondo": "Background",
  "Trazo": "Ink",
  "Género": "Gender",
  "Silla sencilla": "Simple chair",
  "Sillón con manta": "Armchair with blanket",
  "Silla de abadía": "Abbey chair",
  "Butaca orbital": "Orbital seat",
  "Luz de la habitación": "Room lighting",
  "Lámpara de vitral": "Stained glass lamp",
  "Candelabro": "Candelabra",
  "Aro de plasma": "Plasma ring",
  "Vegetación original": "Original greenery",
  "Hiedra colgante": "Trailing ivy",
  "Hierbas de jardín": "Garden herbs",
  "Terrario lunar": "Lunar terrarium",
  "Sin mascota": "No pet",
  "Gato dormido": "Sleeping cat",
  "Búho de la torre": "Tower owl",
  "Robot de compañía": "Companion robot",
  "Sin adornos": "No decorations",
  "Taza de café": "Coffee cup",
  "Cristal y café": "Crystal and coffee",
  "Flores de campo": "Wildflowers",
  "Té en porcelana": "Porcelain tea set",
  "Pergamino sellado": "Sealed scroll",
  "Planeta flotante": "Floating planet",
  "Rodete sencillo": "Simple bun",
  "Corte bob": "Bob cut",
  "Cabello corto": "Short hair",
  "Cola de caballo": "Ponytail",
  "Melena lisa": "Straight hair",
  "Cabello ondulado": "Wavy hair",
  "Dos trenzas": "Twin braids",
  "Rodete despeinado": "Messy bun",
  "Melena victoriana": "Victorian curls",
  "Estilo cyberpunk": "Cyberpunk hair",
  "Despeinado": "Tousled hair",
  "Calvo": "Bald",
  "Raya al costado": "Side part",
  "Cabello largo": "Long hair",
  "Rodete samurái": "Samurai bun",
  "Rizado": "Curly hair",
  "Peinado aristocrático": "Aristocratic hair",
  "Cresta cyberpunk": "Cyberpunk mohawk",
  "Básico": "Basic",
  "Bufanda terracota": "Terracotta scarf",
  "Suéter de bosque": "Forest sweater",
  "Capa de viaje": "Travel cloak",
  "Traje de vuelo": "Flight suit",
  "Sin anteojos": "No glasses",
  "Anteojos redondos": "Round glasses",
  "Visor de neón": "Neon visor",
  "Habitación vacía": "Empty room",
  "Buhardilla con libros": "Attic with books",
  "Estudio bajo la luna": "Moonlit study",
  "Biblioteca con chimenea": "Fireside library",
  "Abadía del valle": "Valley abbey",
  "Estación orbital": "Orbital station",
  "Mesa sencilla": "Simple table",
  "Mesa de roble": "Oak table",
  "Escritorio de nogal": "Walnut desk",
  "Atril de roble": "Oak lectern",
  "Escritorio holográfico": "Holographic desk",
  "Lápiz y papel": "Pencil and paper",
  "Pluma de tinta": "Ink pen",
  "Máquina de escribir": "Typewriter",
  "Manuscrito holográfico": "Holographic manuscript",
  "Papel marfil": "Ivory paper",
  "Durazno": "Peach",
  "Salvia": "Sage",
  "Lavanda": "Lavender",
  "Tinta negra": "Black ink",
  "Sepia": "Sepia",
  "Refugio de invierno": "Winter retreat",
  "Scriptorium": "Scriptorium",
  "Órbita de Ío": "Io orbit",
  "Primeros éxitos": "First successes",
  "Tienda": "Shop",
  "Inventario": "Inventory",
  "Equipar": "Equip",
  "Categoría": "Category",
  "Estudios completos": "Complete studios",
  "En uso": "Equipped",
  "El precio incluye solo las piezas que te faltan. Podés comprarlas por separado y mezclar estilos.": "Only missing items are included in the price. You can buy them separately and mix styles.",
  "Cada cambio cuesta 500 monedas. Conservás el peinado, el color y todas tus compras.": "Each switch costs 500 coins. You keep your hairstyle, hair color and purchases.",
  "Todavía no compraste otros artículos de esta categoría.": "You have not bought any other items in this category yet.",
  " piezas · ": " items · ",
  " por comprar": " to buy",
  "Incluido": "Included",
  " monedas": " coins",
  "Equipado actualmente": "Currently equipped",
  "En tu inventario · Sin costo": "In your inventory · Free",
  "Precio: ": "Price: ",
  "Te faltan ": "You need another ",
  "Saldo final: ": "Remaining balance: ",
  "Saldo insuficiente": "Insufficient funds",
  "Confirmar cambio": "Confirm switch",
  "Comprar conjunto por ": "Buy set for ",
  "Comprar y equipar": "Buy and equip",
  "Cambio pendiente de guardar. Revisá los permisos.": "Change pending. Check write permissions.",
  "Pago de ": "Paid ",
  "Equipado": "Equipped",
  "Obra breve": "Short work",
  "Obra personalizada": "Custom work",
  "Sin fecha registrada": "No date recorded",
  "CARRERA LITERARIA": "WRITING CAREER",
  "Biblioteca de ": "Library of ",
  "Obras": "Books",
  "Palabras publicadas": "Published words",
  "Regalías al escribir": "Royalties while writing",
  "Incluye +": "Includes +",
  "/s de obras eliminadas.": "/s from removed books.",
  "Acumulado · ": "Word pool · ",
  " / 500 palabras para +0,1/s": " / 500 words for +0.1/s",
  "Tu biblioteca está vacía. Las próximas publicaciones aparecerán acá.": "Your library is empty. New publications will appear here.",
  "Tu primera obra ya está terminada. Importala desde Proyectos para verla acá.": "Your first book is finished. Import it from Projects to see it here.",
  "Tu primer libro tendrá un lugar acá. Te faltan ": "Your first book will go here. Write ",
  " palabras para terminar «": " more words to finish «",
  "Buscar por título": "Search by title",
  "Orden de los libros": "Sort books",
  "Más recientes": "Newest first",
  "Primeras obras": "Oldest first",
  "Más extensas": "Longest first",
  "Título · A a Z": "Title · A to Z",
  "No hay títulos que coincidan.": "No matching titles.",
  " palabras": " words",
  "Abrir libro ": "Open book ",
  "Anterior": "Previous",
  "Siguiente": "Next",
  "‹  Biblioteca": "‹  Library",
  "OBRA N.º ": "BOOK NO. ",
  "Extensión": "Length",
  "Publicación": "Published",
  "Regalías": "Royalties",
  "Aporte al acumulado": "Counts towards the word pool",
  "✦ Tu obra más extensa hasta ahora.": "✦ Your longest work so far.",
  "Cada 500 palabras publicadas suman +0,1/s.": "Every 500 published words add +0.1/s.",
  "Eliminar libro": "Remove book",
  "¿Eliminar «": "Remove «",
  "» de la biblioteca y del estante? Cambiarán los totales de obras y palabras. Conservás las monedas y el proyecto actual. No se borran notas. Esta acción no se puede deshacer.": "» from the library and shelf? Book and word totals will change. You keep your coins and current project. Notes are untouched. This cannot be undone.",
  "Eliminar también las regalías de este libro (−": "Also remove royalties from this book (−",
  "Este libro no tiene regalías propias. Se conserva el aporte al acumulado.": "This book has no royalties of its own. Its contribution to the word pool is kept.",
  "Ingreso al escribir después de eliminarlo: ": "Writing income after removal: ",
  " moneda/s": " coin/s",
  "Cancelar": "Cancel",
  "Confirmar eliminación": "Confirm removal",
  "Empecemos a escribir": "Let’s start writing",
  "Elegí tu próxima obra": "Choose your next work",
  "Terminaste «": "You finished «",
  "» en la v0.1. Podés publicarla una sola vez sin asignarle una fecha ficticia.": "» in v0.1. Publish it once without assigning a date.",
  "Publicar · ": "Publish · ",
  "Al confirmar se aplicarán ": "Confirm to apply ",
  " palabras ": " words ",
  "del proyecto actual. Se reemplazará su título.": "from your current project. Its title will be replaced.",
  "pendientes. El excedente quedará para otra obra.": "from your reserve. Any excess will carry over.",
  "Cada 500 palabras publicadas suman +0,1/s. Las obras más largas reciben un adicional.": "Every 500 published words add +0.1/s. Longer works earn a bonus.",
  "Nombre del personaje": "Writer’s name",
  "Elegí una propuesta o editá el título y la meta. El nombre y el título se guardan en tu bóveda.": "Choose a suggestion or edit the title and goal. The name and title are saved in your vault.",
  "Título": "Title",
  "Tu propio título": "Your own title",
  "Palabras": "Words",
  "Al publicar · ": "On publication · ",
  "Ingresá una meta de 1 a 9.999.999.": "Enter a goal from 1 to 9,999,999.",
  "Traslado desactivado. No se acumulan palabras nuevas después de la meta.": "Carryover is off. Words beyond the goal will not accumulate.",
  " En reserva: ": " In reserve: ",
  "Al empezar: ": "Starting progress: ",
  " · Se publicará al confirmar. Quedarán ": " · Published on confirmation. Remaining: ",
  " pendientes.": " words.",
  "Empezar a escribir": "Start writing",
  "Confirmar cambio de obra": "Confirm project change",
  "Empezar obra": "Start project",
  "Camena · Proyecto y ajustes": "Camena · Project and settings",
  "Título de la obra": "Project title",
  "Meta de palabras": "Word goal",
  "Obra terminada · Elegí otra en Proyectos": "Finished · Choose another in Projects",
  "Esquina": "Corner",
  "Tamaño del panel": "Panel size",
  "Animaciones": "Animations",
  "Pasar palabras excedentes al próximo proyecto": "Carry extra words over to the next project",
  "Al desactivar, cada nueva obra empieza en cero tras una publicación. Las palabras ya pendientes se reservan hasta reactivar y empezar otra obra.": "When off, new works start at zero after publication. Existing extra words stay in reserve until you turn this on and start another work.",
  " Pendientes: ": " Pending: ",
  "El nombre y el título se guardan en data.json dentro de tu bóveda. Si lo sincronizás, también compartís esos datos.": "Your name and title are saved in data.json inside your vault. Syncing shares them too.",
  "Proyectos": "Projects",
  "Guardar": "Save",
  "Completá el nombre y el título.": "Enter a name and title.",
  "La meta debe ser al menos ": "The goal must be at least ",
  "Editar proyecto y apariencia": "Edit project and appearance",
  "Camena · Progreso de la v": "Camena · Progress from v",
  " importado. Respaldo verificado.": " imported. Backup verified.",
  "Camena se detuvo para proteger la partida. Revisá data.json, los permisos y la versión. Con Obsidian cerrado, guardá una copia de la carpeta y recuperá data-recovery.json o el respaldo de migración si corresponde.": "Camena stopped to protect your progress. Check data.json, permissions and the version. Close Obsidian, copy the folder, then restore data-recovery.json or the migration backup if needed.",
  "Reintentar guardado": "Retry save",
  "Camena · Resolvé el conflicto con Obsidian cerrado.": "Camena · Resolve the conflict with Obsidian closed.",
  "Camena · Guardado verificado.": "Camena · Save verified.",
  "Abrir biblioteca": "Open library",
  "Abrir tienda": "Open shop",
  "Abrir inventario": "Open inventory",
  "Elegir obra": "Choose project",
  "Minimizar o expandir el panel": "Collapse or expand panel",
  "Minimizar": "Collapse",
  "¿Me hacés compañía?": "Keep me company?",
  "Cada palabra que escribís me ayuda a terminar mi obra.": "Every word you write helps me finish my work.",
  "Elegir nombre y obra": "Choose name and project",
  "Usar valores iniciales": "Use defaults",
  "Progreso de la obra": "Project progress",
  "Editar proyecto": "Edit project",
  "Biblioteca": "Library",
  "Ajustes": "Settings",
  "Expandir": "Expand",
  "Importar obra": "Import work",
  "¡Publicada!": "Published!",
  " pendientes": " pending",
  "Nueva obra": "New work",
  "Monedas · ": "Coins · ",
  "Escribiendo": "Writing",
  "En pausa": "Paused",
  "Tasa mientras escribís. Se pausa tras 3 segundos de inactividad.": "Income while writing. Pauses after 3 seconds of inactivity.",
  "Biblioteca · ": "Library · ",
  " obras": " books",
  "Camena en pausa. data.json cambió o no se pudo verificar. Tu partida local quedó en ": "Camena paused. data.json changed or could not be verified. Local progress saved to ",
  ". Cerrá Obsidian y elegí una sola partida según la guía.": ". Close Obsidian and select one save as described in the guide.",
  "Camena en pausa. No se pudo guardar la copia local. Revisá permisos y espacio antes de cerrar y usá el comando Reintentar guardado.": "Camena paused. Local copy failed. Check space and permissions before closing and run Retry save.",
  "Camena no pudo verificar el guardado. Revisá permisos y espacio. Usá el comando Reintentar guardado antes de cerrar.": "Camena could not verify the save. Check permissions and space. Run Retry save before closing.",
  "<0,1 %": "<0.1 %",
  "+0,1/s": "+0.1/s",
  "Índigo": "Indigo",
  "Escritora": "Female writer",
  "Escritor": "Male writer",
  "Disponible": "Available",
  "N.º ": "No. ",
  "Palabras pendientes para la próxima obra": "Extra words for the next project",
  " · ¡Obra terminada!": " · Finished!",
  "Idioma": "Language",
  "Enfocar el panel": "Focus panel",
  "Volver al editor": "Return to editor",
  "Anunciar progreso": "Announce progress",
  "Controles de Camena": "Camena controls",
  "Vista previa": "Preview",
  "Propuestas": "Suggestions",
  "Alta legibilidad": "High contrast",
  "Accesibilidad": "Accessibility"
};
let language='es',locale,decimal,integer;
function setLanguage(value){
  language=value==='en'?'en':'es';
  locale=language==='en'?'en-US':'es-AR';
  decimal=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  integer=new Intl.NumberFormat(locale);
}
setLanguage('es');
const trUI=key=>language==='en'&&Object.hasOwn(english,key)?english[key]:key;
const defaults = {version:1, name:'Camena', title:'La última cerilla', goal:500, words:0,
  corner:'br', size:'normal', mini:false, motion:true};
const corners = {br:'Abajo a la derecha',bl:'Abajo a la izquierda',tr:'Arriba a la derecha',tl:'Arriba a la izquierda'};
const sizes = {small:'Pequeño',normal:'Normal',large:'Grande'};
const valid = (s,n) => typeof s==='string' && s.trim().length && s.length<=n;
const tiers = [
  [500,1000,'Microrrelato'],[2500,6000,'Cuento'],[10000,30000,'Relato largo'],
  [25000,90000,'Novela corta'],[80000,350000,'Novela']
];
const genres=[
  ["Fantasía","Fantasy",[
    ["La aduana de los sueños", "The Dream Customs House"],
    ["Un dragón en la despensa", "A Dragon in the Pantry"],
    ["El rey que aprendió a coser", "The King Who Learned to Sew"],
    ["Se alquila torre con hechizo", "Enchanted Tower for Rent"],
    ["Los ciervos de cobre", "The Copper Stags"],
    ["Siete inviernos bajo tierra", "Seven Winters Underground"],
    ["Cartografía de lo invisible", "Mapping the Invisible"],
    ["El último oficio de las hadas", "The Last Trade of the Fairies"],
    ["Donde anidan las coronas", "Where Crowns Nest"],
    ["Una bruja de agua dulce", "A Freshwater Witch"],
    ["Las campanas de Salmuera", "The Bells of Brine"],
    ["Nadie nace con dos sombras", "Nobody Is Born with Two Shadows"],
    ["La deuda del gigante", "The Giant’s Debt"],
    ["Manual para cruzar espejos", "A Guide to Crossing Mirrors"],
    ["Los alfareros de la luna", "The Potters of the Moon"],
    ["El aprendiz de tormentas", "The Storm Apprentice"],
    ["Una ciudad en el bolsillo", "A City in My Pocket"],
    ["La lengua de las espadas", "The Language of Swords"],
    ["El tribunal de las raíces", "The Court of Roots"],
    ["Pan para los dioses pequeños", "Bread for the Little Gods"],
    ["La montaña que cambia de sitio", "The Mountain That Moves"],
    ["El hilo de la reina roja", "The Red Queen’s Thread"],
    ["Cuando vuelva la magia", "When Magic Comes Back"],
    ["Tinta de basilisco", "Basilisk Ink"]
  ]],
  ["Ciencia ficción","Science fiction",[
    ["La primera lluvia de Marte", "The First Rain on Mars"],
    ["Órbita de cortesía", "Complimentary Orbit"],
    ["Ayer llegó el futuro", "The Future Arrived Yesterday"],
    ["La colonia de los insomnes", "The Sleepless Colony"],
    ["Parentesco artificial", "Artificial Kinship"],
    ["Dos soles por ventana", "Two Suns per Window"],
    ["El archivo de las especies extintas", "The Archive of Extinct Species"],
    ["Náufragos de la señal", "Castaways of the Signal"],
    ["La última abeja mecánica", "The Last Mechanical Bee"],
    ["Gravedad de alquiler", "Gravity for Rent"],
    ["Casete para un androide", "A Mixtape for an Android"],
    ["El planeta de repuesto", "The Spare Planet"],
    ["Mientras la Tierra dormía", "While Earth Slept"],
    ["Frecuencia de regreso", "Homecoming Frequency"],
    ["La hora de los clones", "The Hour of the Clones"],
    ["Un minuto en Europa", "One Minute on Europa"],
    ["La memoria del traje espacial", "The Spacesuit Remembers"],
    ["Protocolo para un primer amanecer", "First Dawn Protocol"],
    ["Saturno en diferido", "Saturn on Tape Delay"],
    ["La estación sin coordenadas", "The Station Without Coordinates"],
    ["Los jueves apagamos el cielo", "On Thursdays We Switch Off the Sky"],
    ["Biografía de un cometa", "Biography of a Comet"],
    ["La embajada del silencio", "The Embassy of Silence"],
    ["Kilómetro cero del universo", "Mile Zero of the Universe"]
  ]],
  ["Misterio","Mystery",[
    ["La coartada del pianista", "The Pianist’s Alibi"],
    ["Una silla de más", "One Chair Too Many"],
    ["El quinto pasajero", "The Fifth Passenger"],
    ["Nadie pidió el desayuno", "Nobody Ordered Breakfast"],
    ["Las llaves del fiscal", "The Prosecutor’s Keys"],
    ["La fotografía sin fecha", "The Undated Photograph"],
    ["Doble fondo", "False Bottom"],
    ["El testigo de la fila ocho", "The Witness in Row Eight"],
    ["Tres llamadas desde el puerto", "Three Calls from the Harbor"],
    ["El expediente de la novia ausente", "The Case of the Missing Bride"],
    ["Una mancha en el inventario", "A Stain on the Inventory"],
    ["La viuda del hombre equivocado", "The Wrong Man’s Widow"],
    ["Los domingos del inspector Lobo", "Inspector Lobo’s Sundays"],
    ["Anoche no hubo trenes", "No Trains Ran Last Night"],
    ["El caso del reloj adelantado", "The Case of the Fast Clock"],
    ["La tinta delató al juez", "The Ink Betrayed the Judge"],
    ["La habitación del fondo", "The Back Room"],
    ["Falta una página", "A Page Is Missing"],
    ["El secreto del nadador", "The Swimmer’s Secret"],
    ["La vecina vio otra cosa", "The Neighbor Saw Something Else"],
    ["Los sobres de la caja fuerte", "The Envelopes in the Safe"],
    ["Muerte en el vivero", "Death at the Plant Nursery"],
    ["El último en firmar", "The Last to Sign"],
    ["Una mentira de nueve letras", "A Nine-Letter Lie"]
  ]],
  ["Terror","Horror",[
    ["Hay dientes en la pared", "There Are Teeth in the Wall"],
    ["Algo respira en el pozo", "Something Breathes in the Well"],
    ["No abras cuando cante", "Don’t Open When It Sings"],
    ["Los niños de la niebla roja", "Children of the Red Fog"],
    ["La carne de las estatuas", "The Flesh of Statues"],
    ["El sótano tiene ventanas", "The Basement Has Windows"],
    ["Cada noche falta una casa", "Every Night a House Goes Missing"],
    ["La voz detrás de mis ojos", "The Voice Behind My Eyes"],
    ["La cosecha de los muertos", "Harvest of the Dead"],
    ["Esperá a que deje de rascar", "Wait Until the Scratching Stops"],
    ["La forma del hambre", "The Shape of Hunger"],
    ["Un huésped bajo la piel", "A Guest Beneath the Skin"],
    ["La procesión de los descalzos", "The Barefoot Procession"],
    ["El retrato envejece solo", "The Portrait Ages Alone"],
    ["Lo que enterramos en abril", "What We Buried in April"],
    ["Nunca fuimos cuatro", "There Were Never Four of Us"],
    ["Moscas en la cuna", "Flies in the Cradle"],
    ["El campanario de hueso", "The Bone Bell Tower"],
    ["El pasillo creció de noche", "The Hallway Grew Overnight"],
    ["Alguien usa mi cara", "Someone Is Wearing My Face"],
    ["Las madres del pantano", "Mothers of the Marsh"],
    ["No mires debajo de la nieve", "Don’t Look Under the Snow"],
    ["Los santos huecos", "The Hollow Saints"],
    ["La criatura del aljibe", "The Cistern Creature"]
  ]],
  ["Romance","Romance",[
    ["Nos vemos en la última fila", "Meet Me in the Back Row"],
    ["Todo lo que no te mandé", "Everything I Never Sent You"],
    ["Un beso de ida y vuelta", "A Round-Trip Kiss"],
    ["Vos, yo y el fin del verano", "You, Me and the End of Summer"],
    ["La distancia entre dos tazas", "The Distance Between Two Cups"],
    ["Un invierno para dos", "A Winter for Two"],
    ["Bailar mal con vos", "Dancing Badly with You"],
    ["La librera de los martes", "The Tuesday Bookseller"],
    ["La carta que llegó en primavera", "The Letter That Arrived in Spring"],
    ["Tu nombre en mi bufanda", "Your Name on My Scarf"],
    ["La segunda primera cita", "The Second First Date"],
    ["Dos extraños en la terraza", "Two Strangers on the Terrace"],
    ["Enero nos queda lejos", "January Is a Long Way Off"],
    ["La manera en que decís mañana", "The Way You Say Tomorrow"],
    ["Flores para el departamento B", "Flowers for Apartment B"],
    ["Cuando termine la canción", "When the Song Ends"],
    ["Después de aquel andén", "After That Railway Platform"],
    ["Los mapas que hicimos juntos", "The Maps We Made Together"],
    ["Te guardé la ventanilla", "I Saved You the Window Seat"],
    ["Miel de despedida", "Farewell Honey"],
    ["Una tregua en Lisboa", "A Truce in Lisbon"],
    ["En caso de que vuelvas", "In Case You Come Back"],
    ["El amor en horario nocturno", "Love on the Night Shift"],
    ["Las cosas que riman con quedate", "Things That Rhyme with Stay"]
  ]],
  ["Aventura","Adventure",[
    ["Rumbo al cabo de las agujas", "Bound for Cape Needles"],
    ["La ruta de los contrabandistas", "The Smugglers’ Route"],
    ["Hasta donde alcance el agua", "As Far as the Water Lasts"],
    ["La isla de los perros azules", "The Island of Blue Dogs"],
    ["Un polizón en la tormenta", "A Stowaway in the Storm"],
    ["Las cinco vidas del capitán Cruz", "The Five Lives of Captain Cruz"],
    ["Diez días sin brújula", "Ten Days Without a Compass"],
    ["El tesoro de la laguna seca", "The Treasure of Dry Lake"],
    ["Al otro lado del desfiladero", "Beyond the Gorge"],
    ["La balsa de los fugitivos", "The Fugitives’ Raft"],
    ["El paso del cóndor", "Condor Pass"],
    ["Las minas de sal negra", "The Black Salt Mines"],
    ["La expedición del año perdido", "The Expedition of the Lost Year"],
    ["Una vela contra el viento", "One Sail Against the Wind"],
    ["Donde termina la pista", "Where the Trail Ends"],
    ["La frontera de los volcanes", "The Volcanic Frontier"],
    ["El secreto del rompehielos", "The Icebreaker’s Secret"],
    ["Pasaje a Puerto Escondido", "Passage to Puerto Escondido"],
    ["Los jinetes de la llanura roja", "Riders of the Red Plain"],
    ["Tan lejos como el trueno", "As Far as Thunder"],
    ["La cueva de las mareas", "The Cave of Tides"],
    ["La carrera del meridiano", "The Meridian Race"],
    ["Los últimos cien remos", "The Last Hundred Oars"],
    ["La noche en que robamos un barco", "The Night We Stole a Ship"]
  ]],
  ["Histórica","Historical fiction",[
    ["La modista del virrey", "The Viceroy’s Dressmaker"],
    ["Los últimos días de la imprenta real", "The Last Days of the Royal Press"],
    ["Una moneda de Cartago", "A Coin from Carthage"],
    ["El espía de los baños públicos", "The Spy at the Public Baths"],
    ["La hija del copista", "The Copyist’s Daughter"],
    ["La noche de los estandartes", "The Night of Banners"],
    ["El intérprete del emperador", "The Emperor’s Interpreter"],
    ["Año de peste y cerezas", "A Year of Plague and Cherries"],
    ["Los diarios de una enfermera de campaña", "Diaries of a Field Nurse"],
    ["La bordadora de Alejandría", "The Embroiderer of Alexandria"],
    ["El invierno del armisticio", "The Winter of the Armistice"],
    ["La sal de los mercaderes", "The Merchants’ Salt"],
    ["Los papeles del exilio", "The Exile Papers"],
    ["El precio de una carabela", "The Price of a Caravel"],
    ["La dama del telégrafo", "The Lady of the Telegraph"],
    ["Las lavanderas del palacio", "The Palace Laundresses"],
    ["La última función del cinematógrafo", "The Last Picture Show at the Cinématographe"],
    ["El relojero de los zares", "The Clockmaker of the Tsars"],
    ["Crónica de una plaza sitiada", "Chronicle of a Besieged Square"],
    ["El retratista de la revolución", "Portrait Painter of the Revolution"],
    ["Las cartas de la posada del sur", "Letters from the Southern Inn"],
    ["Una botica en el camino real", "An Apothecary on the Royal Road"],
    ["El general y su jardinero", "The General and His Gardener"],
    ["Las llaves de la ciudad amurallada", "Keys to the Walled City"]
  ]],
  ["Vida cotidiana","Slice of life",[
    ["La mesa de los domingos", "The Sunday Table"],
    ["La ferretería de mi padre", "My Father’s Hardware Store"],
    ["Un limonero en el balcón", "A Lemon Tree on the Balcony"],
    ["La señora que regaba la vereda", "The Woman Who Watered the Sidewalk"],
    ["Los años de la pileta municipal", "The Municipal Pool Years"],
    ["Una casa para tres hermanas", "A House for Three Sisters"],
    ["El almacén de la esquina", "The Corner Grocery"],
    ["Las recetas que dejó Inés", "The Recipes Inés Left Behind"],
    ["La bicicleta de mi hermano", "My Brother’s Bicycle"],
    ["Invierno en la pensión", "Winter at the Boarding House"],
    ["El club de los que madrugan", "The Early Risers’ Club"],
    ["Un café antes de abrir", "Coffee Before Opening"],
    ["Mudanza en dos viajes", "Moving in Two Trips"],
    ["La radio de la cocina", "The Kitchen Radio"],
    ["Notas de una casa compartida", "Notes from a Shared House"],
    ["Mate para el sereno", "Mate for the Night Watchman"],
    ["El verano de las persianas bajas", "The Summer of Closed Shutters"],
    ["Una tarde en la terminal", "An Afternoon at the Bus Station"],
    ["El olor de las sábanas limpias", "The Scent of Clean Sheets"],
    ["Las plantas de la vecina", "The Neighbor’s Plants"],
    ["Después de la sobremesa", "When the Table Clears"],
    ["Mi madre aprende a nadar", "My Mother Learns to Swim"],
    ["Un patio de baldosas rotas", "A Courtyard of Broken Tiles"],
    ["El barrio cuando llueve", "The Neighborhood in the Rain"]
  ]],
  ["Humor","Humor",[
    ["Mi perro renunció el lunes", "My Dog Quit on Monday"],
    ["Se busca héroe con referencias", "Hero Wanted, References Required"],
    ["Manual para perder el colectivo", "How to Miss the Bus"],
    ["El sindicato de los fantasmas", "The Ghosts’ Union"],
    ["Una tragedia en pantuflas", "A Tragedy in Slippers"],
    ["Disculpas por el apocalipsis", "Sorry About the Apocalypse"],
    ["La dieta del caníbal vegetariano", "The Vegetarian Cannibal’s Diet"],
    ["Mi tío fue un mal presagio", "My Uncle Was a Bad Omen"],
    ["Cómo arruinar una boda en tres pasos", "How to Ruin a Wedding in Three Steps"],
    ["La rebelión de las sillas plegables", "The Folding Chair Rebellion"],
    ["Un vampiro en el banco de sangre", "A Vampire at the Blood Bank"],
    ["El discreto encanto de llegar tarde", "The Quiet Charm of Being Late"],
    ["Prohibido estacionar escobas", "No Broom Parking"],
    ["La guerra del control remoto", "The Remote Control War"],
    ["Tengo turno para el fin del mundo", "My Appointment with the End of the World"],
    ["El fantasma paga expensas", "The Ghost Pays Condo Fees"],
    ["Los marcianos no dejan propina", "Martians Don’t Tip"],
    ["Un crimen de pésimo gusto", "A Crime in Terrible Taste"],
    ["La república de mi baño", "The Republic of My Bathroom"],
    ["La tostadora pide un aumento", "The Toaster Wants a Raise"],
    ["A este castillo le falta un tornillo", "This Castle Has a Screw Loose"],
    ["El loro delató a la familia", "The Parrot Told on Us"],
    ["Las desventajas de ser inmortal", "The Downsides of Immortality"],
    ["Permiso para entrar en pánico", "Permission to Panic"]
  ]],
  ["Ficción poética","Lyrical fiction",[
    ["La luz que queda en los vasos", "The Light Left in the Glasses"],
    ["Geometría de una ausencia", "Geometry of an Absence"],
    ["El mar cabe en una sílaba", "The Sea Fits in a Syllable"],
    ["Todas las formas del regreso", "Every Shape of Returning"],
    ["La paciencia de las piedras", "The Patience of Stones"],
    ["Un idioma para la lluvia", "A Language for Rain"],
    ["La costura del horizonte", "The Seam of the Horizon"],
    ["Los nombres que pierde el agua", "The Names Water Loses"],
    ["Lo que sabe la ceniza", "What the Ash Knows"],
    ["Pequeña teoría del abrazo", "A Little Theory of Embraces"],
    ["Inventario de naufragios íntimos", "An Inventory of Private Shipwrecks"],
    ["Una grieta por donde amanece", "A Crack Where Dawn Comes Through"],
    ["El silencio de las frutas maduras", "The Silence of Ripe Fruit"],
    ["Antes de aprender el viento", "Before Learning the Wind"],
    ["La sed de los pájaros", "The Thirst of Birds"],
    ["Donde la tarde se deshace", "Where Afternoon Unravels"],
    ["Una constelación de migas", "A Constellation of Crumbs"],
    ["El peso exacto de la nieve", "The Exact Weight of Snow"],
    ["Breve atlas de la nostalgia", "A Short Atlas of Longing"],
    ["La orilla de las cosas", "The Shore of Things"],
    ["Un puñado de septiembre", "A Handful of September"],
    ["Las horas que nadie reclama", "The Hours Nobody Claims"],
    ["La fiebre de los girasoles", "Sunflower Fever"],
    ["Volver a ser de barro", "To Be Clay Again"]
  ]]
];
// Stable numeric IDs link translations. Session order is never written to the vault.
const titleKey=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const literaryTitles=genres.flatMap(([es,en,titles],genre)=>titles.map(pair=>({genre,pair,keys:pair.map(titleKey)})));
function suggestions(exclude,books=[],genre=-1,recent=new Map(),draft=''){
  const lang=language==='en'?1:0;
  const skip=new Set([exclude,draft,...books.map(b=>b.title)].filter(Boolean).map(titleKey));
  const pool=[];
  for(const entry of literaryTitles){
    if(genre!==-1&&entry.genre!==genre)continue;
    if(!entry.keys.some(k=>skip.has(k)))pool.push(entry);
  }
  // A library can contain the entire genre. Offer fresh sequels without crossing genres.
  if(pool.length<tiers.length){
    for(const entry of literaryTitles){
      if(genre!==-1&&entry.genre!==genre)continue;
      if(pool.includes(entry))continue;
      let vol=2;
      while(entry.keys.some(k=>skip.has(k+vol)))vol++;
      pool.push({...entry,pair:entry.pair.map(t=>t+' · '+vol)});
    }
  }
  const used=new Set();
  let stamp=Math.max(0,...recent.values());
  return tiers.map(([goal,,label])=>{
    const rank=e=>recent.get(e.keys)??-1;
    let eligible=pool.filter(e=>!recent.has(e.keys));
    if(!eligible.length){
      // Start a new shuffle, keeping the most recent five until later.
      const oldest=[...pool].sort((a,b)=>rank(a)-rank(b));
      eligible=oldest.slice(0,Math.max(1,oldest.length-5));
      for(const entry of eligible)recent.delete(entry.keys);
    }
    const varied=eligible.filter(e=>!used.has(e.genre));
    const candidates=varied.length?varied:eligible;
    const pick=candidates[Math.floor(Math.random()*candidates.length)];
    used.add(pick.genre);pool.splice(pool.indexOf(pick),1);
    recent.set(pick.keys,++stamp);
    return {goal,label:trUI(label),title:pick.pair[lang],genre:genres[pick.genre][lang]};
  });
}
// 1,000 units = 0.1/s. Preserve the integer scale of the 0.2.0 book format.
const STEP=1000, TICKS=10000000;
// Pool every 500 published words. Only the length bonus depends on how
// the work is split. Its per-word value never decreases with length.
// Interpolate integer tenths, rounding down once to avoid a per-book premium.
function lengthBonus(goal){
  let x=0,y=0;
  for(const [end,units] of tiers){
    const bonus=units/STEP-end/500;
    if(goal<=end)return y+Math.floor((goal-x)*(bonus-y)/(end-x));
    x=end;y=bonus;
  }
  return Math.floor(goal*y/x);
}
function reward(goal,shortWords=0){
  return STEP*(Math.floor((goal+shortWords)/500)+lengthBonus(goal));
}
function activeSeconds(missing,ticks,units){
  return Math.max(0,Math.ceil((missing*TICKS-ticks)/(units*1000)));
}
function duration(seconds){
  const parts=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
  return parts.map((n,i)=>n?fmt(n)+[' h',' min',' s'][i]:'').filter(Boolean).join(' ')||'0 s';
}
const rateText = units => decimal.format(units/10000);
function percentText(words,goal){
  if(words===goal)return '100 %';
  if(words>0 && words*1000<goal)return trUI('<0,1 %');
  const tenths=Math.min(999,Math.round(words*1000/goal));
  return decimal.format(tenths/10)+' %';
}
function previewReward(goal,shortWords=0){
  const units=reward(goal,shortWords),remainder=(goal+shortWords)%500;
  const parts=[];
  if(units)parts.push('+'+rateText(units)+trUI(' monedas/s'));
  if(remainder)parts.push(trUI('Acumulado · ')+fmt(remainder)+trUI(' / 500 palabras para +0,1/s'));
  return parts.join(' · ');
}
const natural=n=>Number.isSafeInteger(n)&&n>=0;
// The first entry of each slot is included. Only stable IDs go into data.json.
// An explicit finish persists across room changes. Auto follows the room.
const shelfStyles={
 classics:['Biblioteca de los clásicos','Classics library','#713b3c','#301f31','#ffe5a2','#cd9451'],
  shelves:['Repisas de dibujo','Sketch shelves','#efe1c2','#fff3d9','#664c39','#a35535'],
  walnut:['Nogal de invierno','Winter walnut','#975333','#492720','#ffca76','#713b29'],
  garden:['Jardín botánico','Botanical garden','#387269','#193f42','#f3d486','#376960'],
  archive:['Cedro del Nilo','Nile cedar','#b9753b','#56372b','#ffdc81','#176160'],
  gothic:['Arcos de abadía','Abbey arches','#7d4838','#352534','#efbc68','#702c3e'],
  lunar:['Gabinete lunar','Lunar cabinet','#634779','#30213f','#f9d289','#67487d'],
  indexCase:['Archivo de redacción','Newsroom files','#557082','#202d40','#ffcc87','#364e63'],
  tide:['Mareas de abedul','Birch tides','#3f7d80','#183f4b','#fff4b9','#cc7c52'],
  illuminated:['Códice iluminado','Illuminated codex','#943f44','#452733','#ffdb79','#428797'],
  atlas:['Atlas celeste','Celestial atlas','#364a84','#151b45','#ffdc90','#899be5'],
  stellar:['Módulo estelar','Stellar module','#466788','#162a46','#8ffff6','#235778']
};
const previousShelf={empty:'shelves',attic:'shelves',moon:'lunar',hearth:'walnut',abbeyRoom:'gothic',station:'stellar',rain:'garden',alex:'archive',scribe:'gothic',alchemy:'lunar',pressroom:'indexCase',river:'garden',dome:'stellar'};
const roomShelf={eternity:"shelves",...previousShelf,river:'tide',scribe:'illuminated',dome:'atlas'};
const shelfPrices={tide:1050,illuminated:1800,atlas:2900,shelves:0,walnut:650,garden:1050,archive:1350,gothic:1800,lunar:2400,indexCase:850,stellar:2900};
const availableShelves=s=>catalog.bookcase.filter(([id,,price])=>!price||s.owned.includes(id));
// Paid previews are explicit. Automatic matching only uses unlocked finishes.
function displayGear(s,g=careerGear(s)){
 if(g.bookcase!=='autoCase')return g;
 const id=roomShelf[g.room];
 return shelfPrices[id]&&!s.owned.includes(id)?{...g,bookcase:'shelves'}:g;
}
const motionGroups={actor:['Personaje','Character'],hair:['Peinados','Hair'],fabric:['Vestuario','Clothing'],pets:['Mascotas','Pets'],room:['Habitación y muebles','Room and furniture']};
function motionClasses(root,s){
 root.classList.toggle('cmn-still',!s.motion);
 for(const key of Object.keys(motionGroups))root.classList.toggle('cmn-freeze-'+key,!!s.pausedEffects?.includes(key));
}
const finish=g=>!g.bookcase||g.bookcase==='autoCase'?roomShelf[g.room]:g.bookcase;
Object.assign(english,{'Bibliotecas':'Bookcases','Según la habitación':'Match room'},Object.fromEntries(Object.values(shelfStyles).map(([es,en])=>[es,en])));
const categories={
  bookcase:'Bibliotecas',
  decor:'Adornos',wall:'Pared',sill:'Ventana',floor:'Suelo',chair:'Sillas',light:'Iluminación',plant:'Plantas',pet:'Mascotas',hair:'Peinados',dye:'Color de pelo',outfit:'Vestuario',eyes:'Anteojos',
  room:'Habitaciones',desk:'Escritorios',tool:'Escritura',bg:'Fondo',ink:'Trazo',gender:'Género'
};
const pigments={
 "naturalHair": [
  "#292324",
  "#201c1c",
  "#ad8068"
 ],
 "ravenHair": [
  "#201e29",
  "#13111b",
  "#706a8a"
 ],
 "hazelHair": [
  "#845130",
  "#603622",
  "#e3a469"
 ],
 "copperHair": [
  "#c55c2c",
  "#88351e",
  "#ffb36b"
 ],
 "honeyHair": [
  "#eeb955",
  "#bd762e",
  "#fff0a9"
 ],
 "wineHair": [
  "#882e48",
  "#551e38",
  "#ef7f83"
 ],
 "snowHair": [
  "#f7f1e1",
  "#c9c1c7",
  "#b5a8ad"
 ],
 "silverHair": [
  "#b3bfd4",
  "#727c9b",
  "#f7faff"
 ],
 "roseHair": [
  "#f192ab",
  "#bb4f7c",
  "#ffe4eb"
 ],
 "lilacHair": [
  "#b48be3",
  "#7752a1",
  "#f3d4ff"
 ],
 "irisHair": [
  "#7044ae",
  "#43286e",
  "#d99dff"
 ],
 "oceanHair": [
  "#295991",
  "#1a3156",
  "#7ed9fe"
 ],
 "aquaHair": [
  "#31bcbf",
  "#217079",
  "#abfff1"
 ],
 "mintHair": [
  "#8ad8b5",
  "#459886",
  "#e4ffd2"
 ],
 "mossHair": [
  "#447654",
  "#24472f",
  "#bcd87b"
 ],
 "emberHair": [
  "#dc3c33",
  "#8b1a2c",
  "#ff995a"
 ],
 "pinkHair": [
  "#d83e98",
  "#81235a",
  "#ffa6de"
 ]
};
const catalog={
  bookcase:[['autoCase','Según la habitación',0],...Object.entries(shelfStyles).filter(([id])=>id!=="classics").map(([id,[label]])=>[id,label,shelfPrices[id]])],
  floor:[["bareFloor","Suelo original",0],["projector","Proyector de estrellas",1100],["basket","Canasto de mantas",300],["folios","Pila de manuscritos",180]],
  sill:[["bareSill","Ventana original",0],["fern","Helecho de ventana",230],["lantern","Farol de papel",400],["prism","Prisma solar",650]],
  wall:[["bareWall","Pared original",0],["map","Mapa del Mediterráneo",420],["tapestry","Tapiz del ciervo",550],["vials","Repisa de elixires",800],["clippings","Corcho con recortes",260]],
  chair:[['simpleSeat','Silla sencilla',0],['velvet','Sillón con manta',800],['throne','Silla de abadía',1100],['pilot','Butaca orbital',1550]],
  light:[['ambient','Luz de la habitación',0],['stained','Lámpara de vitral',550],['candles','Candelabro',600],['ring','Aro de plasma',950]],
  plant:[['nativePlant','Vegetación original',0],['ivy','Hiedra colgante',250],['herbs','Hierbas de jardín',200],['biome','Terrario lunar',700]],
  pet:[['noPet','Sin mascota',0],['cat','Gato dormido',650],['owl','Búho de la torre',800],['bot','Robot de compañía',1050]],
  dye:[["naturalHair", "Color original", 0, "#292324"], ["ravenHair", "Negro azabache", 90, "#201e29"], ["hazelHair", "Avellana", 110, "#845130"], ["copperHair", "Cobre", 140, "#c55c2c"], ["honeyHair", "Rubio miel", 160, "#eeb955"], ["wineHair", "Borgoña", 180, "#882e48"], ["snowHair", "Blanco nieve", 260, "#f7f1e1"], ["silverHair", "Plata", 240, "#b3bfd4"], ["roseHair", "Rosa cerezo", 330, "#f192ab"], ["lilacHair", "Lila", 350, "#b48be3"], ["irisHair", "Violeta arcano", 390, "#7044ae"], ["oceanHair", "Azul profundo", 360, "#295991"], ["aquaHair", "Turquesa", 360, "#31bcbf"], ["mintHair", "Verde menta", 350, "#8ad8b5"], ["mossHair", "Verde bosque", 280, "#447654"], ["emberHair", "Rojo fénix", 420, "#dc3c33"], ["pinkHair", "Fucsia eléctrico", 480, "#d83e98"]],
  decor:[['bare','Sin adornos',0],['cup','Taza de café',30],['crystal','Cristal y café',550],['flowers','Flores de campo',180],['tea','Té en porcelana',150],['scroll','Pergamino sellado',210],['orb','Planeta flotante',750],["kettle","Tetera de hierro",260],["speakers","Parlantes de escritorio",450]],
  hair:[['bun','Rodete sencillo',0],['bob','Corte bob',200],['pony','Cola de caballo',350],['long','Melena lisa',500],['waves','Cabello ondulado',750],['braids','Dos trenzas',950],['messy','Rodete despeinado',1000],['victoria','Melena victoriana',2350],['neon','Estilo cyberpunk',7500],["pageBob", "Bob geométrico", 600], ["crownWeave", "Trenza corona", 1550], ["cloudCurls", "Rizos nube", 1800], ["marcel", "Ondas de época", 1800], ["lunaBraid", "Bruja lunar", 6300], ["prismCut", "Asimétrico neón", 6900],["pixie", "Pixie de otoño", 400], ["scholar", "Erudita", 800], ["elfWeave", "Trenzas élficas", 2950], ["starTwins", "Coletas estelares", 2550], ["lotus", "Princesa de loto", 2800], ["sunAfro", "Afro solar", 1300], ["antler", "Guardiana del bosque", 5100], ["painter", "Pintora de Montmartre", 850], ["comet", "Estela de cometa", 3300],
    ['short','Cabello corto',0],['ruffle','Despeinado',250],['bald','Calvo',150],['part','Raya al costado',300],['mane','Cabello largo',700],['samurai','Rodete samurái',950],['curls','Rizado',1050],['lord','Peinado aristocrático',2250],['crest','Cresta cyberpunk',7500],["angleFade", "Corte angular", 600], ["cornrows", "Trenzas pegadas", 1450], ["highAfro", "Afro alto", 1350], ["pompadour", "Copete retro", 1800], ["wanderer", "Mago errante", 6000], ["sideFin", "Cresta lateral", 6500],["spartan", "Espartano", 550], ["archivist", "Erudito del archivo", 800], ["elfRanger", "Explorador élfico", 3100], ["stormBoy", "Tormenta de verano", 2450], ["babylon", "Babilonio", 2150], ["roundAfro", "Afro redondo", 1100], ["phoenix", "Caballero fénix", 5400], ["beanie", "Poeta de invierno", 850], ["jadeBlade", "Espadachín de jade", 3450],
    ["wolf", "Wolf cut", 1400], ["mullet", "Mullet moderno", 700], ["butterfly", "Corte mariposa", 1650], ["curtains", "Flequillo cortina", 550], ["crop", "French crop", 350], ["fade", "Degradado bajo", 450], ["shag", "Shag en capas", 900], ["lob", "Long bob", 750],
    ["moonWolf", "Wolf cut lunar", 4500], ["solarLob", "Long bob solar", 3900], ["firefly", "Mariposa del bosque", 4900], ["icePixie", "Pixie de escarcha", 3200], ["signalWolf", "Wolf cut de radio", 5700], ["matrixLob", "Long bob de matriz", 4750], ["plasmaMullet", "Mullet de plasma", 4200], ["rubyBob", "Bob de rubí", 3650]],
  outfit:[['basic','Básico',0],['scarf','Bufanda terracota',180],['jumper','Suéter de bosque',420],['cape','Capa de viaje',680],['suit','Traje de vuelo',1100],
    ["mariner", "Rayas marineras", 240],
    ["linen", "Camisa de lino", 280],
    ["plaid", "Franela a cuadros", 450],
    ["hoodie", "Buzo de caramelo", 500],
    ["apron", "Delantal de taller", 600],
    ["raincoat", "Impermeable de otoño", 750],
    ["tweed", "Saco de tweed", 1000],
    ["detective", "Gabardina de detective", 1450],
    ["kimono", "Kimono de cerezo", 1850],
    ["ranger", "Capa del bosque", 2400],
    ["laceDress", "Encaje victoriano", 2800],
    ["knight", "Armadura del alba", 3600],
    ["pulse", "Chaqueta de pulsos", 4400],
    ["emberCoat", "Manto de fénix", 5200],
    ["starMantle", "Capa de constelaciones", 6200],
    ["aurora", "Aurora holográfica", 7200]],
  eyes:[['none','Sin anteojos',0],['round','Anteojos redondos',150],['visor','Visor de neón',1350]],
  room:[['empty','Habitación vacía',0],['attic','Buhardilla con libros',450],['moon','Estudio bajo la luna',1650],['hearth','Biblioteca con chimenea',6000],['abbeyRoom','Abadía del valle',6400],['station','Estación orbital',6900],["rain","Invernadero de lluvia",3600],["alex","Archivo de Alejandría",4700],["scribe","Taller de copista",4250],["alchemy","Torre de alquimia",7200],["pressroom","Redacción nocturna",3100],["river","Estudio frente al río",2750],["dome","Observatorio orbital",7500]],
  desk:[['plain','Mesa sencilla',0],['oak','Mesa de roble',400],['carved','Escritorio de nogal',1450],['lectern','Atril de roble',1700],['holoDesk','Escritorio holográfico',3200],["pine","Mesa de pino",350],["cedar","Mesa de cedro",800],["slant","Atril inclinado",900],["runes","Mesa rúnica",2850],["steel","Escritorio de metal",650],["lift","Mesa regulable",1050],["curve","Consola curva",3550]],
  tool:[['pencil','Lápiz y papel',0],['quill','Pluma de tinta',250],['typewriter','Máquina de escribir',1250],['hologram','Manuscrito holográfico',3750],["journal","Lápiz de carpintero y cuaderno",150],["fountain","Estilográfica y carta",350],["papyrus","Cálamo y papiro",500],["codex","Pluma de ganso y códice",850],["spell","Pluma flotante y grimorio",3400],["portable","Máquina de escribir portátil",1500],["laptop","Notebook",1950],["tablet","Tableta y lápiz digital",1700],["eink","Teclado luminoso y tinta electrónica",2450]],
  bg:[['ivory','Papel marfil',0,'#fff8ea'],['peach','Durazno',70,'#ffe2cf'],['sage','Salvia',70,'#deecd6'],['mist','Lavanda',70,'#e9e3fa']],
  ink:[['black','Tinta negra',0,'#221e1a'],['sepia','Sepia',90,'#713e2b'],['indigo','Índigo',90,'#343663']],
  gender:[['F','Escritora',500],['M','Escritor',500]]
};
const studioPieces=[
 ['chair','wicker','Silla de mimbre','Wicker chair',800],['chair','curule','Sillón de nogal tallado','Carved walnut chair',1100],
 ['chair','rootSeat','Asiento de raíces','Rootwood seat',800],
 ['light','roseLamp','Farol de rosetón','Rose window lantern',600],['light','pressLamp','Lámpara de redacción','Newsroom pendant',550],
 ['light','eclipse','Lámpara de eclipse','Eclipse light',950],
 ['pet','snail','Caracol de lluvia','Rain snail',650],['pet','moth','Polilla de luna','Luna moth',800],['pet','rover','Explorador lunar','Lunar rover',1050],
 ['decor','inkpot','Tintero de esmalte','Enamel inkwell',520],['decor','retort','Vial de transmutación','Transmutation flask',750],
 ['decor','orrery','Planetario de latón','Brass orrery',750]
];
for(const [slot,id,es,en,cost] of studioPieces){catalog[slot].push([id,es,cost]);english[es]=en;}
const hairNames=new Map(Object.entries({
 bald:['Calva','Calvo'],ruffle:['Despeinada','Despeinado'],lunaBraid:['Bruja lunar','Brujo lunar','Lunar witch','Lunar wizard'],
 scholar:['Erudita','Erudito'],lotus:['Princesa de loto','Príncipe de loto','Lotus princess','Lotus prince'],
 antler:['Guardiana del bosque','Guardián del bosque'],painter:['Pintora de Montmartre','Pintor de Montmartre'],
 wanderer:['Maga errante','Mago errante','Wandering mage','Wandering mage'],spartan:['Espartana','Espartano'],
 archivist:['Erudita del archivo','Erudito del archivo'],elfRanger:['Exploradora élfica','Explorador élfico'],
 babylon:['Babilonia','Babilonio'],phoenix:['Caballera fénix','Caballero fénix'],
 jadeBlade:['Espadachina de jade','Espadachín de jade','Jade swordswoman','Jade swordsman']
}));
function productName(item,gear){
 const names=hairNames.get(item.id),i=gear.gender==='M'?1:0;
 if(!names)return trUI(item.label);
 return language==='en'?(names[i+2]||trUI(item.label)):names[i];
}
catalog.hair.sort((a,b)=>a[2]-b[2]);
catalog.outfit.sort((a,b)=>a[2]-b[2]);
const items=new Map();
for(const [slot,rows] of Object.entries(catalog)){
  for(const [id,label,price,color] of rows)items.set(id,{slot,id,label,price,color});
}
// Stable keys keep career cosmetics separate from purchases and collecting milestones.
const gifts=[
 null,
 ['apprenticePen','tool','Lápiz de aprendiz','Apprentice pencil','172 53 45 49'],
 ['copperNib','tool','Pluma de cobre','Copper quill','171 33 55 68'],
 ['diploma','wall','Diploma de autoría','Author diploma','11 0 66 29'],
 ['starLamp','light','Lámpara estelar','Starlight lamp','204 0 60 59'],
 ['gala','outfit','Traje de gala','Gala suit','outfit'],
 ['laurelCup','decor','Trofeo de laureles','Laurel trophy','217 50 55 49'],
 ['crystalNib','tool','Pluma de cristal','Crystal quill','170 29 60 72'],
 ['classics','bookcase','Biblioteca de los clásicos','Classics library','0 0 86 150'],
 ['illuminatedDesk','desk','Escritorio de la maestría','Master’s desk','136 89 140 86'],
 ['celestialRobe','outfit','Manto del firmamento','Celestial robe','outfit'],
 ['eternity','room','Estudio de la eternidad','Eternal study',null]
];
const giftName=g=>local(g[2],g[3]);
function careerGear(s,g=s.gear,except=[]){
 const active=s.record?.gifts;
 if(!active)return g;
 const result={...g};
 for(const [slot,id] of Object.entries(active))if(!except.includes(slot))result[slot]=id;
 return result;
}
function clearGifts(s,slots){
 if(!s.record?.gifts)return;
 const next={...s.record.gifts};
 for(const k of slots)delete next[k];
 s.record={...s.record};
 if(Object.keys(next).length)s.record.gifts=next;else delete s.record.gifts;
}
function toggleGift(s,i){
 if(!Number.isInteger(i)||!gifts[i]||i>standing(s).index)return false;
 const [id,slot]=gifts[i];
 if(s.record.gifts?.[slot]===id)clearGifts(s,[slot]);
 else s.record={...s.record,gifts:{...s.record.gifts,[slot]:id}};
 return true;
}
function restoreGifts(s,raw){
 if(!(raw?.version>=23))return;
 const r=raw.record;
 for(const k of ['muteRanks','stillRanks']){
   if(r[k]!==undefined&&typeof r[k]!=='boolean')throw Error('Preferencia de ascenso inválida');
   if(r[k])s.record[k]=true;
 }
 if(r.gifts===undefined)return;
 const unlocked=gifts.slice(1,standing(s).index+1);
 if(!r.gifts||typeof r.gifts!=='object'||Array.isArray(r.gifts)||
   Object.entries(r.gifts).some(([slot,id])=>!unlocked.some(g=>g[0]===id&&g[1]===slot)))throw Error('Premio de carrera inválido');
 s.record.gifts={...r.gifts};
}
function giftCard(parent,p,i){
 const s=p.state,g=gifts[i],[id,slot,,,crop]=g;
 const box=el(parent,'div','cmn-gift'),thumb=el(box,'div','cmn-gift-art');
 const kit={...wardrobe(null).gear,[slot]:id};
 thumb.dataset.giftSlot=slot;
 paint(thumb,kit,[],crop);
 thumb.setAttribute('aria-hidden','true');
 const copy=el(box,'div','cmn-gift-copy');
 el(copy,'small','',trUI(categories[slot]));
 el(copy,'strong','',giftName(g));
 if(i>standing(s).index)return;
 const b=button(box,'',null,()=>{
   if(p.closed||p.resetting||!toggleGift(s,i))return;
   p.draw();p.persist();
   for(const node of parent.closest('.cmn-rank-path').querySelectorAll('[data-gift]'))syncGift(node,s);
 });
 b.dataset.gift=i;syncGift(b,s);
}
function syncGift(b,s){
 const g=gifts[+b.dataset.gift],on=s.record.gifts?.[g[1]]===g[0];
 b.textContent=on?local('Quitar','Remove'):local('Equipar','Equip');
 b.title=b.textContent+' · '+giftName(g);b.setAttribute('aria-label',b.title);
 b.setAttribute('aria-pressed',String(on));
}

function wardrobe(raw){
  let owned=raw?raw.owned:[];
  if(!Array.isArray(owned)||new Set(owned).size!==owned.length||
     owned.some(id=>!(raw.version>=6&&raw.version<17&&id==='beret')&&(!items.get(id)?.price||items.get(id).slot==='gender')))throw Error('Inventario inválido');
  if(raw?.version<17&&raw.gear?.hat!==undefined&&raw.gear.hat!=='noHat'&&!(raw.gear.hat==='beret'&&owned.includes('beret')))throw Error('Sombrero inválido');
  let saved=raw?.gear;
  if(raw&&raw.version<18){
    for(const id of [saved?.hairF,saved?.hairM]){
      const item=items.get(id);
      if(item?.slot!=='hair'||(item.price&&!owned.includes(id)))throw Error('Peinado inválido');
    }
    saved={...saved,hair:saved['hair'+saved.gender]};
  }
  if(raw&&raw.version<19){
    const previous=saved?.bookcase&&saved.bookcase!=='autoCase'?saved.bookcase:previousShelf[saved?.room];
    if(Object.hasOwn(shelfPrices,previous)&&shelfPrices[previous]&&!owned.includes(previous))owned=[...owned,previous];
  }
  const gear={};
  for(const [slot,rows] of Object.entries(catalog)){
    const newSlot=['chair','light','plant','pet'].includes(slot);
    const id=raw&&!(raw.version<17&&slot==='dye')&&!(raw.version<15&&slot==='bookcase')&&!(raw.version<6&&newSlot)&&!(raw.version<14&&['wall','sill','floor'].includes(slot))?saved?.[slot]:rows[0][0];
    if(items.get(id)?.slot!==slot||(slot!=='gender'&&items.get(id).price&&!owned.includes(id)))throw Error('Equipo inválido');
    gear[slot]=id;
  }
  return {owned:[...owned],gear};
}
function offer(s,id){
  const item=items.get(id);
  if(!item)return null;
  const equipped=!s.record?.gifts?.[item.slot]&&s.gear[item.slot]===id;
  const cost=equipped||s.owned.includes(id)?0:item.price;
  return {item,equipped,cost,after:s.coins-cost,gear:{...s.gear,[item.slot]:id}};
}
function equip(s,id,expected){
  const o=offer(s,id);
  if(!o||o.equipped||o.after<0||o.cost!==expected)return false;
  s.coins=o.after;
  if(o.cost&&o.item.slot!=='gender')s.owned=[...s.owned,id];
  clearGifts(s,[o.item.slot]);s.gear=o.gear;
  collect(s,[id]);
  return true;
}

// Looks are shopping lists. They never grant a second copy or change gender.
const previousLooks={
  "downpour":["Lluvia entre hojas","rain","pine","journal","velvet","ambient","nativePlant","cat","kettle","jumper","round","sage","black","bareWall","fern","basket"],
  "nile":["A orillas del Nilo","alex","cedar","papyrus","simpleSeat","ambient","herbs","noPet","scroll","scarf","none","ivory","sepia","map","bareSill","folios"],
  "vellum":["La última miniatura","scribe","slant","codex","throne","candles","nativePlant","owl","cup","cape","round","peach","black","tapestry","lantern","folios"],
  "potions":["El gabinete arcano","alchemy","runes","spell","velvet","ambient","ivy","owl","orb","cape","none","mist","indigo","vials","prism","bareFloor"],
  "deadline":["Cierre de edición","pressroom","steel","portable","simpleSeat","stained","nativePlant","noPet","cup","scarf","round","ivory","black","clippings","bareSill","folios"],
  "shore":["Río al amanecer","river","lift","laptop","simpleSeat","ambient","nativePlant","cat","speakers","jumper","round","ivory","black","bareWall","fern","basket"],
  "zenith":["Más allá de Saturno","dome","curve","eink","pilot","ring","biome","bot","orb","suit","visor","mist","indigo","bareWall","bareSill","projector"],

  fireside:['Refugio de invierno','hearth','carved','pencil','velvet','stained','ivy','cat','tea','jumper','round','ivory','black'],
  abbey:['Scriptorium','abbeyRoom','lectern','quill','throne','candles','herbs','owl','scroll','cape','none','peach','black'],
  orbit:['Órbita de Ío','station','holoDesk','hologram','pilot','ring','biome','bot','orb','suit','visor','mist','indigo'],
  midway:['Primeros éxitos','attic','oak','typewriter','simpleSeat','ambient','nativePlant','noPet','crystal','scarf','round','ivory','black']
};
// The 0.9.9.3 recipes are retained only to identify purchases during import.
// Replacements are standalone items. Null removes an optional accessory.
const changes={
 downpour:{velvet:'wicker',cat:'snail',jumper:null,round:null},
 nile:{herbs:null,scarf:null,folios:null},
 vellum:{throne:'curule',candles:'roseLamp',owl:null,cup:'inkpot',cape:null,round:null,folios:null,gothic:'illuminated'},
 potions:{velvet:'rootSeat',owl:'moth',orb:'retort',cape:null,mist:null,indigo:null},
 deadline:{stained:'pressLamp',scarf:null,round:null},
 shore:{cat:null,jumper:null,round:null,fern:null,basket:null,garden:'tide'},
 zenith:{pilot:null,ring:'eclipse',biome:null,bot:'rover',orb:'orrery',suit:null,visor:null,mist:null,indigo:null,stellar:'atlas'},
 fireside:{ivy:null,round:null},
 abbey:{scroll:null,peach:null}
};
const looks=Object.fromEntries(Object.entries(previousLooks).map(([id,[label,...ids]])=>{
 const patch=changes[id]||{};
 return [id,[label,...ids.map(key=>Object.hasOwn(patch,key)?patch[key]:key).filter(key=>key&&(items.get(key).price||items.get(key).slot==='tool'))]];
}));
function importStudies(s,version){
 if(version<20)for(const [,...old] of Object.values(previousLooks)){
  const room=old[0];
  if(!s.owned.includes(room))continue;
  const shelf=previousShelf[room];
  if(shelfPrices[shelf]&&!s.owned.includes(shelf)&&old.every(k=>!items.get(k).price||s.owned.includes(k)))s.owned.push(shelf);
 }
 for(const [id,patch] of Object.entries(changes)){
  if(!s.owned.includes(previousLooks[id][1]))continue;
  for(const [prior,next] of Object.entries(patch)){
   if(next&&s.owned.includes(prior)&&!s.owned.includes(next))s.owned.push(next);
  }
 }
}
function lookOffer(s,id){
  if(!Object.hasOwn(looks,id))return null;
  const [label,...ids]=looks[id],gear={...s.gear},missing=[],parts=[];
  ids.push(roomShelf[ids.find(key=>items.get(key).slot==='room')]);
  // Clear empty mounts between studies. An omitted outfit or eyewear stays personal.
  for(const slot of ['floor','sill','wall','pet','chair','light','decor','plant','ink','bg'])
    if(!ids.some(key=>items.get(key).slot===slot))ids.push(catalog[slot][0][0]);
  let cost=0,listPrice=0,equipped=true;
  for(const key of ids){
    const o=offer(s,key);
    if(!o)continue;
    gear[o.item.slot]=key;
    if(o.item.price||o.item.slot==='bookcase'||o.item.slot==='tool')parts.push(key);
    listPrice+=o.item.price;
    if(!o.equipped)equipped=false;
    if(o.cost){cost+=o.cost;missing.push(key);}
  }
  return {item:{id,slot:'looks',label},slots:ids.map(key=>items.get(key).slot),gear,parts,missing,cost,listPrice,equipped,after:s.coins-cost};
}
function applyLook(s,id,expected){
  const o=lookOffer(s,id);
  if(!o||o.equipped||o.cost!==expected||o.after<0)return false;
  clearGifts(s,o.slots);s.coins=o.after;s.owned=[...s.owned,...o.missing];s.gear=o.gear;collect(s,o.parts);
  return true;
}

// Permanent IDs are independent of the display language. Only numeric progress,
// owned item IDs and previously earned IDs are persisted, never note contents.
const families=[
 ['ink','Tinta','Ink',[100,1000,10000,50000,100000],
  'Primer trazo|Una página más|Río de palabras|Tinta inagotable|Un mar de tinta',
  'First stroke|One more page|River of words|Bottomless ink|An ocean of ink',
  'Escribí # palabras','Write # words',
  'M12 46Q30 37 45 13Q28 8 18 25L18 33L14 30L12 40M9 51L37 21M24 37L30 37M31 29L37 28M6 51Q11 47 17 51T29 51T41 51T53 51'],
 ['press','Imprenta','Press',[500,2500,10000,25000,80000],
  'Recién salido de imprenta|Tinta fresca|Edición especial|Tirada de lujo|La gran imprenta',
  'Hot off the press|Fresh ink|Special edition|Deluxe edition|The grand press',
  'Publicá # palabras en total','Publish # words in total',
  'M13 49L14 16H46L47 49M9 50L51 50M10 15L49 14M30 11V29M20 23L41 19M19 30L41 29L42 35L18 36ZM19 44L42 43M23 40H36'],
 ['library','Biblioteca','Library',[1,3,5,10,25],
  'El primer lomo|Trilogía|Pequeña colección|Otro estante, por favor|Biblioteca de autor',
  'The first spine|Trilogy|Little collection|Another shelf, please|An author’s library',
  'Publicá # obras de 500 palabras o más','Publish # works of 500+ words',
  'M9 47H52M12 45L11 19L19 18L20 45ZM21 45L22 12L30 13L29 45ZM32 18L39 15L50 43L42 45ZM12 25H19M22 20H29M22 39H29M35 25L41 23M41 39L47 37'],
 ['length','Aliento','Endurance',[500,2500,10000,25000,80000],
  'Punto final|A fuego lento|Largo recorrido|Sin perder el hilo|La última página',
  'Full stop|Slow burn|The long road|Never lose the thread|The final page',
  'Terminá una obra de al menos # palabras','Finish a work of at least # words',
  'M17 14Q10 14 12 22L17 22M17 14L44 13Q51 13 49 21L44 21M16 17L18 44M44 17L42 43Q43 49 37 49H13Q9 46 12 41H37Q35 48 40 48M23 23L38 22M23 29L36 28M24 35H32'],
 ['royalty','Oficio','Royalties',[1000,5000,10000,50000,100000],
  'La primera regalía|Una firma que vale|Doble ingreso|Pluma de oro|Vivir de la pluma',
  'First royalty|A valuable signature|Double income|Golden pen|Writing for a living',
  'Alcanzá +# monedas/s en regalías','Reach +# coins/s in royalties',
  'M17 32Q10 37 12 48Q28 52 43 48Q45 36 38 32ZM16 31L16 26H39V31ZM27 26Q30 12 48 9Q47 20 35 24M31 26L42 15M27 35Q18 44 27 46Q36 45 27 35Z'],
 ['collection','Colección','Collection',[1,5,10,20,40],
  'La primera compra|Pequeños tesoros|Cajón de hallazgos|Gabinete de curiosidades|La gran colección',
  'First purchase|Little treasures|Drawer of finds|Cabinet of curiosities|The grand collection',
  'Conseguí # artículos distintos','Collect # distinct items',
  'M31 31L15 48L10 43L27 26C22 14 37 6 45 15C55 25 42 37 31 31ZM16 38L21 43M21 33L25 37M36 18A4 4 0 1 0 44 18A4 4 0 1 0 36 18'],
 ['rooms','Mudanzas','Rooms',[1,2,3,4,5],
  'Una ventana propia|Otra vista|Tres horizontes|De aquí para allá|En casa en todas partes',
  'A window of my own|Another view|Three horizons|Here and there|At home everywhere',
  'Conseguí # habitaciones distintas','Collect # different rooms',
  'M13 46L14 28C14 6 45 6 46 27L47 46ZM9 49H51M30 13V46M14 29L46 28M18 39L23 34L29 40M33 41L40 35L46 40M37 20L39 24M36 23L41 21'],
 ['workshop','Taller','Workshop',[1,3,5,8,12],
  'Un rincón a medida|A mi manera|Detalles que cuentan|Estudio de autor|Mi mundo en una habitación',
  'A corner of my own|My way|Details matter|An author’s studio|My world in one room',
  'Reuní artículos de # categorías','Collect items from # categories',
  'M9 32L51 31L52 36H9ZM14 37L13 49M45 36L46 49M31 37L32 43H45M37 40H40M16 29L23 15L34 18L28 29ZM37 30L41 15M38 15H46L50 23L35 24Z'],
 ['epic','Largo recorrido','Long haul',[150000,250000,400000,650000,1000000],
  'Más allá del manuscrito|Un cuarto de millón|Biblioteca de tinta|Una vida de páginas|Un millón de palabras',
  'Beyond the manuscript|Quarter of a million|Library of ink|A lifetime of pages|A million words',
  'Escribí # palabras en este recorrido','Write # words this run',
  'M9 48H51M10 40Q18 30 24 35T37 21L48 10M37 10H48V21M14 45V39M25 45V35M36 45V26M47 45V18'],
 ['styles','Peinados','Hairstyles',[5,12,24,40,62],
  'Cambio de aire|Doce siluetas|Estilista de portada|Pasarela de autor|Todos los peinados',
  'A fresh look|Twelve silhouettes|Cover stylist|Author on the runway|Every hairstyle',
  'Conseguí # peinados distintos','Collect # different hairstyles',
  'M12 45Q4 8 30 9Q56 8 48 45L40 39Q46 24 29 19Q26 31 15 31L19 40ZM19 32Q28 56 41 31M34 14Q48 18 46 30'],
 ['closet','Vestuario','Wardrobe',[3,6,10,15,20],
  'Prueba de vestuario|Semana de estrenos|Entre bastidores|Alta costura|El guardarropa completo',
  'Fitting room|Opening week|Backstage|Haute couture|The full wardrobe',
  'Conseguí # atuendos distintos','Collect # different outfits',
  'M10 30L7 24L17 12L25 10Q30 21 35 10L43 12L53 24L50 30L42 25V48H18V25ZM18 42H42M30 18V36'],
 ['bench','Escritorios y útiles','Desks and tools',[3,6,10,16,23],
  'Puesto de trabajo|Taller de pruebas|Método propio|Del papiro al holograma|Todas las formas de escribir',
  'Workstation|Test bench|A personal method|From papyrus to holograms|Every way to write',
  'Reuní # mesas o útiles de escritura distintos','Collect # distinct desks or writing tools',
  'M8 35H52V40H8ZM14 40V50M46 40V50M17 29L21 19H33L30 29ZM34 30L43 9L48 12L37 31Z'],
 ['estates','Residencias','Residences',[6,7,8,10,12],
  'Seis direcciones|Una por día|Ocho ventanas|Diez llaves|Todas las habitaciones',
  'Six addresses|One for each day|Eight windows|Ten keys|Every room',
  'Conseguí # habitaciones distintas','Collect # different rooms',
  'M31 28C16 39 4 22 14 13C25 3 40 15 34 25L50 41L44 47L39 42L35 46L31 42L35 38ZM18 17L22 21L26 17L22 13Z'],
 ['sales','Difusión','Circulation',[10000],'De mano en mano','From hand to hand',
  'Vendé # ejemplares entre las obras de tu biblioteca','Sell # copies across your library','M8 15H36V48H8ZM17 15V8H46V41H36M15 25H29M15 32H26'],
 ['readers','Lectores','Readers',[100],'Favorita del público','Audience favorite',
  'Alcanzá # valoraciones en una obra con 4,5 estrellas o más','Reach # ratings on a work with at least 4.5 stars','M30 7L37 21L53 23L41 35L44 51L30 43L16 51L19 35L7 23L23 21Z'],
 ['gallery','Gran colección','Grand collection',[60,90,120,150,177],
  'Sesenta hallazgos|Archivo privado|Galería abierta|Museo de autor|Colección maestra',
  'Sixty finds|Private archive|Open gallery|Author’s museum|Master collection',
  'Reuní # artículos distintos del catálogo actual','Collect # distinct items from the current catalog',
  'M6 22L30 8L54 22ZM10 26H50M14 29V43M24 29V43M36 29V43M46 29V43M9 45H51M6 50H54M28 18L30 15L32 18Z']
].map(([id,es,en,goals,esNames,enNames,condition,hint,path])=>({
 id,es,en,goals,esNames:esNames.split('|'),enNames:enNames.split('|'),condition,hint,path
}));
const awards=families.flatMap(f=>f.goals.map((target,index)=>({id:f.id+'-'+(index+1),f,target,index})));
const inkAwards=awards.filter(x=>x.f.id==='ink'||x.f.id==='epic');
const awardIds=new Set(awards.map(a=>a.id));
const emptyRun=()=>({ink:0,press:0,library:0,length:0,royalty:0,current:0,priorBooks:0,pieces:[],ever:[],unread:[],partial:false,restarted:false});
function metrics(a){
 const slots=a.pieces.map(key=>key==='beret'?'retiredHat':items.get(key).slot);
 return {sales:0,readers:0,...a,collection:slots.length,rooms:slots.filter(k=>k==='room').length,
   workshop:new Set(slots).size,epic:a.ink,
   styles:slots.filter(k=>k==='hair').length,closet:slots.filter(k=>k==='outfit').length,
   bench:slots.filter(k=>k==='desk'||k==='tool').length,estates:slots.filter(k=>k==='room').length,
   gallery:slots.filter(k=>k!=='retiredHat').length};
}
function earned(a){
 const m=metrics(a);
 return awards.filter(x=>m[x.f.id]>=x.target).map(x=>x.id);
}
function startRun(s){
 const a=emptyRun();
 a.partial=s.removed>0;
 a.pieces=[...s.owned];
 a.royalty=s.retiredUnits;
 for(const b of s.books){
   a.press+=b.goal;a.library+=Number(b.goal>=500);
   a.length=Math.max(a.length,b.goal);a.royalty+=b.units;
 }
 a.current=a.royalty;
 a.ink=a.press+s.carry+(s.legacy||s.words<s.goal?s.words:0);
 a.ever=earned(a);a.unread=[...a.ever];
 return a;
}
function readRun(raw,s){
 if(raw.version<11)return startRun(s);
 const a=raw.achievements,out=emptyRun();
 for(const k of ['ink','press','library','length','royalty','current','priorBooks']){
   if(!natural(a?.[k]))throw Error('Logros inválidos');
   out[k]=a[k];
 }
 if(a.priorBooks>s.books.length||a.current>a.royalty||a.royalty%STEP||a.current%STEP||a.length>a.press||a.library*500>a.press||
    typeof a.partial!=='boolean'||typeof a.restarted!=='boolean')throw Error('Progreso inválido');
 out.partial=a.partial;out.restarted=a.restarted;
 for(const k of ['pieces','ever','unread']){
   const list=a[k];
   if(!Array.isArray(list)||new Set(list).size!==list.length||
      list.some(id=>k==='pieces'?!(raw.version>=17&&id==='beret')&&!s.owned.includes(id):!awardIds.has(id)))throw Error('Registro inválido');
   out[k]=[...list];
 }
 // A lower price applies only to future unlocks. Retain original receipts across resets.
 const receipts=raw.version>=21? a.protectedPrizes :raw.version>=13?out.ever.filter(protectedPrize):undefined;
 if(receipts!==undefined){
   if(!Array.isArray(receipts)||new Set(receipts).size!==receipts.length||
      receipts.some(id=>!out.ever.includes(id)||!protectedPrize(id)))throw Error('Premios inválidos');
   if(receipts.length)out.protectedPrizes=[...receipts];
 }
 if(raw.version>=32)for(const key of ['sales','readers']){
   if(a[key]!==undefined){if(!natural(a[key]))throw Error('Recepción inválida');out[key]=a[key];}
 }
 const unlocked=earned(out);
 if(raw.version<21){
   if([...out.ever,...out.unread].some(id=>!legacyAwards.has(id)))throw Error('Historial incompatible');
   for(const id of unlocked)if(!legacyAwards.has(id)){out.ever.push(id);out.unread.push(id);}
 }
 if(unlocked.some(id=>!out.ever.includes(id))||out.unread.some(id=>!unlocked.includes(id)))throw Error('Historial incompleto');
 return out;
}
// The ledger stores paid IDs. Migrations subtract the payout for the source format.
const literaryGroups=['ink','press','library','length','royalty','epic','sales','readers'];
const literaryIds=new Set(awards.filter(x=>literaryGroups.includes(x.f.id)).map(x=>x.id));
const newPrizes={sales:[500],readers:[800],
 epic:[1500,2500,3500,5000,7500],styles:[150,400,1200,2500,5000],
 closet:[100,250,500,900,1600],bench:[100,250,500,800,1200],
 estates:[600,900,1200,1600,2500],gallery:[500,1000,1800,3000,7500]
};
const legacyAwards=new Map(awards.filter(x=>!newPrizes[x.f.id]).map(x=>[x.id,x.index]));
const shoppingPrizes={collection:[10,40,100,300,700],workshop:[10,30,75,180,400],rooms:[100,200,400,700,1000]};
const awardPrices=new Map(awards.map(x=>[x.id,(newPrizes[x.f.id]||shoppingPrizes[x.f.id]||
 (literaryIds.has(x.id)?[50,150,400,1000,4500]:[50,150,400,1000,3000]))[x.index]]));
const format20Prize=id=>[50,150,400,1000,3000][legacyAwards.get(id)];
const protectedPrize=id=>format20Prize(id)>awardPrices.get(id);
function awardedValue(a,id){return a.protectedPrizes?.includes(id)?format20Prize(id):awardPrices.get(id);}
const ranks=[
 [0,'Novata','Novato','Novice',0],
 [2,'Aprendiz','Aprendiz','Apprentice',500],
 [5,'Promesa literaria','Promesa literaria','Literary prospect',2500],
 [8,'Escritora emergente','Escritor emergente','Emerging writer',5000],
 [12,'Conocida','Conocido','Recognized writer',10000],
 [16,'Estrella ascendente','Estrella ascendente','Rising star',25000],
 [20,'Reconocida','Reconocido','Established writer',50000],
 [25,'Aclamada','Aclamado','Acclaimed writer',100000],
 [30,'Best Seller','Best Seller','Bestseller',200000],
 [35,'Maestra de la pluma','Maestro de la pluma','Master of the pen',350000],
 [40,'Ícono literario','Ícono literario','Literary icon',500000],
 [45,'Escritora legendaria','Escritor legendario','Legendary writer',1000000]
];
function priorRank(ids){
 const literary=ids.filter(id=>literaryIds.has(id)).length;
 if(ids.length>=25&&literary>=10)return 11;
 return [0,2,4,5,7,8,9][[3,6,10,14,18,22].filter(n=>ids.length>=n).length];
}
function readRecord(raw,s){
 const a=s.achievements;
 const kept=s.books.reduce((n,b)=>n+b.goal,0);
 if(!raw||raw.version<23){
   // Books retained at the last restart and publications since it are disjoint.
   const known=s.books.slice(0,a.priorBooks).reduce((n,b)=>n+b.goal,a.press);
   const words=Math.max(known,kept);
   if(!natural(words))throw Error('Total inválido');
   return {words,floor:raw?.version>=12?priorRank(raw.achievements.ever):0,
     partial:!!(s.removed&&(a.partial||a.restarted)),pins:[],dates:{}};
 }
 const r=raw.record;
 if(!natural(r?.words)||r.words<kept||!natural(r.floor)||r.floor>=ranks.length||
   typeof r.partial!=='boolean'||!Array.isArray(r.pins)||r.pins.length>3||
   r.pins.some(id=>!awardIds.has(id))||new Set(r.pins).size!==r.pins.length||
   !r.dates||typeof r.dates!=='object'||Array.isArray(r.dates)||
   Object.entries(r.dates).some(([id,d])=>!a.ever.includes(id)||!natural(d)||d>3000000))throw Error('Carrera inválida');
 if(r.showProgress!==undefined&&typeof r.showProgress!=='boolean')throw Error('Preferencia de carrera inválida');
 return {words:r.words,floor:r.floor,partial:r.partial,pins:[...r.pins],dates:{...r.dates},...(r.showProgress?{showProgress:true}:{})};
}
function prizeTotal(ids){return ids.reduce((sum,id)=>sum+awardPrices.get(id),0);}
function addPrizes(s,ids,paid=0){
 const coins=s.coins+(prizeTotal(ids)-paid);
 if(!natural(coins))throw Error('Saldo fuera de rango');
 s.coins=coins;
}
function rankName(i,gender){
 return ranks[i][language==='en'?3:gender==='M'?2:1];
}
function standing(s){
 const ids=s.achievements.ever,count=ids.length,literary=ids.filter(id=>literaryIds.has(id)).length;
 const {words,floor}=s.record;
 let earnedIndex=0;
 while(earnedIndex+1<ranks.length&&count>=ranks[earnedIndex+1][0]&&words>=ranks[earnedIndex+1][4])earnedIndex++;
 const index=Math.max(earnedIndex,floor);
 return {count,literary,index,words,protected:index>earnedIndex,title:rankName(index,s.gear.gender),paid:ids.reduce((sum,id)=>sum+awardedValue(s.achievements,id),0)};
}
function track(s,patch){
 const a={...s.achievements,...patch};
 // Ink changes on each word. Other categories only change on explicit actions.
 let crossed;
 if(Object.hasOwn(patch,'ink')){
   crossed=inkAwards.filter(x=>a.ink>=x.target&&s.achievements.ink<x.target).map(x=>x.id);
 }else{
   const previous=new Set(earned(s.achievements));
   crossed=earned(a).filter(id=>!previous.has(id));
 }
 if(crossed.length)a.unread=[...a.unread,...crossed];
 if(crossed.length){
   const fresh=crossed.filter(id=>!a.ever.includes(id));
   if(fresh.length){
     addPrizes(s,fresh);a.ever=[...a.ever,...fresh];
     const dates={...s.record.dates},day=dayOf(civil(new Date()));
     for(const id of fresh)dates[id]=day;
     s.record={...s.record,dates};
   }
 }
 s.achievements=a;
}
function collect(s,keys){
 const pieces=[...new Set([...s.achievements.pieces,...keys.filter(id=>s.owned.includes(id))])];
 if(pieces.length!==s.achievements.pieces.length)track(s,{pieces});
}
function awardRows(a,family='all',filter='all'){
 const m=metrics(a);
 const rows=awards.filter(x=>family==='all'||x.f.id===family).map(x=>{
   const value=Math.min(m[x.f.id],x.target);
   return {...x,value,done:value===x.target,ratio:value/x.target};
 });
 if(filter==='near')return rows.filter(x=>!x.done).sort((a,b)=>b.ratio-a.ratio);
 return rows.filter(x=>filter==='all'||x.done===(filter==='done'));
}

function restore(raw){
 const s=restoreCore(raw);readDiary(s,raw);
 if(raw?.version>=30&&raw.focusMode!==undefined)s.focusMode=readFocusMode(raw.focusMode);
 if(raw?.version>=29&&raw.sprint!==undefined)s.sprint=readSprint(raw.sprint);
 if(raw?.version>=28&&raw.rival!==undefined)s.rival=readRival(raw.rival);
 s.achievementPopup=raw?.version>=11?raw.achievementPopup:false;
 if(typeof s.achievementPopup!=='boolean')throw Error('Preferencia inválida');
 s.achievements=readRun(raw||defaults,s);
 s.record=readRecord(raw,s);restoreGifts(s,raw);
 // Historical credit lasts until the next achievement reset. It is never inventory.
 if(raw?.version<17&&s.owned.includes('beret')){
   s.owned=s.owned.filter(id=>id!=='beret');
   if(!natural(s.coins+260))throw Error('Saldo fuera de rango');
   s.coins+=260;
 }
 // Migration grants only replacement pieces, without awarding progress or changing the equipped kit.
 if(raw&&raw.version<22){
   const room=s.gear.room,prior=previousShelf[room];
   if(s.gear.bookcase==='autoCase'&&roomShelf[room]!==prior&&s.owned.includes(prior))s.gear.bookcase=prior;
   importStudies(s,raw.version);
 }
 if(raw?.version>=25&&raw.quests!==undefined)s.quests=readQuests(raw.quests);
 s.history=raw?.version>=13?readHistory(raw.history):emptyHistory();
 if(raw&&raw.version<21){
   const paid=raw.version===12?[10,25,50,100,200]:[50,150,400,1000,3000];
   const prior=raw.version<12?0:raw.achievements.ever.reduce((n,id)=>n+paid[legacyAwards.get(id)],0);
   const protectedDifference=(s.achievements.protectedPrizes||[]).reduce((n,id)=>n+format20Prize(id)-awardPrices.get(id),0);
   addPrizes(s,s.achievements.ever,prior-protectedDifference);
 }
 return s;
}
function restoreCore(raw) {
  if(raw==null)raw={...defaults};
  if (![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32].includes(raw.version) || !valid(raw.name,32) || !valid(raw.title,90) ||
      !natural(raw.goal) || raw.goal<1 || raw.goal>9999999 ||
      !natural(raw.words) || raw.words>raw.goal ||
      !Object.hasOwn(corners,raw.corner) || !Object.hasOwn(sizes,raw.size) ||
      typeof raw.mini!=='boolean' || typeof raw.motion!=='boolean') throw Error('Estado incompatible');
  const base=Object.fromEntries(Object.keys(defaults).map(k=>[k,raw[k]]));
  base.version=32;
  if(raw.version>=20&&raw.favorites!==undefined){
    const list=raw.favorites;
    if(!Array.isArray(list)||new Set(list).size!==list.length||
       list.some(id=>typeof id!=='string'||!shopIds.includes(id)||items.get(id)?.slot==='gender'))throw Error('Favoritos inválidos');
    if(list.length)base.favorites=[...list];
  }
  if(raw.version>=19&&raw.pausedEffects!==undefined){
    const keys=raw.pausedEffects;
    if(!Array.isArray(keys)||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'||!Object.hasOwn(motionGroups,k)))throw Error('Animaciones inválidas');
    if(keys.length)base.pausedEffects=[...keys];
  }
  base.language=raw.version<9?'es':raw.language;
  base.contrast=raw.version<9?false:raw.contrast;
  if(!['es','en'].includes(base.language)||typeof base.contrast!=='boolean')throw Error('Idioma inválido');
  base.transfer=raw.version<8?true:raw.transfer;
  base.retiredUnits=raw.version<8?0:raw.retiredUnits;
  base.removed=raw.version<8?0:raw.removed;
  if(typeof base.transfer!=='boolean'||!natural(base.retiredUnits)||base.retiredUnits%STEP||!natural(base.removed))throw Error('Preferencias inválidas');
  Object.assign(base,wardrobe(raw.version>=4?raw:null));
  if(raw.version===1)return {...base,books:[],coins:0,ticks:0,shortWords:0,carry:0,legacy:raw.words===raw.goal};
  if(!Array.isArray(raw.books)||!Number.isFinite(raw.coins)||raw.coins<0||!natural(raw.carry)||
     typeof raw.legacy!=='boolean'||(raw.words<raw.goal&&((raw.version<8&&raw.carry)||raw.legacy)))throw Error('Estado inválido');
  const old=raw.version===2;
  if(!old&&(!natural(raw.coins)||!natural(raw.ticks)||raw.ticks>=TICKS||
     !natural(raw.shortWords)||raw.shortWords>=500))throw Error('Saldo inválido');
  const books=raw.books.map(({title,goal,units,date,seed,launch},index)=>{
    if(raw.version>=32&&launch!==undefined&&(!natural(launch)||launch>=ranks.length))throw Error('Rango editorial inválido');
    if(!valid(title,90)||!natural(goal)||!goal||goal>9999999||!natural(units)||(old?!units:units%STEP!==0||(!units&&goal>=500))||
       !(date===null || (typeof date==='string' && Number.isFinite(Date.parse(date)))))throw Error('Obra inválida');
    // Grandfather existing royalties, including very small ones.
    if(raw.version>=5&&(!natural(seed)||seed>0xffffffff))throw Error('Portada inválida');
    return {title,goal,...(raw.version>=32&&launch!==undefined?{launch}:{}),seed:raw.version>=5?seed:seedFor(index),units:old?Math.ceil(units/STEP)*STEP:units,date};
  });
  const ticks=old?Math.round((raw.coins%1)*TICKS):raw.ticks;
  return {...base,books,coins:Math.floor(raw.coins)+Math.floor(ticks/TICKS),ticks:ticks%TICKS,
    shortWords:old?0:raw.shortWords,carry:raw.carry,legacy:raw.legacy};
}
// Before the first v12 write, keep the original file in the plugin directory.
// Never overwrite an older backup. Abort if the new copy cannot be read back.
const priorVersion=v=>({1:'0.1',2:'0.2',3:'0.2.1',4:'0.3',5:'0.4',6:'0.5',7:'0.6',8:'0.7',9:'0.8',10:'0.9.0',11:'0.9.1',12:'0.9.2',13:'0.9.3',14:'0.9.4',15:'0.9.4.1',16:'0.9.5',17:'0.9.5.1',18:'0.9.6',19:'0.9.7',20:'0.9.8-0.9.9.1',21:'0.9.9.2-0.9.9.3',22:'0.9.9.4-0.9.9.7',23:'0.9.9.8-0.9.9.8.1',24:'0.10.0-0.10.1',25:'0.11.0',26:'0.12.0-0.13.0',27:'0.14.0',28:'0.15.0',29:'0.16.0',30:'0.17.0',31:'0.18.0'})[v];
async function backupPrevious(plugin,raw){
  const io=plugin.app.vault.adapter;
  const dir=plugin.manifest.dir;
  if(!dir)throw Error('Directorio desconocido');
  const original=await io.read(dir+'/data.json');
  if(JSON.stringify(JSON.parse(original))!==JSON.stringify(raw))throw Error('Cambio externo');
  const prefix=dir+'/data-v'+priorVersion(raw.version);
  let path=prefix+'.backup.json';
  if(await io.exists(path)){
    if(await io.read(path)===original)return;
    path=prefix+'-'+Date.now()+'.backup.json';
    if(await io.exists(path))throw Error('Respaldo existente');
  }
  await io.write(path,original);
  if(await io.read(path)!==original)throw Error('Copia incompleta');
}
const fmt = n => integer.format(n);
function el(parent,tag,cls,text) {
  const e = parent.ownerDocument.createElement(tag);
  if(cls) e.className=cls;
  if(text!=null) e.textContent=text;
  parent.appendChild(e);
  return e;
}
function button(parent,label,icon,action) {
  const b=el(parent,'button','camena-btn');
  b.type='button'; b.title=label; b.setAttribute('aria-label',label);
  if(icon) setIcon(b,icon);
  else b.textContent=label;
  b.onclick=action;
  return b;
}
// Static illustration. No note content or preferences are interpolated into SVG.
const scene = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 181" aria-hidden="true">
<g fill="none" stroke="#221e1a" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">
<path stroke-width="2" d="M34 169Q167 168 322 169"/>
<path d="M101 168L103 128 94 72Q95 68 101 70L110 122 149 122 149 129 103 128M112 129L109 168M141 129L145 168"/>
<path d="M135 69Q116 103 119 121L174 126 184 165 198 165M123 121L161 135 166 167 178 167"/>
<path fill="#fff9ed" d="M144 94Q202 93 266 94L266 102 144 103ZM153 103L152 168 160 168 161 103M248 103L249 168 257 168 256 103"/>
<path fill="#fffdfa" stroke-width="2" d="M168 98L184 89 234 90 224 99Z"/>
<!--head-->
<path d="M134 75L152 94 177 93" class="cmn-fararm"/>
<g class="cmn-arm"><path d="M135 74Q143 84 158 88L195 83"/>
<path fill="#e3ba78" stroke-width="2" d="M183 64L187 62 204 89 205 95 200 91Z"/>
<path stroke-width="1.6" d="M186 69L190 67M200 90L204 88"/></g>
<path class="cmn-ink" stroke-width="1.3" d="M181 96L187 95 190 96 197 95"/>
<g class="cmn-cheer"><path d="M134 76L110 64 94 43M139 77L175 76 195 51"/></g>
<g class="cmn-dream" stroke-width="1.8"><circle cx="190" cy="39" r="2"/><circle cx="198" cy="31" r="3"/><circle cx="210" cy="21" r="5"/></g>
<path class="cmn-stars" stroke="#ab6d22" stroke-width="2" d="M204 23V41M195 32H213M220 48V58M215 53H225M76 53V65M70 59H82"/>
</g></svg>`;

// All paths and colors below come from local constants. No user text enters SVG.
// Side view, in local scene coordinates. The work surface is always at y=94.
// The center stays light enough to read the silhouette at 206 px wide.
// Accents share the coordinates and stacking order of the illustrated part.
// No IDs, timers or JS frame callbacks: the stylesheet gates each channel.
function detailFx(channel,id,body){
  return body?'<g class="cmn-fx cmn-fx-'+channel+'" data-fx="'+id+'" stroke="none">'+body+'</g>':'';
}
function detailArt(id,highlight=''){
  const gold='#ffe391',cyan='#73ffff',pink='#ff94c4',mint='#79ffaf',fire='#ff903f',ice='#c5baff';
  const phase=i=>' class="cmn-phase'+i+'"';
  const trace=(d,c=gold,i=0,w=2)=>'<g'+phase(i)+'><path class="cmn-travel" pathLength="100" fill="none" stroke-linecap="round" stroke="'+c+'" stroke-width="'+w+'" d="'+d+'"/></g>';
  const star=(x,y,c=gold,i=0,r=1)=>'<g transform="translate('+x+' '+y+') scale('+r+')"'+phase(i)+'><g class="cmn-flare"><circle r="7" fill="'+c+'" opacity=".28"/><path fill="'+c+'" d="M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z"/><circle r="1.9" fill="#fff"/></g></g>';
  const drift=(x,y,c,i=0)=>'<g'+phase(i)+'><g class="cmn-mote"><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'" opacity=".32"/><circle cx="'+x+'" cy="'+y+'" r="1.9" fill="'+c+'"/></g></g>';
  const orbit=(x,y,a,b,angle,c)=>'<g transform="rotate('+angle+' '+x+' '+y+')"><ellipse class="cmn-orbit" pathLength="100" cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-width="3"/></g>';
  const scan=(x,y,w,c)=>'<path class="cmn-raster" stroke="'+c+'" stroke-width="2.5" d="M'+x+' '+y+'h'+w+'"/>';
  switch(id){
  case 'moonWolf':return star(130,28)+drift(99,55,ice,1)+trace('M126 18C102 15 104 47 129 39','#fffbd8',2);
  case 'solarLob':return star(120,35)+trace('M117 44Q110 55 119 65','#fff',1)+star(98,92,gold,2);
  case 'firefly':return drift(83,76,mint)+drift(92,42,gold,1)+drift(112,59,mint,2)+star(115,39,mint,3);
  case 'icePixie':return trace('M87 29L102 28 97 12 121 28','#fff')+star(114,31,cyan,1);
  case 'signalWolf':return trace('M85 16L100 42 109 44 102 65 95 72','#fff')+trace('M114 51L78 90 98 81 89 105 120 83','#ff7488',1)+star(85,16,pink,2);
  case 'matrixLob':return trace('M86 49V72M92 46V83M98 57V70',mint)+trace('M123 49V64L115 71V84','#fff',2)+scan(84,49,17,mint);
  case 'plasmaMullet':return trace('M79 22L96 40 74 61 106 54 85 83',mint)+trace('M106 27L134 7 158 12 130 23','#fff',1)+star(99,15,mint,2);
  case 'rubyBob':return trace('M116 24L84 31 98 54 80 75 113 67','#ff495c')+scan(112,51,19,'#ffddd5')+star(111,37,pink,2);
  case 'prismCut':return trace('M104 32L141 9 165 16 134 35 115 58',cyan,0,3)+trace('M141 9L134 35 115 58','#fff',2)+star(134,35,ice,1);
  case 'sideFin':return trace('M108 32L99 9 129 17 146 4 147 16 174 12 166 23 182 30',fire,0,3)+trace('M99 9L129 17 146 4','#fff',1)+star(129,17,gold,2);
  case 'neon':return trace('M104 37L135 10 159 11 170 19',cyan,0,3)+trace('M114 42L103 73 115 61','#fff',2)+star(159,11,cyan,1)+drift(99,61,cyan,3);
  case 'crest':return trace('M104 17L121 22 116 5 140 17 149 2 157 15 175 6 170 22 182 30',cyan,0,3)+trace('M116 5L140 17 149 2 157 15','#fff',1)+star(157,15,cyan,2)+drift(108,33,cyan,3);
  case 'lunaBraid':return star(151,27)+star(119,32,ice,2)+trace('M110 48L107 57 104 66 101 75 98 84 95 93 93 102',ice,1,3)+star(94,102,gold,3,.7);
  case 'wanderer':return trace('M103 61Q91 69 89 81M110 60Q116 79 101 94','#fff')+star(104,51)+drift(85,82,ice,2);
  case 'phoenix':return drift(99,42,fire)+drift(111,34,gold,1)+drift(90,59,fire,2)+star(111,34,gold,3);
  case 'antler':return star(117,33,mint)+drift(103,34,gold,1)+drift(124,37,mint,2);
  case 'comet':return trace('M111 31L93 35 110 43 95 55',gold)+drift(87,65,gold,1);
  case 'stormBoy':return trace('M88 16L101 31 83 43 106 45 97 61','#dfefff');
  case 'victoria':return trace('M117 44Q121 28 148 22','#fff4cf')+trace('M106 54Q91 64 109 76Q116 85 104 91',gold,2);
  case 'lord':return trace('M116 22C134 9 148 18 156 10C173 0 190 24 175 34','#fff3cd')+trace('M105 56Q114 51 113 40',gold,2);
  case 'starTwins':return star(106,28)+drift(95,45,pink,1);
  case 'lotus':return star(102,30,pink)+drift(95,40,pink,1);
  case 'babylon':return star(145,24)+trace('M123 24H151',gold,2);
  case 'elfWeave':return star(152,31)+drift(105,64,mint,2);
  case 'elfRanger':return star(116,42,mint)+drift(98,57,gold,1);
  case 'jadeBlade':return star(108,29,mint)+drift(99,46,mint,2);
  case 'marcel':return trace('M111 38Q119 18 142 24Q159 33 167 24','#fff6e4',0,3);
  case 'pompadour':return trace('M110 34C124 18 139 34 157 15Q172 6 175 19','#fff6e4',0,3);
  case 'messy':case 'sunAfro':case 'curls':case 'roundAfro':case 'crownWeave':case 'cornrows':case 'wolf':case 'cloudCurls':case 'highAfro':case 'butterfly':
    return trace(highlight||'M115 33Q130 12 155 22','#fff3dc',0,2.2);
  case 'visor':return trace('M150 51L175 49','#fff');
  case 'aurora':return trace('M123 74L86 61 98 89 76 121 111 110',cyan,0,3)+trace('M117 75L101 109 94 134 124 116',pink,2,3)+scan(88,100,20,cyan)+drift(86,117,ice,1);
  case 'pulse':return trace('M113 70V84L104 89 102 108',cyan,0,3)+star(102,108,mint,1,.8);
  case 'emberCoat':return trace('M111 88L94 102 109 98 99 116 120 103',gold)+drift(86,107,fire)+drift(93,124,gold,1)+drift(105,110,fire,2);
  case 'starMantle':return trace('M96 112L104 101 112 89','#fffac2',1,1.5)+star(104,101)+star(96,112,ice,1,.8)+star(112,89,cyan,2,.7);
  case 'knight':return trace('M95 119L115 112 119 120','#fff')+star(115,112,gold,2,.7);
  case 'ranger':return trace('M91 111Q109 92 107 79',mint)+drift(94,118,mint,1);
  case 'laceDress':return trace('M95 121L112 114 112 122 125 114',pink);
  case 'detective':return trace('M108 96L101 118','#fff5cc');
  case 'kimono':return star(107,101,pink,1,.8);
  case 'hearth':return drift(308,127,fire)+drift(317,123,gold,1)+drift(324,129,fire,2);
  case 'abbeyRoom':return star(194,34)+drift(286,65,gold,1)+drift(318,82,gold,2);
  case 'moon':return star(300,20,ice)+star(318,70,gold,2,.7);
  case 'station':return orbit(309,47,50,8,-23,cyan)+trace('M245 13L210 35','#fff',2);
  case 'dome':return orbit(301,51,53,9,-20,'#fff6c0')+trace('M247 12L196 47',cyan,2)+star(331,84,cyan,1);
  case 'rain':return trace('M228 17L218 65M310 33L300 70','#eaffff');
  case 'river':case 'alex':return trace('M272 89h46M313 106h22','#fffad1')+trace('M201 102h31M274 109h39','#fff',2);
  case 'scribe':return trace('M268 62L307 33 345 62 307 93Z',gold)+drift(279,86,gold,2);
  case 'alchemy':return trace('M195 18L212 29 234 15 250 27 227 42 212 29','#fffad9')+star(234,15)+star(227,42,ice,2)+drift(289,47,gold,1);
  case 'pressroom':return trace('M326 18L278 30','#ffe2bc')+star(344,53,gold,2,.6);
  case 'tide':return trace('M14 119Q23 110 32 119T50 119T68 119',cyan);
  case 'illuminated':return star(41,117,gold)+star(19,116,ice,2,.6);
  case 'atlas':return orbit(41,117,23,9,-25,gold)+star(41,117,cyan,1);
  case 'eclipse':return orbit(242,27,18,6,-28,gold);
  case 'roseLamp':return star(243,25,gold,1);
  case 'retort':return drift(249,76,mint)+drift(254,81,ice,2);
  case 'orrery':return orbit(250,75,15,6,-24,cyan);
  case 'stellar':return trace('M7 10V135',cyan)+trace('M74 135V10',cyan,2);
  case 'lunar':return star(47,112)+star(18,118,ice,2,.7)+star(62,118,gold,1,.7);
  case 'gothic':return star(7,31)+star(74,59,gold,1)+star(7,94,gold,2);
  case 'archive':return trace('M9 58.5H73','#fff4c6')+trace('M9 92.5H73',gold,2);
  case 'pilot':return trace('M85 74L102 122H142',cyan);
  case 'throne':return star(96,62);
  case 'lantern':return star(337,44,gold,0,1.45)+drift(335,47,gold,1);
  case 'prism':return trace('M342 18L353 34 342 56 331 34Z','#fff')+star(342,34,cyan,2);
  case 'projector':return scan(331,113,24,cyan)+star(343,123,cyan,2);
  case 'ring':return orbit(234,19,26,6,0,'#fff');
  case 'stained':return star(248,37,gold);
  case 'biome':return drift(22,137,cyan)+drift(38,132,mint,1);
  case 'vials':return star(12,16,mint,0,.6)+star(42,16,ice,1,.6)+star(72,16,cyan,2,.6);
  case 'runes':return Array.from({length:8},(_,i)=>star(156+i*14,103,i%2?cyan:gold,i,.8)).join('');
  case 'carved':return star(180,110,gold,0,.7)+star(229,110,gold,2,.7);
  case 'lectern':return trace('M145 102H265','#fff')+star(205,144,gold,2);
  case 'holoDesk':return trace('M229 106L201 160H213L242 106','#fff',0,3)+trace('M145 96H264',cyan,2,3);
  case 'curve':return trace('M206 102Q170 161 248 164',cyan,0,3)+trace('M248 164Q170 161 206 102','#fff',2);
  case 'crystal':return trace('M251 86L246 69 256 56 265 69 261 86',ice)+star(256,64,ice,2);
  case 'orb':return orbit(246,76,14,3,0,cyan)+star(245,74,cyan,2,.7);
  case 'speakers':return scan(233,76,11,cyan)+scan(251,76,11,pink);
  case 'spell':return drift(201,78,ice)+drift(219,70,pink,1)+star(215,46,ice,2)+trace('M204 88L213 54','#fffada');
  case 'hologram':return scan(189,49,16,cyan)+scan(217,54,10,'#fff')+trace('M161 96L177 87H225',cyan,2);
  case 'tablet':return trace('M179 92Q188 85 192 90T205 91','#fff');
  case 'laptop':return star(215,69,cyan,0,.85)+trace('M175 93H207',cyan,2);
  case 'eink':return scan(191,52,30,'#68dbce')+trace('M180 88H206','#fff',2);
  case 'typewriter':return trace('M197 55H217M196 59H211','#b99866')+star(220,74,gold,2,.7);
  case 'portable':return trace('M197 61H217M197 65H211','#bd8763')+star(223,74,gold,2,.7);
  default:return '';
  }
}
function roomDetail(id){return detailFx('room',id,detailArt(id));}

// Wall, floor, seams, rug and border. Pigments tint the architecture only.
const roomPaint={
 eternity:['#352f54','#332847','#887495','#57426b','#f0c675'],
 attic:['#f7e3bf','#c58b59','#93603e','#cf8654','#ffe1a4'],
 hearth:['#f2c386','#935633','#653d2b','#ab4630','#ffcf77'],
 abbeyRoom:['#d4b897','#977969','#624d47','#345655','#ffcf77'],
 station:['#6685af','#3f506b','#7793ac','#284863','#7de1df'],
 rain:['#88aa91','#705a43','#473c32','#285c53','#e6cb83'],
 alex:['#edbe83','#b77948','#854a31','#1a616b','#ffdb81'],
 scribe:['#d6a06f','#844b3f','#54302c','#702f43','#ffca70'],
 river:['#f2cb99','#ac7857','#795038','#286977','#ffe3a1'],
 alchemy:['#674473','#453054','#86639a','#733e68','#ffe093'],
 pressroom:['#697892','#27354a','#536683','#345270','#faca87'],
 dome:['#486d99','#1f304f','#446588','#244968','#90f6fc']
};
function wallTint(base,bg){
  if(bg===items.get('ivory').color)return base;
  // Retain the luminance of nighttime rooms when applying pastel pigments.
  const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
  const pigment=rgb(bg),peak=Math.max(...pigment);
  return '#'+rgb(base).map((v,i)=>Math.round(v*(pigment[i]/peak)**2.4).toString(16).padStart(2,'0')).join('');
}
function setting(g,books,bg){
  const cozy=g.room==='hearth',castle=g.room==='abbeyRoom',space=g.room==='station';
  const newRoom=['rain','alex','scribe','alchemy','pressroom','river','dome'].includes(g.room);
  const eternal=g.room==="eternity",advanced=eternal||cozy||castle||space||newRoom;
  const edge=space?'#192542':'#392721',gold='#ffcf77';
  const p=(d,f='none',w=1.6,c=edge)=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>';
  const rect=(x,y,w,h,f,r=0,l=1.4,c=edge)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+l+'"/>';
  const oval=(x,y,a,b,f,l=1.4,c=edge)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+l+'"/>';
  const glow=(x,y,r,col)=>[1,.76,.48,.28].map(k=>'<circle cx="'+x+'" cy="'+y+'" r="'+r*k+'" fill="'+col+'" stroke="none" opacity=".14"/>').join('');
  const star=(x,y,r,color)=>p('M'+x+' '+(y-r)+'v'+2*r+'m-'+r+' -'+r+'h'+r*2,'none',1.1,color);
  const flame=(x,y)=>'<g class="cmn-flame">'+p('M'+x+' '+y+'q-5 -2 0 -10q5 8 0 10','#ffdc62',1,'#ce592e')+'</g>';
  let wall='',chair='',desk='',pet='',objects='',surface='',pen='';
  const palette=roomPaint[g.room];
  const plaster=palette?wallTint(palette[0],bg):bg;
  const night=['dome','pressroom','alchemy'].includes(g.room);
  if(palette){
    const [,floor,seam,rug,braid]=palette;
    if(advanced)wall+=rect(0,0,360,144,plaster,0,0);
    wall+='<g data-floor="'+g.room+'">'+rect(0,144,360,37,floor,0,1.8);
    for(let x=-20;x<390;x+=37)wall+=p('M'+x+' 144l'+(x-170)*.15+' 37','none',1,seam);
    if(!night)wall+=p('M0 157H360M0 174H360','none',.9,seam);
    wall+='</g>';
    if(g.room==='attic'){
      wall+=rect(0,137,360,7,seam,0,1)+oval(218,169,82,9,rug,1.6,braid)+oval(218,169,76,6,'none',1,braid);
    }else if(!night){
      wall+=oval(183,163,142,16,rug,1.6,braid)+oval(183,163,132,12,'none',1,braid);
      for(let i=0;i<17;i++)wall+=p('M'+(70+i*14)+' 163l5 -4 5 4 -5 4Z','none',1,braid);
    }
  }
  if(advanced){
    if(eternal){
      wall+=rect(0,0,360,144,'#393352',0,0);
      for(const x of [89,179,269]){
        wall+='<g transform="translate('+x+' 0)">'+p('M0 132V51Q0 16 40 4Q80 16 80 51V132Z','#161e42',3,gold)+p('M5 129V52Q5 19 40 10Q75 19 75 52V129Z','#343968',1.1,'#c4a2d4');
        for(let j=0;j<13;j++)wall+=star(11+(j*31+x)%56,33+(j*17+x)%68,j%3?1.2:3,gold);
        wall+=p('M5 95Q21 71 39 91T75 77V130H5Z','#73649c',0)+p('M5 109Q28 89 41 104T75 97V130H5Z','#524677',0)+p('M5 114H75M40 12V129','none',1,'#dcb58d')+'</g>';
      }
      wall+=glow(308,54,38,gold)+oval(308,54,23,23,'#51466d',2,gold)+oval(308,54,19,19,'none',1,gold)+p('M308 37V54L321 62M298 54H318M308 44V64','none',1.7,gold)+star(308,54,4,'#fff4ce');
      for(let j=0;j<12;j++){const a=j*Math.PI/6;wall+=oval(308+16*Math.sin(a),54+16*Math.cos(a),1,1,gold,0);}
      wall+=rect(82,131,278,12,'#564262',1,1.2,gold)+p('M82 137H360','none',1,gold);
    }else if(!space&&!newRoom){
      for(let y=0;y<145;y+=19){
        if(castle)for(let x=80-(y%2)*16;x<360;x+=34)wall+=rect(x,y,34,19,x<260?'none':'#957e79',3,.85,'#785948');
        else wall+=p('M82 '+y+'h190','none',.6,'#ce9057');
      }
      wall+=p('M76 0H360V8H238Q216 9 195 25L183 25L201 8H76Z M81 0L111 0 81 36Z','#693e29');
    }
  }
  if(cozy){
    wall+=p('M178 84V49A44 44 0 0 1 266 49V84Z','#553521',2.6);
    wall+=p('M184 78V50A38 38 0 0 1 260 50V78Z','#223a56',1.5,'#e8a459');
    wall+=oval(235,29,9,9,'#ffedc2',0);
    for(let j=0;j<17;j++)wall+=p('M'+(188+j*11%69)+' '+(37+j*19%33)+'l-2 4','none',.85,'#91bbdb');
    for(let j=0;j<6;j++)wall+=p('M'+(184+12*j)+' 78l6 -'+(19+j%3*6)+' 6 '+(19+j%3*6)+'Z','#122a38',0);
    wall+=p('M222 12V80M183 48H261M196 24V79M248 24V79','none',2.4,'#895439')+rect(175,80,94,6,'#a56334');
    wall+=rect(271,63,88,82,'#ad6041',2);
    for(let j=0;j<5;j++)wall+=p('M272 '+(78+j*13)+'h86m-70 -12v12m24 -12v12m23 -12v12','none',1,'#6a3729');
    wall+=p('M284 140V107A31 31 0 0 1 346 107V140Z','#351e21',5,'#e19457');
    wall+='<g class="cmn-fire">'+glow(315,117,36,'#ff9028')+p('M293 132Q281 110 305 97L304 112Q318 101 316 85Q343 108 335 130Z','#ef6b2c',1,'#f6a64a')+p('M302 132Q299 119 313 106L315 119 326 108Q336 133 323 133Z','#ffdf67',0)+'</g>';
    wall+=p('M295 136L334 129M296 129L335 136','none',5,'#593226')+rect(267,59,93,9,'#71391e')+rect(271,139,87,7,'#754129');
    wall+=rect(302,12,36,38,'#f1b562',1,2)+rect(306,16,28,30,'#ffdf9c')+p('M318 43Q317 23 329 21M321 33Q302 16 318 34M319 39Q338 26 319 39','#697342');
    for(const x of [279,288,349])wall+=rect(x-2,47,5,12,'#ffdda0',1,1)+flame(x,47)+glow(x,43,11,gold);
    wall+=p('M85 0Q117 18 168 5Q222 19 282 2','none',1);
    for(let i=0;i<14;i++){const x=92+i*14,y=5+6*Math.abs(Math.sin(i*.55));wall+=glow(x,y,7,gold)+oval(x,y,1.8,2.4,'#fff5b9',.5);}
  }
  if(castle){
    wall+=p('M265 3H358V145H265Z','#736366');
    for(let i=0;i<8;i++)wall+=p('M265 '+(13+i*17)+'h95m-60 -16v16m33 -16v16','none',1,'#504144');
    wall+=p('M275 124V51Q278 26 311 6Q344 26 347 51V124Z','#c39661',2.4)+p('M282 117V52Q285 32 311 15Q337 32 340 52V117Z','#28546c');
    wall+=oval(311,46,18,18,'#87364c',2,'#e6bd72');
    for(let i=0;i<8;i++)wall+='<g transform="rotate('+i*45+' 311 46)">'+p('M311 45Q300 34 311 30Q322 34 311 45','#70afb0',1,'#efcc81')+'</g>';
    wall+=oval(311,46,5,5,gold)+p('M282 72L311 64 340 72M311 64V117M282 72L310 116 340 72M282 115L300 68M340 115L322 68','none',2,'#eab963');
    wall+=rect(270,121,82,7,'#bc966a');
    wall+=p('M175 6H212V54L194 67 175 54Z','#963345',2)+p('M180 8V51L194 61 207 51V8M194 16L198 29 205 34 197 37 194 50 191 37 183 34 190 29Z','none',1.6,'#f3c574');
    wall+=p('M80 3Q146 -14 173 40M251 4Q256 16 266 23','none',7,'#6e4b39');
  }
  if(space){
    wall+=p('M83 0H360V139H255L232 99H188L171 77V0Z','#172341',0);
    for(let j=0;j<43;j++)wall+=oval(183+j*47%175,4+j*19%85,j%3?1:1.6,1,'#c3e7ff',0);
    wall+=glow(309,48,44,'#888aff')+oval(309,47,28,28,'#9964bc',1.7,'#dfb7fc');
    wall+=p('M284 36Q311 23 334 37M283 54Q310 40 336 50M291 65Q310 56 328 63','none',4,'#cc88c3');
    wall+='<g transform="rotate(-23 309 47)">'+oval(309,47,50,8,'none',3,'#e8c2f8')+oval(309,47,55,11,'none',1,'#7de1e8')+'</g>';
    wall+=p('M247 138Q294 79 360 86V141Z','#377793',3,'#7bd7eb')+p('M280 122L299 113 303 100 341 97 347 109 326 121 301 124Z','#6699b2',0);
    wall+=p('M171 0Q144 111 234 136L360 139M259 0L250 88M353 0V130','none',7,'#4b6388')+p('M166 1Q143 112 236 140H360','none',2,'#8be5ea');
    wall+=rect(267,120,93,26,'#263250',5)+rect(273,126,31,6,'#72ebe8',2);
    for(let i=0;i<5;i++)wall+=oval(316+8*i,130,2,2,i%2?'#ffad82':'#70f3ff',0);
    wall+=star(225,47,4,'#f9efff')+star(274,20,4,'#e4ffff');
  }
  // Keep the left bookcase, the lower rug and a quiet patch behind the face.
  if(newRoom){
    const rain=g.room==='rain',alex=g.room==='alex',scribe=g.room==='scribe',magic=g.room==='alchemy',city=g.room==='pressroom',river=g.room==='river',orbit=g.room==='dome';
    const [trim,sky,low,light]={
      rain:['#315650','#86b2b4','#d4dca1','#fbe39c'],alex:['#955036','#e99561','#ffe7ac','#fff4ca'],
      scribe:['#624537','#6f9fad','#f5daa2','#ffe1a1'],alchemy:['#493354','#30274e','#b37dac','#ffe093'],
      pressroom:['#374058','#423c69','#c97482','#faca87'],river:['#996248','#95cde1','#ffdeb6','#fff2c5'],
      dome:['#384865','#101837','#404982','#90f6fc']
    }[g.room];
    const leaf=(x,y,k,c)=>'<g transform="translate('+x+' '+y+') rotate('+k+')">'+p('M0 0Q-9 -6 -2 -18Q7 -12 0 0Z',c,1,'#24463b')+p('M0 0L-2 -13','none',.8,'#d8d981')+'</g>';
    wall+=rect(85,0,275,144,trim,0,0)+rect(87,3,94,135,plaster,1,0);
    for(let j=0;j<7;j++)wall+=rect(89+j*13,3,11,140,trim,0,.6,trim).replace('<rect','<rect opacity=".13"');
    wall+=rect(179,3,178,123,sky,1,2);
    for(let j=1;j<=14;j++)wall+='<g opacity="'+(j/15)+'">'+rect(180,4+j*8,176,8,low,0,0)+'</g>';
    if(magic||city||orbit){
      for(let i=0;i<46;i++)wall+=oval(185+i*47%167,6+(i*i*23+i)%81,i%4?.7:1.3,.9,'#fff7da',0);
      for(const x of [199,269,328,342])wall+='<g class="cmn-nightstar">'+star(x,9+x%37,3,light)+'</g>';
    }
    if(rain||river){
      wall+=oval(302,35,14,14,light,0)+glow(302,35,33,light);
      wall+=p('M180 76Q214 22 260 60Q290 38 323 56L356 29V91H180Z',rain?'#608d78':'#7aa3a0',0);
      wall+=p('M180 83Q237 50 270 78Q318 53 356 74V95H180Z','#3e7267',0);
      wall+=rect(180,83,176,42,rain?'#96afa1':'#71acc0',0,0);
      for(let i=0;i<25;i++)wall+=p('M'+(184+i*31%150)+' '+(86+i*7%37)+'h'+(7+i%12),'none',1.2,i%3?'#d3e3d4':light);
      if(river){
        wall+='<g class="cmn-boat">'+p('M279 97H314L306 104H285Z','#a44735')+p('M295 96V62L277 93H293M298 72L310 93H298Z','#fff2cd')+'</g>';
        wall+=p('M179 1H358L355 16Q329 32 343 109L352 125H358V1M180 4Q201 28 187 76L198 124H179Z','#dc9167');
        wall+=p('M350 12Q331 44 350 89M184 16Q193 44 184 74','none',2,'#f9c58e');
      }else{
        wall+=p('M179 41L267 2L356 41M179 41H357M210 28V126M267 2V126M325 27V126M180 79H356','none',3,trim);
        wall+='<g class="cmn-drizzle">';
        for(let i=0;i<50;i++)wall+=p('M'+(186+i*31%166)+' '+(8+i*17%106)+'l-3 7','none',.9,'#d6f9ef');wall+='</g>';
        for(let j=0;j<3;j++){
          const x=280+j*28,y=117-(j%2)*9;
          wall+=p('M'+(x-10)+' '+y+'h20l-3 18h-14Z','#b56545');
          for(let k=0;k<5;k++)wall+=leaf(x,y,k*31-62,k%2?'#719858':'#46825e');
        }
        for(let i=0;i<12;i++)wall+=leaf(211+i*12,3+i%4*3,142+i*17,'#70954d');
      }
    }
    if(alex){
      wall+=oval(299,39,22,22,'#ffefaf',0)+p('M180 78L225 40 267 78 303 52 355 80V109H180Z','#cc8349',0);
      wall+=p('M225 40L209 78H267ZM303 52L291 78H343Z','#f3c880',0);
      wall+=p('M180 84Q266 72 356 83V126H180Z','#66aaa4',0);
      for(let i=0;i<10;i++)wall+=p('M'+(201+i*13)+' '+(87+i%4*7)+'h13','none',1.2,'#fbebb6');
      wall+=p('M192 4V124M255 4V124M348 4V124','none',14,'#e6b26e');
      for(const x of [192,255,348])wall+=rect(x-11,9,22,9,'#f4ce87',1)+rect(x-10,112,20,12,'#efbc70')+p('M'+x+' 22v86','none',2,'#fff0bb');
      wall+=p('M176 2H360V11H176Z','#275965');for(let i=0;i<15;i++)wall+=p('M'+(178+i*12)+' 8l5 -4 5 4','none',1.6,gold);
      for(let i=0;i<3;i++)wall+=oval(313+i*7,25+i%2*4,3,1,'none',1,trim);
    }
    if(scribe||magic){
      wall+=p('M180 95L208 69 234 81 289 52 335 68 355 52V125H180Z',magic?'#423160':'#68836c',0);
      if(magic){
        wall+=oval(297,33,17,17,'#ffe5a7',0)+oval(304,27,16,16,'#44365f',0)+glow(294,33,29,light);
        for(let i=0;i<5;i++){const x=278+i*14,y=69+(i%3)*7;wall+=rect(x,y,12,39,'#302947',0,1)+p('M'+(x-2)+' '+y+'l8 -21 8 21Z','#644575')+rect(x+4,y+5,3,7,gold,1,0);}
        wall+=p('M195 18L212 29 234 15 250 27 227 42 212 29','none',1,'#ebcf9e');
        for(const [x,y] of [[195,18],[212,29],[234,15],[250,27],[227,42]])wall+=star(x,y,4,light);
      }else{
        wall+=p('M275 112V78L303 57 329 78V112Z','#e7c098')+p('M267 79L303 51 336 79Z','#ac573b')+rect(297,84,12,23,'#6f4633',5);
        for(let i=0;i<4;i++)wall+=p('M'+(315+i*11)+' 117l8 -42 8 42Z','#385d48');
      }
      wall+=p('M177 0H360V126H345V61Q344 29 307 10Q268 31 268 61V126H252V60Q250 32 216 11Q183 33 183 60V126H177Z',trim,2);
      wall+=p('M263 118V60Q263 24 307 5Q351 28 351 60V119M258 57Q254 24 216 6Q184 25 180 46','none',2.6,'#dfa670');
      wall+=p('M307 12V118M268 62H345M270 62L307 33 345 62 307 93Z','none',1.4,trim);
      for(let i=0;i<5;i++)wall+=rect(253,54+i*14,14,13,magic?'#796191':'#bd9367',2);
    }
    if(city){
      wall+=oval(312,28,12,12,'#ffdb9c',0);
      for(let i=0;i<10;i++){
        const x=180+18*i,y=30+(i*13)%47;
        wall+=rect(x,y,17,124-y,i%2?'#303955':'#233249',0,1);
        for(let j=0;j<6;j++)for(let k=0;k<2;k++)if(y+j*10<111)wall+=rect(x+3+k*7,y+6+j*10,4,5,(i+j+k)%3?'#ffbd70':'#5799ac',0,0);
      }
      wall+=p('M180 32H356M180 82H356M263 0V126M332 0V126','none',4,trim);
      for(let i=0;i<4;i++)wall+=p('M179 '+(4+i*6)+'h177l-4 3H180Z','#717687',.9);
      wall+=p('M344 5V52','none',1.6,gold)+oval(344,53,2,3,gold);
    }
    if(orbit){
      wall+=glow(301,51,54,'#91e0fb')+oval(301,51,32,32,'#88b7cc',1.6,'#cbf4fc');
      wall+=p('M277 32Q302 41 321 29M271 45Q301 54 331 40M274 63Q297 69 329 55','none',5,'#5887aa');
      wall+='<g transform="rotate(-20 301 51)">'+oval(301,51,53,9,'none',4,'#efc47a')+oval(301,51,60,12,'none',1.5,'#ffedd0')+'</g>';
      wall+=p('M179 84Q230 136 292 113Q335 103 356 74V128H179Z','#405e7c',2,light);
      wall+=p('M183 45Q200 3 239 0M350 2Q380 80 300 115','none',5,'#86aec6');
      wall+=p('M295 127L313 99 331 127M306 127L313 99','none',3,'#202836')+p('M289 101L327 78 337 90 296 108Z','#ccd7df')+p('M321 78L331 94 342 89 331 72Z','#627398');
    }
    wall+=rect(175,124,185,6,trim,1)+rect(87,138,273,6,trim,1);
    if(!orbit)wall+=p('M89 2H357M179 4V128','none',4,trim);
    if(night){
      wall+=rect(85,130,275,14,trim,0,0)+p('M85 140H360','none',1,palette[2]);
      wall+=oval(193,165,118,13,palette[3],1.6,light)+oval(193,165,106,10,'none',1,light);
    }
  }

  // Top 30 units for wall art. Spines occupy x=16..66, y=34..91.
  // The chair, hair, lower planters and trailing ivy stay outside these bays.
  wall+=roomDetail(g.room);
  const style=finish(g),[, ,frame,inside,accent,trim]=shelfStyles[style];
  const floating=style==='shelves',lit=style==='stellar',goth=style==='gothic',lunar=style==='lunar';
  const side=lit?'#14233e':lunar?'#281931':'#342222';
  const topArt=g.wall&&g.wall!=='bareWall';
  const published=books.slice(-12);
  const naturalPlant=g.plant==='nativePlant'&&['attic','moon'].includes(g.room);
  const planter=g.plant==='herbs'||g.plant==='biome';
  const explicit=g.bookcase&&g.bookcase!=='autoCase';
  const showShelf=!floating||g.room!=='empty'||explicit||published.length;
  let unit='';
  const board=y=>rect(6,y,71,5,frame,1.3,1.5,side)+p('M9 '+(y+1.5)+'H73','none',1,accent);
  const stud=(x,y)=>oval(x,y,1.5,1.5,accent,.65,side);
  if(!floating){
    unit+=rect(1,1,83,145,inside,lit?9:3,1.8,side);
    for(const x of [3,70]){
      unit+=rect(x,6,9,135,frame,2,1.4,side)+p('M'+(x+4)+' 10v125','none',1.2,accent);
      for(const y of [31,59,94,139])unit+=rect(x-1,y-3,11,6,trim,1,1.1,side)+stud(x+4,y);
    }
    if(lunar){
      unit+=oval(41,116,14,14,'#73519b',1.3,accent)+oval(40,116,9,9,accent,0)+oval(44,113,8,8,'#73519b',0)+star(47,112,3,accent);
      for(const x of [18,62])unit+=star(x,118,4,accent);
    }
    if(!topArt){
      if(style==='classics'){
        unit+=p('M12 25L41 6 71 25Z',frame,1.6,accent)+p('M21 23H61M29 20H53','none',1.4,accent)+star(41,15,4,accent);
      }else if(style==='tide'){
        unit+=p('M10 26Q21 9 30 19T49 18T72 14V27Z',trim,1.4,accent)+oval(35,11,6,6,accent,0);
      }else if(style==='illuminated'){
        unit+=p('M10 26V7Q26 3 41 12Q59 3 72 7V26Q56 21 41 27Q26 21 10 26Z','#fff0ca',1.5,accent)+p('M41 12V26M17 12L34 15M17 17L34 20M48 15L65 12M48 20L65 17','none',1.4,frame);
      }else if(style==='atlas'){
        unit+=p('M12 20L21 9 33 17 45 7 54 21 70 10','none',1.2,trim);
        for(const [x,y] of [[12,20],[21,9],[33,17],[45,7],[54,21],[70,10]])unit+=star(x,y,3,accent);
      }else if(style==='garden'){
        unit+=p('M10 28V22Q41 -15 73 22V28Z','#8bb2a0',1.5,side);
        for(const x of [15,25,41,57,67])unit+=p('M41 28L'+x+' '+(x===41?5:x===15||x===67?18:10),'none',1.6,inside);
        unit+=p('M26 26Q35 8 41 23Q46 9 56 26Z','#a6c575',1.3,inside);
      }else if(goth){
        for(const x of [21,41,61])unit+=p('M'+(x-9)+' 29v-9q0 -7 9 -14q9 7 9 14v9Z',x===41?'#992f46':'#31656a',1.5,accent)+p('M'+x+' 9v19m-7 -9h14','none',1,accent)+oval(x,17,3,3,'#fce098',.9);
      }else if(lunar){
        unit+=p('M9 28Q40 -22 73 28Z','#45295c',1.6,accent)+oval(41,17,9,9,accent,0)+oval(45,14,8,8,'#45295c',0);
        for(const x of [18,27,55,64])unit+=star(x,x===27||x===55?16:23,2.5,accent);
      }else if(style==='archive'){
        unit+=rect(7,4,68,24,trim,1,1.6,side)+oval(41,15,6,6,accent,1);
        for(const sign of [1,-1])unit+='<g transform="translate(41 15) scale('+sign+' 1)">'+p('M6 0L29 -6 22 3 8 6Z',accent,1.2)+p('M11 0L15 4M17 -1L21 2','none',1,trim)+'</g>';
      }else if(lit){
        unit+=rect(8,6,66,19,'#143957',6,1.4,accent)+oval(41,15,6,6,'#79bada',1,accent)+p('M26 20L56 10M12 15H22M60 15H70','none',1.6,accent);
      }else if(style==='indexCase'){
        for(const x of [10,42])unit+=rect(x,5,30,22,frame,1.5)+rect(x+5,9,20,8,'#f6dbac',1)+p('M'+(x+9)+' 21h12','none',2.2,side);
      }else{
        unit+=p('M5 27V12Q41 -7 77 12V27Z',frame,1.8,side)+p('M10 23V15Q41 1 72 15V23','none',1.4,accent);
        for(const x of [22,32,42,52,62])unit+=p('M'+x+' 22q-8 -10 -1 -8q6 2 1 8Z',accent,1,side);
      }
    }
    unit+=board(28);
    // Only the lower bay contains decorative books or filing drawers.
    if(style==='tide'){
      unit+=p('M27 118H56L51 124H33Z',trim)+p('M41 100V117H26ZM44 104V117H55Z','#fff3d4',1);
      for(const y of [119,127,134])unit+=p('M14 '+y+'q9 -9 18 0t18 0t18 0','none',1.6,accent);
    }else if(style==='illuminated'){
      unit+=p('M14 117L28 102H55L68 117 55 132H28Z',trim,1.2,accent);
      for(const angle of [0,45,90,135])unit+='<g transform="rotate('+angle+' 41 117)">'+oval(41,117,4,15,'#a9344a',1,accent)+'</g>';
      unit+=oval(41,117,4,4,accent,1);
    }else if(style==='atlas'){
      unit+=oval(41,117,14,14,'#6674bb',1.5,accent)+'<g transform="rotate(-25 41 117)">'+oval(41,117,23,9,'none',2,accent)+'</g>'+star(19,105,3,accent)+star(64,129,3,accent);
    }else if(['indexCase','stellar','archive'].includes(style)){
      for(const x of [12,41])for(const y of [99,119]){
        unit+=rect(x,y,28,18,frame,2,1.3,side);
        if(lit)unit+=rect(x+3,y+5,20,3,accent,1,0)+stud(x+20,y+13);
        else if(style==='archive')for(let i=0;i<3;i++)unit+=oval(x+5+i*9,y+9,4,5,accent,1)+oval(x+5+i*9,y+9,1.5,2,'#ad6a37',0);
        else unit+=rect(x+6,y+4,16,6,'#fff1c9',1,1)+p('M'+(x+9)+' '+(y+14)+'h10','none',2);
      }
    }else if(!lunar){
      for(let i=0;i<7;i++){
        const x=13+8*i,h=20+(i*11)%17;
        unit+=rect(x,138-h,7,h,[trim,'#b2754a','#446959','#995143'][i%4],1,1,side)+p('M'+(x+1)+' 133h5m-5 -'+(h-10)+'h5','none',1,accent);
      }
    }
    unit+=rect(3,138,77,8,frame,2,1.5,side)+p('M8 141H74','none',1.2,accent);
  }else if(advanced){
    unit+=rect(0,0,85,144,plaster,0,0);
    for(const x of [19,61])unit+=p('M'+x+' 0v103','none',1.3,'#cbb797');
  }
  if(showShelf)for(let row=0;row<2;row++){
    if(floating&&row&&!explicit&&published.length<7)continue;
    const y=row?91:57;
    if(floating)unit+=p('M15 '+(y+5)+'v7l8 -7M61 '+(y+5)+'v7l-8 -7',frame,1.7);
    else{
      unit+=rect(12,y-24,57,24,inside,1,.6,side);
      if(lit)unit+=p('M14 '+(y-22)+'h53','none',1,accent);
      if(goth||lunar)unit+=p('M13 '+(y-14)+'q6 -10 27 -10t28 10','none',1.1,accent);
    }
    unit+=board(y);
    published.slice(row*6,row*6+6).forEach((b,i)=>{
      const x=16+i*8.4,h=16+b.seed%7,[color,foil]=jackets[b.seed%jackets.length];
      unit+='<g class="cmn-spine">'+rect(x,y-h,7.8,h,color,1,1,side)+p('M'+(x+1.4)+' '+(y-4)+'h5m-5 -'+(h-8)+'h5','none',1.15,foil)+oval(x+3.9,y-h/2,1.1,1.25,foil,0)+'</g>';
    });
  }
  unit+=roomDetail(style);
  if(palette&&!floating)wall+=oval(43,147,46,4,'#1e1428',0).replace('<ellipse','<ellipse opacity=".32"');
  wall+='<g data-shelf="'+style+'">'+unit+'</g>';
  if(g.plant==='ivy'||naturalPlant){
    wall+='<g class="cmn-vine">'+p('M7 5Q3 24 8 42T6 95','none',1.5,'#385734');
    for(let i=0;i<12;i++){
      const x=7.5+Math.sin(i)*.45;
      wall+='<g transform="translate('+x+' '+(6+i*7.6)+') scale('+(i%2?-1:1)+' 1)">'+p('M0 0Q7 -3 5 7Q0 8 0 0',i%3?'#7eaa53':'#bccc63',.9,'#294532')+'</g>';
    }
    wall+='</g>';
  }
  if(planter){
    const bio=g.plant==='biome';
    wall+='<g class="cmn-planter">';
    if(bio)wall+=p('M14 148V121A18 18 0 0 1 50 121V148Z','#338796',2,'#8df6ee');
    for(let i=0;i<5;i++)wall+='<g transform="rotate('+(i-2)*22+' 32 143)">'+p('M32 144Q20 119 32 109Q43 126 32 144',bio?'#92ffe8':'#92ad63',1.2)+p('M32 141V119','none',1)+'</g>';
    wall+=p('M11 140H52L47 163H18Z',bio?'#536387':'#cf7b43')+rect(9,138,45,6,bio?'#9efffa':'#ac5737',1)+'</g>';
  }
  if(g.light==='starLamp'){
    wall+=glow(234,31,37,gold)+p('M234 0V13M228 13H240','none',2,'#9a602f')+p('M234 12L239 24 253 26 242 35 245 49 234 41 222 49 225 35 215 26 229 24Z','#ffd36a',2,'#8a502c')+p('M234 17V32L221 28M234 32L242 44M234 32L248 28M234 32L226 44','none',1.5,'#fffadc');
  }
  if(g.light==='stained'){
    wall+=p('M248 0V24','none',2.2)+glow(248,36,32,'#ffb536')+oval(248,40,5,6,'#fff4a8');
    wall+=p('M226 40Q248 3 270 40Z','#ffc14b')+p('M227 39Q247 28 269 39M237 38Q247 7 258 38M248 22V38','none',1.35,'#814128');
  }
  if(g.light==='candles'){
    wall+=p('M238 0V23M218 34Q238 51 258 34M238 23V46','none',3,'#64422e');
    for(const x of [220,238,256]){
      const y=x===238?22:17;
      wall+=rect(x-3,y,6,18,'#ffedb3',1,1.1)+flame(x,y)+glow(x,y-5,14,'#ffbe39')+rect(x-6,y+17,12,3,'#a87434',1,1);
    }
  }
  if(g.light==='ring')wall+=p('M217 0V16M251 0V16','none',2,'#617494')+glow(234,19,25,'#7ef6fa')+oval(234,19,26,6,'none',6,'#28425f')+oval(234,20,26,6,'none',2,'#92ffff');
  if(g.light==='roseLamp'){
    wall+=p('M243 0V9M233 14L243 7 253 14','#875447',2)+glow(243,26,24,gold);
    wall+=p('M233 14H253L257 26 250 37H236L229 26Z','#97354a',1.6)+oval(243,25,9,9,'#458a95',1.5,gold);
    for(let a=0;a<360;a+=60)wall+='<g transform="rotate('+a+' 243 25)">'+oval(243,20,2.1,4,'#ffeba8',.8)+'</g>';
    wall+=oval(243,25,3,3,gold,1)+p('M239 38L243 43 247 38Z',gold);
  }
  if(g.light==='pressLamp'){
    wall+=p('M242 0V18M236 18H248V24H236Z','#b67b47',2)+glow(242,33,25,'#ffcf70')+oval(242,34,6,6,'#fff4c6');
    wall+=p('M218 34Q222 21 242 21Q261 21 266 34Z','#2c7769',2)+p('M218 34H266M228 29Q233 24 241 25','none',2,'#f1ce81');
  }
  if(g.light==='eclipse'){
    wall+=p('M242 0V15','none',1.8,'#ffdc90')+glow(242,27,23,'#f7c271')+oval(242,27,13,13,'#ffe28d',1.5,'#ffc86a')+oval(246,24,12,12,'#25284e',0);
    wall+='<g transform="rotate(-28 242 27)">'+oval(242,27,18,6,'none',1.3,'#fff6ce')+'</g>';
  }
  if(g.chair==='wicker'){
    chair=p('M85 166L93 121H141L149 166H143L134 128H98L91 166Z','#b07542',2)+p('M91 125Q57 63 85 60Q105 59 110 116L147 117V128Z','#dfb974',2);
    for(let i=0;i<6;i++)chair+=p('M'+(81+i*2)+' '+(72+8*i)+'l18 6m-16 1l15 -8','none',1.4,'#875333');
    chair+=p('M90 115Q113 107 148 115L149 125H92Z','#77b1a6',2);
  }
  if(g.chair==='curule'){
    chair=p('M87 165Q107 131 145 121L149 128Q111 137 96 166ZM148 166Q127 131 88 121L84 128Q126 137 139 166Z','#915330',2);
    chair+=oval(117,139,5,5,gold)+p('M85 122L79 83Q79 72 89 74L105 81V87L89 84L96 115H148V124Z','#934837',2)+p('M91 115Q115 105 148 115V121H92Z','#447076',1.8,gold);
  }
  if(g.chair==='rootSeat'){
    chair=p('M84 168Q116 135 89 111Q72 91 81 75L85 96Q97 80 92 63Q109 77 97 97Q91 121 144 116L151 125Q127 133 153 167L138 164 127 132H110L100 164Z','#754769',2);
    chair+=p('M91 112Q118 104 147 113L149 123H94Z','#8f79b8',1.6,gold)+p('M85 92Q62 83 76 69ZM95 80Q103 55 113 64Z','#62af91',1.4)+oval(90,100,4,4,'#87efc7',1);
  }
  if(g.decor==='inkpot'){
    objects+=p('M246 80L252 57 266 50Q267 64 256 67L260 68Z','#d88365',1.5)+p('M246 82L261 56','none',1.5);
    objects+=p('M238 77H254V81L259 85V93H233V85L238 81Z','#284c78',1.8)+rect(237,76,18,4,gold,1)+p('M242 86L246 82 250 86 246 91Z',gold,1);
  }
  if(g.decor==='retort'){
    objects+=p('M245 62H254V73Q274 92 252 94H244Q225 92 245 73Z','#cdf5e4',1.7)+p('M239 82Q245 77 251 82T260 83Q266 93 247 92Q232 92 239 82Z','#5fc8ab',1);
    objects+=rect(244,59,11,5,'#b57742',1)+oval(246,86,2,2,'#fff',0)+glow(252,80,13,'#7bffb6');
  }
  if(g.decor==='orrery'){
    objects+=p('M250 75V89M241 92Q250 84 259 92Z',gold,2)+oval(250,75,7,7,'#ffc659',1.3);
    objects+='<g transform="rotate(-24 250 75)">'+oval(250,75,15,6,'none',1.6,gold)+oval(265,75,3,3,'#7acbd6',1)+'</g>'+p('M241 65Q259 64 260 82','none',1.5,'#f2d185');
  }
  if(g.chair==='velvet'){
    chair=p('M87 131L82 167H88L98 131M141 130L143 167H150V128','#895439')+p('M81 136L69 83C65 60 99 56 110 78L120 113H149Q160 125 151 140Z','#526f47',2.6);
    chair+=p('M78 80Q88 63 100 80L105 104H84Z M86 111Q82 102 98 102H140Q152 102 150 111V124H86Z','#819451')+p('M97 99L117 104 111 150 87 145Z','#ca6c43')+p('M92 134L112 138M91 139L111 143M99 103L93 133M107 105L101 135','none',1.6,'#f7c476');
  }
  if(g.chair==='throne')chair=p('M84 168V65L96 51 109 65V116H148V167H140V129H95V168Z','#804428',2.4)+p('M89 72L96 62 103 72V111H89Z','#933344',1.6,gold)+rect(88,116,63,9,'#9c3847')+oval(96,86,4,6,gold);
  if(g.chair==='pilot')chair=p('M117 127V156L85 165H151L125 155V128','#637496')+p('M78 76Q79 62 98 67L114 113H146Q159 127 144 132H97Z','#38496b',2.1)+p('M85 74L102 122H142','none',3,'#6ee6e9');
  if(g.desk==='lectern'){
    desk=p('M156 102L201 137 244 102H255L214 142 245 168H228L205 151 176 168H158L195 143 151 108Z','#a66b39',2.5)+oval(205,144,5,5,gold);
    desk+=p('M141 102L144 94 218 88 227 94H267V104Z','#b4793d',2.4)+p('M145 102H265','none',1.6,gold);
  }
  if(g.desk==='holoDesk'){
    desk=p('M221 100H250L217 161H254L259 168H182Z','#294163',2,'#51cfd8')+p('M229 106L201 160H213L242 106Z','#6ce9e5',1);
    desk+=p('M139 96L149 91H268L264 102H144Z','#286781',2,'#152b47')+p('M145 96H264L260 100H148','none',2.3,'#92fffe')+'<path class="cmn-scan" d="M148 96H262" stroke="#fff" stroke-width="2" stroke-dasharray="16 102"/>';
  }
  if(g.tool==='hologram'){
    surface=p('M161 96L177 87H225L216 97Z','#3ab9bf',1.6,'#ccffff');
    for(const [x,y,w,h] of [[186,46,25,29],[215,52,17,21]]){
      surface+=p('M'+x+' '+y+'h'+w+'l-5 '+h+'h-'+w+'Z','#176477',1.6,'#7ffff6');
      for(let j=0;j<3;j++)surface+=p('M'+(x+3-j)+' '+(y+6+j*4)+'h'+(w-8),'none',1.35,'#9efff6');
    }
    pen=p('M196 82L205 93','none',3,'#274562')+oval(205,93,2,2,'#91fffc',.8);
  }
  if(g.decor==='tea')objects+=oval(243,92,15,2,'#fff0c1')+p('M251 81Q264 78 258 86L251 89M231 79H254Q254 94 242 91Q232 93 231 79Z','#fff0c1')+p('M235 84H250','none',2,'#d69b31')+p('M241 76Q235 70 243 65','none',1.6,'#ae8963');
  if(g.decor==='scroll')objects+=p('M233 82L252 68 264 89 241 93Z','#ffe6a8')+p('M235 82Q243 79 243 92M246 74L256 91','none',2,'#a84436')+oval(251,83,4,4,'#b43e32');
  if(g.decor==='orb')objects+=rect(234,88,25,5,'#233959',2)+oval(246,76,9,9,'#4684a1',1.8,'#c1ffff')+oval(246,76,14,3,'none',1.3,'#98ffff');
  // Separate mounts leave the desktop, pet and two rows of published books free.
  if(topArt)wall+='<g class="cmn-mount" transform="translate(14 1) scale(.71 .88)">';
  if(g.wall==='diploma'){
    wall+=rect(3,2,76,25,'#965d40',2,1.6)+rect(6,4,70,21,'#fff0c2',1,1,gold)+p('M24 9H58M15 13H64M20 17H54M29 21H47','none',1.6,'#83513a')+p('M58 20L56 29 62 26 67 29 65 20','#bb3950',1)+oval(62,18,5,5,gold,1);
  }
  if(g.wall==='map'){
    wall+=p('M6 3Q31 6 78 3L78 26Q39 22 6 26Z','#f9d897')+p('M8 9L19 7 24 12 38 9 47 14 58 10 72 11 68 18 47 20 32 17 11 21Z','#70a9a6',1);
    wall+=p('M4 3H80M4 26H80','none',2.5,'#a15731')+star(64,16,5,'#aa4a36');
  }
  if(g.wall==='tapestry'){
    wall+=p('M5 4H77V23L41 30 5 23Z','#912e3c',2)+p('M9 7V20L41 26 73 20V7M35 11L41 23 47 11 41 14Z M36 12L27 9V5M46 12L55 9V5M31 10L32 6M51 10L50 6','none',1.7,gold)+p('M2 3H80','none',3,'#dda355');
  }
  if(g.wall==='vials'){
    wall+=rect(3,1,78,25,'#382c46',2,1);
    for(let i=0;i<5;i++){
      const x=12+15*i,y=16+i%2*3,c=['#83e6bc','#e294aa','#ba91ef','#f7b053','#7cd7e4'][i];
      wall+=glow(x,y,10,c)+p('M'+(x-2)+' '+(y-10)+'h4v5q9 10 -2 10q-11 0 -2 -10Z',c,1.2)+oval(x-2,y,1,1.8,'#fff6e1',0)+rect(x-3,y-12,6,3,'#cc8c53',1,1);
    }
    wall+=roomDetail(g.wall);
    wall+=rect(1,25,82,4,'#8c5031',1);
  }
  if(g.wall==='clippings'){
    wall+=rect(3,1,77,26,'#9b6445',1,2);
    for(let i=0;i<4;i++){
      const x=7+17*i;
      wall+='<g transform="rotate('+(i%2?-9:7)+' '+x+' 9)">'+rect(x,5,17,17,i===1?'#ffe697':'#fff1cf',0,.8)+p('M'+(x+3)+' 11h11m-11 3h9m-9 3h11','none',1,'#86756a')+oval(x+9,6,1.8,1.8,'#c84236',.7)+'</g>';
    }
  }
  if(topArt)wall+='</g>';
  if(g.sill==='fern'){
    wall+=rect(313,121,46,5,'#885236',1)+p('M328 103H349L346 121H331Z','#cb724b')+p('M328 107H349','none',2,gold);
    for(let j=0;j<5;j++){
      wall+='<g transform="rotate('+(j-2)*34+' 338 104)">'+p('M338 105Q329 86 336 71','none',1.6,'#354f36');
      for(let k=0;k<5;k++)wall+=p('M334 '+(76+k*5)+'q-7 0 -8 -6q6 -1 8 6q3 -7 8 -7q0 6 -8 7Z',j%2?'#87b65d':'#4a9055',.8,'#274933');
      wall+='</g>';
    }
  }
  if(g.sill==='lantern')wall+=p('M337 0V30','none',2)+glow(337,43,29,gold)+oval(337,44,14,18,'#e96d38',1.6)+oval(337,44,8,18,'#ffbe60',1)+p('M329 27H345M329 61H345M337 62V74M333 72H341','none',3,edge)+p('M324 38H350M324 50H350','none',1,'#fbe0a9');
  if(g.sill==='prism')wall+=p('M342 0V18','none',1.2,gold)+p('M342 18L353 34 342 56 331 34Z','#78dbca',1.7,'#fff2c1')+p('M331 34H353M342 18L338 34 342 56 346 34Z','#af94f5',1,'#fff6da')+star(332,57,4,gold)+star(350,65,3,gold);
  if(g.floor==='basket')pet+=p('M333 149Q327 128 341 135Q355 125 356 144L355 151Z','#efe2bd')+p('M328 145H359L356 168H332Z','#bf7b41')+p('M331 151H358M332 157H357M333 163H356M338 147V166M348 147V166','none',1.5,'#70412e')+p('M341 138Q350 130 353 154L343 155Z','#9c5143');
  if(g.floor==='folios')for(let j=0;j<4;j++)pet+=rect(328+j%2*3,162-j*6,28,6,j%2?'#ffdf96':'#fcf2d4',1)+p('M342 '+(162-j*6)+'v5','none',3,'#a94e3d');
  if(g.floor==='projector')pet+=p('M335 155L326 107H358L352 155Z','#8af2ff',0).replace('<path','<path opacity=".26"')+star(343,123,9,'#86ffff')+star(332,110,4,'#ddfbff')+rect(330,154,27,13,'#335068',4,2)+oval(343,154,12,3,'#86ffff')+rect(337,161,12,2,'#e9af56',1,0);
  if(g.decor==='kettle')objects+=p('M233 84Q234 58 252 71Q260 76 255 83','none',3)+p('M236 83L227 75 224 76 236 91Q262 99 256 81Q246 73 236 83Z','#386459',2)+p('M237 78H254M241 87H252','none',1.6,gold)+oval(245,75,3,2,'#c28a4b');
  if(g.decor==='speakers')for(const x of [231,249])objects+=rect(x,70,15,24,'#435061',2,1.8)+oval(x+7,85,5,5,'#252830',1.5,'#d1a06e')+oval(x+7,76,2,2,'#ebe1bb',.6);
  if(g.desk==='pine'||g.desk==='cedar'){
    const cedar=g.desk==='cedar',wood=cedar?'#a24d31':'#e3ad6a';
    desk=p('M151 101L149 168H157L163 101M244 101L249 168H257L256 101',wood,2.5)+p('M143 94Q187 92 267 94L266 103 143 102Z',wood,2.3);
    desk+=p('M148 98Q174 95 179 98T219 98M228 98H260M156 111L153 151M250 114L253 154','none',1,cedar?'#662e28':'#a26736');
    if(cedar)desk+=rect(153,103,101,13,wood,1)+p('M154 108H252M157 113H251','none',1.6,gold)+oval(203,109,4,4,gold);
    else desk+=p('M160 118L176 103H183L159 127M245 118L230 103H224L246 127',wood,1.7);
  }
  if(g.desk==='slant')desk=p('M188 103H215L209 153 239 162V168H169L198 153Z','#81502d',2.4)+p('M140 98L216 85 228 94H266V103H140Z','#b57843',2.3)+p('M143 99H265M200 109V150','none',1.6,gold)+oval(203,120,4,4,'#dfac59');
  if(g.desk==='runes'){
    desk=p('M151 104Q170 126 149 167H163Q179 116 204 116Q236 117 244 167H258Q239 121 259 104Z','#593864',2.2);
    desk+=p('M138 94H269L263 109Q202 115 145 109Z','#453654',2.4)+p('M141 96H266','none',2,'#ffc86a');
    for(let i=0;i<8;i++)desk+=p('M'+(152+i*14)+' 103l4 -4 4 4 -4 4Z','none',1.3,i%2?'#8df7eb':'#ffce79');
  }
  if(g.desk==='steel')desk=rect(151,98,7,70,'#556477',1,2)+rect(222,100,38,67,'#667988',2,2)+[105,123,141].map(y=>rect(225,y,32,16,'#84919b',1,1)+rect(234,y+4,13,4,'#debc79',1,1)).join('')+rect(141,94,126,8,'#3d5365',2,2);
  if(g.desk==='lift'){
    for(const x of [156,246])desk+=rect(x,96,9,67,'#f3e5cf',1,2)+rect(x-2,127,13,38,'#73828c',1,2)+rect(x-10,163,29,5,'#495460',2);
    desk+=rect(140,94,128,8,'#edbf8a',3,2)+rect(218,101,21,7,'#27354a',2)+rect(221,103,9,2,'#70efec',1,0);
  }
  if(g.desk==='curve')desk=p('M223 101Q191 153 259 160L263 168H203Q163 155 201 100Z','#303c60',2.4)+p('M206 102Q170 161 248 164','none',3,'#75f7f5')+p('M137 94Q202 92 271 94L260 108Q209 116 144 105Z','#607c98',2.3)+p('M142 98Q211 106 265 98','none',2,'#7ffaf1');
  if(['journal','codex','spell'].includes(g.tool)){
    const magic=g.tool==='spell',journal=g.tool==='journal';
    surface=p('M165 96L177 85H227L221 99H166Z',magic?'#64357c':journal?'#49846e':'#983832',2);
    surface+=p('M166 94L177 84Q189 82 198 87Q212 82 225 85L219 96Q206 93 194 97Q180 93 166 94Z',magic?'#faddab':'#fff1cf',1.5)+p('M198 87L194 97M177 88H190M175 91H187M207 88H218','none',1,'#8b7457');
    if(journal){
      for(let i=0;i<4;i++)surface+=oval(195+i,94-i*2.5,2,1,'none',.9);
      pen=p('M180 67L185 63 204 90 205 94 201 92Z','#c74329',1.7)+p('M183 71L188 68M201 91L204 89','none',2,gold);
    }else if(magic){
      surface+=glow(205,78,18,'#ef91e8')+'<g class="cmn-magic">'+p('M207 80Q192 59 215 43L212 54 219 50Q220 68 207 80Z','#d183e3',1.6,'#572967')+p('M204 88L213 55','none',1.8,'#5a3261')+star(198,62,4,gold)+star(218,77,3,'#fff6ae')+'</g>'+oval(204,91,3,1.5,'#bc59d3',0);
    }else pen=p('M198 80Q180 69 185 39L194 47 196 55 200 52Q207 69 198 80Z','#fff4d2',1.6)+p('M205 94Q194 72 189 49M195 69L201 60M193 62L186 58','none',1.5);
  }
  if(g.tool==='papyrus'){
    surface=p('M171 96L178 83 225 85 218 97Z','#ffda89')+p('M178 81L168 95Q166 99 173 98L184 83ZM223 83L215 97Q216 101 222 98L229 84Z','#da9c55',1.4)+p('M185 87H195M182 90H191M207 88H216','none',1,'#a46736');
    pen=p('M181 60L186 59 205 94 200 91Z','#c38a3e',1.6)+p('M187 72L191 70M198 88L201 86');
  }
  if(g.tool==='fountain'){
    surface=p('M168 97L179 86 224 88 217 98Z','#fffaf0',1.3)+oval(215,91,3,3,'#ae3f39',.9);
    pen=p('M179 64Q179 60 185 61L202 86 198 89Z','#1f414d',1.6)+p('M198 88L202 85 205 94Z',gold,1)+p('M183 70L188 67M189 70L193 78','none',1.5,gold);
  }
  if(g.tool==='portable'){
    surface=p('M192 74L195 56H221L218 76Z','#fff5d6')+rect(177,74,48,19,'#bc493c',4,2)+p('M173 89L183 78H212L209 94H173Z','#693332')+p('M188 72H224M197 61H217M197 65H211','none',2)+oval(223,74,4,4,'#eea558');
    for(let i=0;i<6;i++)surface+=rect(182+4*i,81,3,3,'#fff3cb',.5,.4)+rect(179+4*i,86,3,3,'#fff3cb',.5,.4);
  }
  if(g.tool==='laptop'||g.tool==='eink'){
    const e=g.tool==='eink';
    surface=p('M213 90L218 52 226 50 221 90Z',e?'#324568':'#8791a0',2)+p('M171 90H221L218 95H174Z',e?'#24425a':'#cad9de',1.7)+p('M180 88H206','none',2.5,e?'#69faf1':edge);
    if(e)surface+=rect(187,48,38,30,'#e0efe0',3,2)+p('M193 55H213M193 60H219M193 65H216M193 70H207','none',1.5,'#416463')+glow(190,87,11,'#72effe');
    else surface+=p('M207 53L224 50 218 88 205 88Z','#a4b4ca',1.8)+oval(215,69,2.7,3.4,'#f2fbff',0)+p('M175 93H207','none',1,'#56647e');
  }
  if(g.tool==='tablet'){
    surface=p('M166 96L184 80 227 82 215 98Z','#252c46',2)+p('M173 94L185 83 222 84 212 95Z','#a8e8e2',1)+p('M179 92Q188 85 192 90T205 91','none',1.5,'#744894');
    pen=p('M183 61L187 59 205 92 201 89Z','#f5f7ff',1.5)+oval(204,91,1,1,'#202f6b',.5);
  }

  if(g.pet!=='noPet')pet+=oval(298,165,32,5,'#392639',0);
  if(g.pet!=='noPet')pet+='<g class="cmn-companion cmn-'+g.pet+'">';
  if(g.pet==='snail'){
    pet+=p('M275 160Q287 159 303 156L309 143Q318 138 320 146Q322 154 312 161Q299 170 275 164Z','#bace76',1.8);
    pet+=oval(293,150,14,14,'#d98453',2)+p('M302 159Q309 145 295 140C279 135 278 157 292 157Q303 157 299 148Q294 141 289 148Q287 153 294 152','none',1.8,'#753628');
    pet+=p('M310 145L308 137M317 144L321 136','none',1.5)+oval(308,137,2,2,edge)+oval(321,136,2,2,edge)+p('M313 150Q315 153 318 149','none',1);
  }
  if(g.pet==='moth'){
    pet+=glow(297,144,23,'#aeffb7')+p('M297 141Q274 116 274 139Q276 147 284 147Q274 161 290 157L297 147Q308 168 313 152L309 146Q325 143 316 128Q306 127 297 141Z','#9fd4ad',1.7);
    pet+=p('M296 140Q288 127 285 132M298 140Q304 125 309 131','none',1.5)+oval(297,145,3,9,'#ffcc78',1.5);
    for(const x of [284,310])pet+=oval(x,140,4,4,'#5f5583',1)+oval(x,139,1.7,1.7,'#fef0bc',0);
  }
  if(g.pet==='rover'){
    pet+=p('M291 149V134H305V148M304 134L312 125','none',2.5,'#8499c1')+rect(283,130,24,13,'#eef1f5',5)+rect(286,133,17,7,'#33385c',3);
    for(const x of [291,298])pet+=oval(x,136,1.7,2,'#7ffffc',0);
    pet+=p('M276 148H313L320 160H279Z','#e5a556',2)+p('M282 152H298','none',2,'#fff7c3');
    for(const x of [284,299,314])pet+=oval(x,161,6,6,'#353c58')+oval(x,161,2.6,2.6,'#a1c9d4',1);
    pet+='<g class="cmn-beacon">'+oval(312,125,3,3,'#ff935d',1)+'</g>';
  }
  if(g.pet==='cat'){
    pet+=oval(305,152,23,13,'#e09b4c',1.8)+p('M275 146L273 136 284 142 296 138 296 149C305 169 268 167 275 146Z','#ffbb67',1.8);
    pet+=p('M278 152Q281 155 283 152M289 151Q291 154 293 151M285 155H287','none',1.3)+'<g class="cmn-tail">'+p('M322 148Q335 169 296 162','none',6,'#f7b455')+'</g>'+p('M303 140l2 5m5 -4 2 5','none',2,'#ab5d32');
  }
  if(g.pet==='owl'){
    pet+=p('M282 131L295 137 310 130 309 143Q319 167 296 165Q276 166 282 131Z','#98613d',2)+oval(290,146,7,8,'#ffd997')+oval(303,146,7,8,'#ffd997');
    pet+='<g class="cmn-pupils">'+oval(291,146,2,3,edge)+oval(302,146,2,3,edge)+'</g>'+p('M294 151H299L297 155Z','#ffb334',1)+p('M288 159l3 2 3 -2m4 0 3 2 3 -2','none',1,gold);
  }
  if(g.pet==='bot')pet+=rect(278,138,36,25,'#c6dfeb',10,2)+p('M296 138V132')+'<g class="cmn-beacon">'+oval(296,130,3,3,'#f9aa48')+'</g>'+rect(282,142,28,14,'#283d57',6)+p('M291 147V151M302 147V151','none',2.4,'#97fff1');
  if(g.pet!=='noPet')pet+='</g>';
  wall+=roomDetail(g.light)+roomDetail(g.sill)+roomDetail(g.plant);
  chair+=roomDetail(g.chair);
  pet+=roomDetail(g.floor);
  objects+=roomDetail(g.decor);
  if(g.decor==='laurelCup'){
    objects+=p('M236 62Q217 56 234 73L243 77M254 62Q273 56 256 73L247 77','none',3,'#c5812f')+p('M231 57H258Q257 75 247 78L248 85H254V90H235V85H242L243 78Q233 76 231 57Z',gold,1.8)+rect(232,88,25,6,'#693544',1)+star(245,66,5,'#fffce2')+p('M235 60H254M237 64L240 71','none',1.6,'#fffbdc');
  }
  if(g.desk==='illuminatedDesk'){
    desk=p('M145 97H267L257 110Q245 134 260 168H244L234 116H177L164 168H148Q165 127 145 97Z','#3f344c',2.4)+rect(141,94,129,9,'#82494b',3,2)+p('M145 99H266M156 107H254M157 165L170 112H239L251 165','none',1.8,gold);
    for(const x of [173,205,237])desk+=p('M'+x+' 104l7 6 -7 6 -7 -6Z','#60c5bf',1.5,gold);
  }
  if(g.tool==='apprenticePen')pen=p('M179 61L185 57 205 91 205 96 200 93Z','#e89238',1.7)+p('M179 61L185 57 189 64 183 68Z','#dd6377')+p('M184 69L190 65M200 91L204 89','none',2,gold);
  if(g.tool==='copperNib')pen=p('M199 82Q172 66 181 39Q200 45 200 56L194 54 201 61Q205 68 199 82Z','#cd7846',1.8)+p('M204 94L185 47M190 60L194 52M194 71L183 63','none',1.9,'#6e3828')+p('M199 83L202 90','none',3,gold);
  if(g.tool==='crystalNib')pen=glow(191,55,19,'#89e9fa')+p('M199 81L178 56 188 32 202 51Z','#92dff4',1.8,'#493e75')+p('M188 32L189 57 199 81 202 51 189 57 178 56Z','#b9a5f4',1.2,'#584288')+p('M199 81L205 94','none',3,'#95632d')+star(189,56,6,'#fff')+star(207,41,4,'#e4faff');
  return {wall,chair,desk,pet,objects,surface,pen,advanced};
}

// The portrait, product thumbnails and the animated scene share this exact group.
const hairVariants=new Map([
  ['moonWolf',{cut:'wolf',palette:pigments.irisHair}],
  ['solarLob',{cut:'lob',palette:pigments.wineHair}],
  ['firefly',{cut:'butterfly',palette:pigments.mossHair}],
  ['icePixie',{cut:'pixie',palette:pigments.oceanHair}],
  ['signalWolf',{cut:'wolf',palette:pigments.ravenHair}],
  ['matrixLob',{cut:'lob',palette:pigments.ravenHair}],
  ['plasmaMullet',{cut:'mullet',palette:pigments.oceanHair}],
  ['rubyBob',{cut:'bob',palette:pigments.wineHair}],
]);
const originalHair={
  ...Object.fromEntries(['short','bun','messy','ruffle','samurai','long','mane','pony','waves','braids','victoria'].map(id=>[id,pigments.naturalHair])),
  wolf:pigments.hazelHair,mullet:pigments.ravenHair,butterfly:pigments.honeyHair,curtains:pigments.hazelHair,crop:pigments.ravenHair,fade:pigments.hazelHair,shag:pigments.copperHair,lob:pigments.wineHair,
  bob:pigments.hazelHair,part:pigments.naturalHair,curls:pigments.hazelHair,lord:pigments.wineHair,neon:pigments.ravenHair,crest:pigments.ravenHair,
  pixie:pigments.copperHair,scholar:pigments.hazelHair,elfWeave:pigments.honeyHair,starTwins:pigments.roseHair,
  lotus:pigments.ravenHair,sunAfro:['#49302e','#352126','#b17151'],antler:pigments.mossHair,painter:pigments.wineHair,
  comet:pigments.irisHair,spartan:pigments.hazelHair,archivist:pigments.silverHair,elfRanger:pigments.snowHair,
  stormBoy:pigments.oceanHair,babylon:['#392427','#291822','#a9734a'],roundAfro:pigments.ravenHair,
  phoenix:pigments.emberHair,beanie:pigments.copperHair,jadeBlade:pigments.aquaHair
};
function headArt(g,layered=false){
  const variant=hairVariants.get(g.hair);
  const hair=variant?.cut||g.hair;
  const glass=(d,color,opacity)=>'<path class="cmn-prism" d="'+d+'" fill="'+color+'" fill-opacity="'+opacity+'" stroke-width="1.6"/>';
  const path=(d,fill='none',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke-width="'+width+'"/>';
  const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke-width="1.6"/>';
  const line=(d,color,w=1.6)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none"/>';
  const shine='#ae8063',gold='#f5c56e',blue='#81e8e4';
  let back='',front='',ornament='',frames='';
  const tint=g.dye&&g.dye!=='naturalHair'?pigments[g.dye]:null;
  const [base,shade,glint]=tint||variant?.palette||originalHair[hair]||pigments.naturalHair;
  // Full silhouettes, including the hairline, sideburns and bangs.
  // Hair ornaments stay separate from pigment. Caps belong to the cut itself.
  const braid=(x,y,tilt,n,width=1)=>{
    let strand='';
    for(let i=0;i<n;i++)strand+= '<g transform="translate(0 '+(i*7)+')">'+path('M-5 -4Q3 -6 6 0L0 8Q-8 5 -5 -4Z',i%2?base:shade,1.4)+line('M-4 -2L3 3M4 -2L0 1',glint,1.3)+'</g>';
    return '<g transform="translate('+x+' '+y+') rotate('+tilt+') scale('+width+')">'+strand+line('M-5 '+(7*n)+'h10',gold,3)+path('M-3 '+(7*n+2)+'l-3 9 6 -3 5 3 -2 -9Z',base,1.5)+'</g>';
  };
  const curl=(x,y,r)=>dot(x,y,r,base)+line('M'+(x-r*.55)+' '+y+'q1 -7 7 -4t-1 8',glint,1.6);
  switch(hair){
  case 'bob':
    back=path('M141 14C100 10 105 53 99 67Q111 77 138 77L178 72Q186 29 161 20Z',shade);
    front=path('M135 74Q117 73 105 67C109 56 100 35 119 20C136 6 173 12 181 39Q166 37 155 25C150 44 133 40 135 74Z',base)+line('M115 56Q112 25 140 20M121 62L121 52M155 25L150 19M162 23L172 32',glint,2);
    break;
  case 'part':
    back=path('M120 58Q102 37 117 23L137 26Z',shade);
    front=path('M120 56Q108 42 114 29Q117 22 123 20L140 31Q130 34 126 40L124 54Z',shade)
      +path('M124 17C141 8 172 6 179 21Q183 30 176 35Q152 34 142 29Q135 21 124 17Z',base)
      +line('M124 19Q132 21 141 30','#fffaf0',2.4)
      +line('M137 18Q157 11 171 20M144 23Q155 20 172 28M116 33L125 27M118 40L128 32',glint,1.9);
    break;
  case 'curls':
    back=path('M117 65C99 68 98 51 104 47C91 36 104 20 116 23Q124 6 144 17L126 58Z',shade);
    front=path('M113 54Q98 48 107 36Q99 23 118 21Q119 9 135 13Q148 2 159 13Q174 8 175 23Q190 30 177 40Q168 45 164 35Q153 45 146 35Q142 46 131 42Q132 58 113 54Z',base);
    for(const [x,y] of [[117,38],[129,25],[145,19],[161,25],[174,32],[143,33],[119,49]])front+=line('M'+(x-6)+' '+y+'c0 -9 13 -9 12 -1q-2 6 -7 3',glint,2);
    break;
  case 'lord':
    back=path('M128 18C93 15 111 50 97 57Q106 67 114 60Q102 75 122 77Q117 69 131 60Z',shade)+line('M105 56Q114 51 113 40',glint);
    front=path('M118 62C114 45 97 32 116 22C134 9 148 18 156 10C173 0 190 24 175 34Q165 40 154 28C151 40 135 35 126 47Q138 61 126 65Q119 65 120 56Z',base)+line('M113 33C128 15 152 29 162 17C168 10 182 22 172 27Q166 29 165 23M118 40Q124 33 141 31M124 51Q131 57 125 60',glint,2);
    break;
  case 'neon':
    back=path('M142 17L107 23 99 48 109 43 92 88 116 74 112 91 133 62Z',shade)+line('M114 42L103 73 115 61',blue,3);
    front=path('M114 57L106 32 129 13 159 12 180 33 157 27 142 44 126 64 130 44Z',base)+glass('M102 39L134 9 160 10 173 20 155 19 124 52 128 34Z','#27c9c4',.62)+line('M119 29L139 15 150 15','#baffef',2.5)+line('M115 48L120 44M117 54L122 50','#fe86b1',2);
    break;
  case 'crest':
    back=path('M121 55L94 46 108 38 90 23 111 25 98 6 126 16 124 3 143 13 158 1 158 17Z',shade)+line('M110 19L123 27M105 31L120 35',blue,2);
    front=path('M118 58Q106 42 118 26L147 16 174 30 150 29 124 43Z',base)+glass('M112 35L102 15 121 22 116 5 140 17 149 2 157 15 175 6 170 22 184 30 151 26 132 33Z','#29babb',.58)+line('M126 16L139 24 151 12M157 21L166 16','#bcffea',2)+line('M117 41L130 36M118 47L126 43','#ff799a',2);
    break;
  case 'pixie':
    back=path('M123 58L114 63 115 56 109 54 112 47Q103 30 126 18L138 34Z',shade);
    front=path('M114 51Q105 39 112 26L108 28Q115 17 130 16L124 13Q157 5 174 25L179 34 166 27 169 35Q158 32 154 26Q152 35 140 40L144 32Q133 36 127 55L123 43Q117 39 114 51Z',base)+line('M114 35Q126 22 144 20M127 30L136 26M142 15Q156 15 167 25M112 42L117 39',glint,2);
    front+=path('M124 54Q117 42 114 49Q113 56 121 59','#fffaf0',1.6)+dot(120,58,1.7,gold);
    break;
  case 'wolf':
    back=path('M143 17Q94 6 104 47L91 63 104 59Q104 75 87 89L107 85 100 103 125 88 128 97 139 46Z',shade)+line('M112 54Q115 71 102 79M121 64L116 85',glint,2);
    front=path('M103 49L109 33 101 35Q107 13 130 15L125 9Q161 6 180 30L174 29 184 42 165 32 164 42 153 28Q149 45 138 49Q132 61 144 69Q129 72 122 57L111 78 115 54Z',base)+line('M114 32Q126 20 141 21M129 44L143 28M119 53L124 36M155 20L165 27',glint,2);
    break;
  case 'mullet':
    back=path('M133 17L105 21Q109 68 85 84L99 82 94 96 111 87 113 99Q137 81 127 42Z',shade)+line('M113 52Q110 74 101 79M120 63L115 84',glint,2);
    front=path('M111 52L106 24 121 25 115 13 133 17Q155 2 180 25L174 26 184 34 163 32 158 37 139 32Q118 31 122 53Z',base)+line('M119 26Q141 15 160 22M151 28L168 29M115 41L122 37',glint,2);
    break;
  case 'butterfly':
    back=path('M150 17C91 1 115 56 86 70Q96 77 108 69Q108 88 83 94Q97 110 116 99L109 110Q142 104 132 63L172 72Q192 70 181 50Q181 18 150 17Z',shade)+line('M115 55Q114 81 102 87M123 74Q121 94 104 97',glint,2);
    front=path('M154 23C154 3 107 11 106 40Q106 58 94 60Q111 70 124 48Q111 73 100 78Q126 87 137 63Q123 55 147 38L154 23Q165 44 185 40Q176 33 177 26Q171 10 154 16Z',base)+line('M114 45Q117 23 144 19M109 59Q128 34 143 30M120 73Q130 68 129 63M161 21L173 33',glint,2);
    break;
  case 'curtains':
    back=path('M134 17Q95 14 108 54L105 68 126 63Z',shade);
    front=path('M151 20Q137 3 111 23Q98 38 117 64L120 48Q131 56 141 44Q133 44 145 31L151 20Q160 46 183 42L178 35Q185 27 171 17Q160 9 151 20Z',base)+line('M113 43Q110 21 135 19M124 41Q126 29 143 22M158 21Q170 19 175 34',glint,2);
    break;
  case 'crop':
    back=path('M120 56Q105 42 114 29L142 21Z',shade);
    front=path('M118 54L111 36Q111 16 139 15Q168 13 180 36L168 36 165 33 163 37 135 34 124 40 123 51Z',base)+line('M118 29L126 24M132 28L141 21M146 29L153 23M159 30L165 26M116 39L125 34',glint,2);
    break;
  case 'fade':
    back=path('M118 58Q103 41 116 26L144 21Z',shade);
    front=path('M117 52Q108 37 118 22Q135 10 164 18L177 31Q151 24 131 37L126 49Z',base)+path('M113 32Q111 17 127 17Q138 6 151 13Q171 6 181 23L172 29Q148 20 113 32Z',base)+line('M122 23Q147 10 171 19M116 37Q128 31 141 30M119 43L127 39',glint,2.4);
    break;
  case 'shag':
    back=path('M135 15Q100 11 101 45L92 54 99 57 90 79 103 72 99 93 116 84 121 94 133 64Z',shade)+line('M110 49L102 66M119 58L111 79',glint,2);
    front=path('M96 43Q99 28 110 26L105 23Q129 5 147 14Q174 8 183 37L176 34 178 42 166 35 166 42 158 35 151 43 148 34Q135 47 141 58L132 54 136 70 122 61 112 73 116 51 103 58 109 39Z',base)+line('M107 35L121 25M119 42L137 21M128 47L143 29M156 22L161 31M167 23L172 30',glint,2);
    break;
  case 'lob':
    back=path('M151 16Q106 6 104 51L101 89 128 94 137 68 178 85Q190 25 151 16Z',shade);
    front=path('M151 23Q139 48 137 92L109 85C119 65 92 24 132 15Q156 5 178 28L181 40Q165 38 151 23Z',base)+line('M121 72Q110 28 139 20M127 78Q123 50 137 33M158 20L174 32',glint,2);
    break;
  case 'scholar':
    back=path('M146 21Q118 1 101 22Q89 46 113 68L130 57Z',shade)+dot(98,43,17,base)+line('M88 43Q94 27 106 39Q112 52 95 53',glint,2);
    front=path('M116 56Q96 24 135 14Q171 9 180 38Q156 35 149 23Q143 45 123 44Q118 54 133 67Q113 65 116 56Z',base)+line('M149 18Q136 34 117 36M155 19Q161 28 171 30',glint,2);
    ornament=line('M85 59L121 18','#573222',3)+line('M88 56L120 19',gold,1.5)+dot(120,19,3,'#9de3c6')+path('M101 39l-4 -10 5 -6 6 10Z','#bd5240',1);
    break;
  case 'elfWeave':
    back=path('M148 18Q104 0 94 39Q91 73 77 101Q100 95 111 80L104 109Q135 82 133 45Z',shade)+line('M108 34Q100 75 88 88M114 52L110 75',glint,2)+braid(96,43,13,8,.9);
    front=path('M112 62Q90 17 135 11Q169 7 179 40Q165 34 151 21Q149 40 130 44L129 68 121 55Z',base)+line('M149 16Q131 33 111 31M152 16L170 29',glint,2)+braid(119,44,-1,7,.8);
    ornament=path('M123 45Q103 42 97 36Q103 55 119 55Z','#fff2d7',1.5)+line('M108 45L117 49M116 35Q132 41 152 25L170 35',gold,2)+path('M152 24l4 7 -4 7 -4 -7Z','#44b594',1.3);
    break;
  case 'starTwins':
    back=path('M125 22Q82 -10 82 44L74 82 88 69 87 106Q113 78 106 39L135 32Z',shade)+path('M105 31Q120 72 98 100L119 84 125 103 136 55Z',base)+line('M96 35L86 65M113 49L111 76',glint,2.5);
    front=path('M116 53Q92 30 122 17L140 14 132 5Q152 2 154 16Q177 16 180 42L164 30 166 41 150 30 141 50 139 32 122 65 126 40Z',base)+line('M116 33L130 24M143 22L148 26M160 23L167 29',glint,2.5);
    ornament=path('M106 17L110 24 120 25 113 31 115 39 106 34 98 40 99 31 92 25 102 24Z','#ffce60',1.6)+line('M117 46l7 -7M120 49l7 -7','#ff9ac0',2.4);
    break;
  case 'lotus':
    back=path('M129 18Q87 9 89 40Q75 75 89 108L99 92 103 115 127 88 138 32Z',shade)+line('M101 26Q89 66 96 89M111 60L108 96',glint,2);
    front=path('M109 53Q99 10 142 11Q177 9 181 40L171 40 168 31 167 40H151L148 27 146 41H135V73L119 69 118 43 113 57Z',base)+line('M116 32Q119 17 140 17M124 43V62M155 22L159 34',glint,2);
    ornament=path('M102 30Q85 35 86 19Q98 17 102 30Q102 14 112 13Q120 24 102 30Q117 26 116 39Q100 43 102 30Z','#e87993',1.6)+dot(102,30,3,gold)+line('M98 36V58M104 39V51',gold,1.8)+dot(98,59,2,gold);
    break;
  case 'sunAfro':
    back=path('M117 72Q80 82 83 52Q69 30 95 21Q99 2 128 9Q164 0 170 31L142 67Z',shade);
    for(const [x,y,r] of [[91,34,12],[88,52,13],[96,69,13],[110,75,12],[123,73,11],[111,18,12],[136,16,11]])back+=curl(x,y,r);
    front=path('M112 49Q92 12 139 10Q169 6 176 33Q155 26 142 43L121 57Z',base);
    for(const [x,y,r] of [[106,32,14],[121,21,13],[142,17,12],[161,24,12],[171,33,8],[149,32,10],[132,40,10],[121,56,11]])front+=curl(x,y,r);
    ornament=path('M105 16Q124 28 106 64L100 58Q113 33 99 21Z','#df8b32',1.5)+line('M104 23L110 27M105 50L110 47',gold,2);
    break;
  case 'antler':
    back=path('M136 15Q103 8 99 34Q92 56 81 63L95 65Q76 84 88 104Q90 93 110 87L107 106Q139 93 139 36Z',shade)+line('M105 37Q107 64 91 83M119 68L111 85',glint,2);
    front=path('M119 61Q94 35 116 20Q151 1 176 28L180 41 161 30 155 42 147 23Q111 48 138 69Q122 72 119 51Z',base)+line('M116 37Q131 18 149 17M155 20L165 27',glint,2.4);
    ornament=path('M115 35L92 20 89 8 98 17 102 8 104 22 114 27 116 15 120 27Z','#cb9a55',1.6)+path('M117 33Q123 18 132 27Q130 36 117 33M117 34Q102 29 103 43Q114 45 117 34Z','#6bb988',1.4)+dot(117,34,3,gold);
    break;
  case 'painter':
    back=path('M137 23Q102 8 99 44Q101 63 88 66Q94 84 113 74Q129 86 135 63Z',shade)+line('M107 48Q110 65 98 69Q111 75 119 65',glint,2);
    front=path('M111 57Q94 32 130 19Q161 8 180 39Q162 38 154 28Q139 53 122 42Q119 59 135 55Q129 72 113 64Z',base)+line('M118 38Q140 48 152 26M125 64Q115 64 115 53',glint,2.4);
    ornament=path('M94 32C80 7 131 2 156 10Q172 13 174 21Q134 14 103 39Z','#b54532',2.4)+line('M101 38Q143 13 174 21M120 8L117 3','#512624',3)+line('M96 23Q105 14 120 14','#fc9967',2.4)+dot(108,29,3,gold);
    break;
  case 'comet':
    back=path('M130 17L110 4 112 16 85 10 99 29 75 34 95 46 80 65 105 59 90 81 115 74 109 99 137 73Z',shade)+line('M111 31L93 35 110 43 95 55M121 59L106 69',glint,2);
    front=path('M110 55L101 22 129 25 123 7 150 18 157 5 178 25 183 43 163 27 158 40 151 27 129 62 134 38 120 51 116 41Z',base)+line('M113 32L124 34M135 19L145 23M159 17L168 25',glint,2.5);
    break;
  case 'spartan':
    back=path('M149 19L125 10Q97 5 93 35L103 27 94 50 107 40 104 60 118 52Z',shade)+line('M105 23L112 18M101 36L112 28',glint,2);
    front=path('M112 51Q104 28 126 18Q148 7 174 29L177 37 150 30 129 43 123 57Z',shade)+path('M106 33L118 11 135 15 138 6 157 13 172 12 178 29 150 23 127 32Z',base)+line('M116 36L124 42M113 42L120 47M132 20L154 18',glint,2);
    ornament=path('M105 29Q144 13 175 26L177 33Q142 21 106 37Z','#b23c2c',1.5)+path('M109 32L88 29 82 37 108 36 91 45 89 54 112 37Z','#c34b38',1.3)+line('M123 28L145 24',gold,1.8);
    break;
  case 'archivist':
    back=path('M146 19Q108 6 99 36L115 66 128 49Z',shade)+dot(100,50,14,base)+line('M94 44q15 2 9 13M94 49l6 7',glint);
    front=path('M111 54Q97 21 131 17Q171 2 180 38Q159 40 155 26Q149 45 121 40L125 60Z',base)+line('M117 34Q149 29 154 17M121 25Q141 25 147 19',glint,2)+path('M144 17Q166 19 156 44Q158 24 138 23Z','#ede2b1',1.4);
    ornament=line('M89 59L110 40',gold,3)+dot(109,40,3,'#5baeb0');
    break;
  case 'elfRanger':
    back=path('M139 15Q104 6 98 39L101 52Q74 69 86 107L101 85 105 110Q137 85 126 38Z',shade)+line('M111 52Q106 76 94 83',glint,2)+braid(97,47,10,8,.86);
    front=path('M115 55Q92 11 142 12Q170 10 179 37L158 26 161 40 145 24 128 48 124 62Z',base)+line('M112 31Q137 26 143 17M154 19L165 27',glint,2);
    ornament=path('M126 44L99 38Q108 59 123 54Z','#ffefcf',1.5)+line('M109 44L120 49',gold,2)+braid(151,25,69,6,.8)+path('M116 36l4 6 -4 6 -4 -6Z','#5ad6af',1);
    break;
  case 'stormBoy':
    back=path('M144 24L117 6 118 18 88 16 101 31 83 43 106 45 97 61 117 56 114 72 138 55Z',shade)+line('M116 29L101 22M98 40L111 39',glint,2);
    front=path('M108 42L113 14 134 18 151 4 151 16 176 11 169 23 185 29 166 31 155 42 156 27 134 51 137 31 121 54 119 37Z',base)+line('M120 22L127 25M139 22L145 15M158 21L165 18',glint,2);
    break;
  case 'babylon':
    back=path('M133 15Q91 9 97 53L97 82 129 84Z',shade);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)back+=curl(100+i*12,51+j*13,7);
    front=path('M111 51Q100 12 143 11Q169 12 181 34L149 32 128 51Z',base);
    for(let i=0;i<5;i++)front+=curl(119+i*13,37-Math.sin(i*.7)*5,7);
    ornament=path('M116 24Q146 13 173 23L176 30Q146 22 116 32Z','#256080',1.5)+line('M118 24Q145 14 172 24M118 31Q143 22 175 29',gold,2)+path('M145 17l6 7 -6 6 -6 -6Z',gold,1.3)+curl(114,30,7);
    break;
  case 'roundAfro':
    back=path('M135 68Q123 90 102 78Q77 77 80 56Q64 41 83 27Q81 11 105 12Q122 1 144 10L150 54Z',shade);
    for(const [x,y] of [[92,25],[83,45],[94,62],[112,72]])back+=line('M'+x+' '+y+'q-2 -7 5 -6q6 0 4 6',glint,2.2);
    front=path('M111 57C92 53 91 37 102 29Q95 16 120 11Q132 1 145 9Q170 3 172 18Q186 21 178 36Q164 30 151 33Q144 42 131 38L122 60Z',base)+line('M110 31q-4 -9 7 -9M129 18q6 -7 11 0M153 19q6 -7 11 2M107 45q7 7 11 1',glint,2.4);
    break;
  case 'beanie':
    back=path('M125 27L95 32 98 51 89 63 102 60 96 75 114 68 120 77 132 49Z',shade)+line('M109 45L104 57M115 53L109 65',glint,2);
    front=path('M112 49L104 28 167 21 181 41 159 34 151 43 152 31 130 48 128 41 121 59Z',base)+line('M116 41L124 34M140 31L134 38',glint,2);
    ornament=path('M96 38Q75 9 113 7Q160 -2 173 26Z','#326868',2.2)+path('M93 34Q119 15 175 22L179 32Q132 24 100 46Z','#538c80',2)+line('M104 31l5 9M115 26l4 9M127 23l3 9M138 22l2 8M162 23l1 7','#21474b',1.7)+path('M145 20H157V31H145Z','#e9b569',1.2);
    break;
  case 'phoenix':
    back=path('M148 20Q126 1 111 15L85 5 95 22 75 19 92 36 82 49 106 42 98 67 121 53Z',shade)+path('M106 26Q72 63 84 103L94 75 99 93 114 47Z',base)+line('M87 27L104 31M90 76L101 49',glint,2.5);
    front=path('M113 53Q104 38 107 23L123 29 125 9 144 19 158 6 157 17 177 17 170 24 181 39 152 28 142 55 137 32 121 46Z',base)+line('M119 34L131 31M132 19L140 24M151 22L162 20',glint,2.5);
    ornament=path('M102 33L94 18 112 28 115 38Z','#ed8338',1.4)+dot(111,34,3,gold);
    break;

  case 'jadeBlade':
    back=path('M130 18L113 9 101 20 81 12 92 31 76 39 99 41Q75 58 76 91L92 74 89 108Q127 69 116 34Z',shade)+line('M103 44Q86 65 85 75M97 85L106 65',glint,2.2);
    front=path('M112 55L100 27 135 14 142 5 173 22 182 41 164 30 169 43 145 24Q137 38 147 62L129 44 125 57 121 40Z',base)+line('M110 30L134 21M150 19L160 23M135 34L139 48',glint,2);
    ornament=path('M99 26L108 19 116 33 107 38Z','#cf413b',1.4)+line('M104 24L112 34',gold,2.5);
    break;

  case 'pageBob':
    back=path('M138 16Q108 11 100 37L96 72Q108 79 131 74L147 54Z','#462933')+line('M110 31Q102 44 103 68M116 61L115 72','#ae6456');
    front=path('M109 57Q95 11 141 12Q172 10 180 39L165 39 162 32 160 40 143 41 140 70 130 76 129 62 122 72Z','#462933')+line('M112 36Q116 22 136 19M145 22L145 34M152 24L154 34','#cc7961',2)+line('M117 42L116 56M124 41L123 55',gold,2.5);
    break;
  case 'crownWeave':
    back=dot(105,35,21,'#643921')+dot(102,34,13,'#995a30')+path('M102 54Q85 66 84 81L96 71 103 89 111 50Z','#984431')+line('M91 33q7 -12 16 -6t-4 13',gold,2);
    front=path('M114 62Q93 19 135 14Q170 9 178 41Q166 37 155 29Q151 41 133 47Q134 61 126 67L126 53Z','#67391f');
    for(let i=0;i<7;i++){
      const x=111+i*9.4,y=33-16*Math.sin(i*.52);
      front+='<g transform="translate('+x+' '+y+') rotate('+(-48+i*17)+')">'+path('M-7 0Q-3 -11 8 -4Q10 3 -3 6Z',i%2?'#b66d36':'#91502d',1.5)+line('M-3 -3Q1 0 3 3',gold,1.4)+'</g>';
    }
    front+=line('M145 32Q133 43 121 42',gold)+dot(123,48,3,gold);
    break;
  case 'cloudCurls':
    back=path('M119 19C88 -2 72 30 85 38C66 56 83 77 95 72C94 94 129 91 132 73L151 27Z','#4b3033');
    for(const [x,y] of [[96,24],[86,49],[101,65],[116,77]])back+=line('M'+x+' '+y+'c-10 5 -4 15 3 11q5 -4 -1 -6','#bf7762',2);
    front=path('M105 49Q92 25 124 16Q159 1 173 36Q158 30 147 41Q137 60 122 59Z','#4b3033');
    for(const [x,y,r] of [[115,30,15],[131,19,13],[150,21,14],[166,29,12],[143,35,11],[125,46,14],[117,58,10]]){
      front+=dot(x,y,r,'#513236')+line('M'+(x-5)+' '+(y-1)+'q7 -9 11 0q2 6 -5 6','#cd8568',1.8);
    }
    break;
  case 'marcel':
    back=path('M132 15C94 6 91 39 101 50C88 58 93 87 117 76Q135 87 144 60Z','#753d26')+line('M100 34C113 50 96 57 102 66Q111 75 120 65','#eda467',2.4);
    front=path('M113 58C86 26 128 4 152 14Q179 13 180 39Q164 41 155 29C140 58 118 33 123 54Q137 48 136 61Q130 73 119 64Z','#753d26')+line('M111 38Q119 18 142 24Q159 33 167 24M112 46C129 26 139 49 153 27M118 57Q124 68 130 59','#f0a55d',2.2);
    front+=line('M124 34L117 26M128 31L121 23','#ffe1a4',2.4);
    break;
  case 'lunaBraid':
    back=path('M137 18C97 9 92 25 100 46L108 66 124 74 145 45Z','#342a50');
    for(let i=0;i<6;i++){
      const x=110-3.1*i,y=48+i*9;
      back+='<g transform="translate('+x+' '+y+')">'+path('M-7 -6Q10 -8 8 1L-1 10Q-12 4 -7 -6Z','#4e396a',1.7)+line('M-6 -3L4 4M5 -3L-1 1','#b29ada',1.6)+'</g>';
    }
    back+=path('M92 100L99 104 95 117 90 110 83 113Z','#503673')+line('M88 100L99 104',gold,3);
    front=path('M114 61Q90 13 142 11Q174 10 180 44Q163 29 154 36L146 49 140 36Q123 49 135 70Q116 64 120 43Z','#342a50')+line('M113 39Q118 22 138 20M155 21Q165 22 171 32M134 35Q123 45 129 56','#9c87ba',2);
    front+=path('M152 17A9 9 0 1 0 158 30Q144 31 152 17Z',gold,1)+line('M118 28L121 36M115 33L124 31',gold,1.8);
    break;
  case 'prismCut':
    back=path('M135 20L93 22 103 33 80 66 101 57 83 97 108 83 109 105 134 63Z','#28304a')+path('M105 43L91 61 107 53 96 80 116 52Z','#c65289')+line('M113 63L98 86',blue,3);
    front=path('M119 58L97 31 120 32 105 21 143 9 177 23 181 40 166 29 142 44 128 68 128 46Z','#252b45')+path('M102 32L141 9 165 16 134 35 115 58 119 38Z','#31b9bb',1.8)+path('M172 18L154 35 137 42 151 24Z','#e6609e',1.6)+line('M110 30L137 17',blue,2.5);
    break;
  case 'angleFade':
    back=path('M127 18L96 24 111 31 102 46 114 65 132 57Z','#302a2a')+line('M107 43L117 49M111 52L118 55',shine);
    front=path('M114 52L102 23 122 13 162 14 181 28 147 45 151 33 127 41 124 57Z','#302a2a')+path('M110 38L125 45 124 61 113 53Z','#7e6355',1.5)+line('M116 25L144 19M115 44L122 49','#c69575',2);
    break;
  case 'cornrows':
    back=path('M139 19Q88 11 99 49L120 60Z','#352628');
    for(let i=0;i<3;i++){
      const x=99+i*9;
      back+=line('M'+x+' 37q-12 26 -9 '+(48+i*6),'#231d1d',8);
      for(let j=0;j<7+i;j++)back+=line('M'+(x-10+8*Math.exp(-j*.45))+' '+(42+j*6)+'l4 3','#a87655',2);
      back+=line('M'+(x-12)+' '+(82+i*6)+'h6',gold,3);
    }
    front=path('M109 43Q102 11 143 14Q168 17 178 37L154 32 139 41 123 39 124 60Z','#34262a');
    for(let i=0;i<5;i++){
      const d='M'+(108+i*3)+' '+(29+i*5)+'Q'+(126+i*4)+' '+(3+i*7)+' '+(171-i*8)+' '+(27+i*3);
      front+=line(d,'#231d1d',6)+line(d,'#b37b54',2).replace('<path','<path stroke-dasharray="3 3"');
    }
    front+=line('M117 36l6 6M126 30l5 5',gold,2.5);
    break;
  case 'highAfro':
    back=path('M122 60Q91 64 92 41Q79 32 93 19Q96 7 113 10Q134 -1 150 8Q175 2 179 24L158 51Z','#30242b')+line('M95 30Q90 23 100 22M99 46Q92 42 98 36','#825451',2.1);
    front=path('M113 52Q101 46 104 35Q95 22 110 17Q110 6 127 9Q136 0 146 8Q163 2 168 14Q184 15 179 32L158 31 130 39 124 58Z','#382730')+path('M111 40L126 41 123 58 114 51Z','#795453',1.4)+line('M115 30Q112 19 122 21M133 16Q138 10 144 16M155 22Q161 15 166 22M114 45L122 47','#b87a61',2.2);
    break;
  case 'pompadour':
    back=path('M132 19Q101 13 101 38L115 63 131 55Z','#483328')+line('M106 36L115 43M108 44L117 51','#b87949',2);
    front=path('M113 55Q95 26 123 20C144 16 153 -2 175 10Q190 19 173 34Q162 39 155 28C145 41 125 28 124 54L119 63Z','#4c3129')+line('M110 34C124 18 139 34 157 15Q172 6 175 19Q176 28 167 25M131 31Q144 30 151 25','#e19e5e',2.4);
    break;
  case 'wanderer':
    back=path('M136 20Q101 2 94 32L103 48Q76 61 81 95L96 82 94 107Q127 92 120 58Z','#515269')+path('M99 45L111 49 108 57 96 52Z',gold)+line('M103 61Q91 69 89 81M110 60Q116 79 101 94','#cfdae3',2);
    front=path('M114 60Q96 20 130 13L141 18Q162 6 181 38L158 27 150 39Q130 49 142 70Q121 59 131 38L116 52Z','#55576b')+path('M148 21Q169 19 163 44Q177 34 168 22Z','#e7dec7',1.5)+line('M112 37L133 22M140 27Q125 48 136 61','#c8d1de',2.5);
    break;
  case 'sideFin':
    back=path('M144 14L104 8 110 20 83 19 98 37 86 47 110 47 106 63 128 53Z','#323048')+path('M116 18L93 24 108 34 98 41 119 37Z','#f58440',1.7);
    front=path('M114 54L106 32 124 18 153 10 176 26 143 38 129 57Z','#58516c')+path('M108 32L99 9 129 17 146 4 147 16 174 12 166 23 182 30 148 34 124 26Z','#ed6838',2.2)+line('M121 21L142 12M144 25L162 18','#ffcc62',2.5)+line('M117 38L134 43M119 44L129 48',blue,2.2);
    break;
  case 'long':
  case 'mane':
    back=hair==='long'?path('M152 14Q105 6 104 46L98 102 131 99 151 63 179 91Q191 22 152 14Z',shade)+line('M111 46L106 94M116 70L114 90',glint):
      path('M142 18Q103 5 104 48L96 83 107 77 108 92 120 80 125 88 142 57Z',shade)+line('M113 41L105 70M119 61L114 76',glint);
    front=hair==='long'?path('M112 94Q113 71 109 50C101 7 166 1 180 38Q165 34 157 22Q139 31 134 95Z',base)+line('M121 75Q113 32 141 21M127 84L128 56M162 22L171 31',glint,2):
      path('M113 66Q91 19 138 13Q168 9 180 35L157 25Q140 46 128 44L123 72 119 55Z',base)+line('M114 39Q116 21 145 19M124 39L144 27',glint,2);
    break;
  case 'waves':
  case 'victoria':
    back=path('M136 14C87 11 112 43 97 55C79 72 111 78 90 91Q107 108 125 90L135 49Z',shade)+line('M106 54Q91 64 109 76Q116 85 104 91',glint,2);
    front=path('M115 29C129 3 165 11 180 36Q165 35 155 25C147 43 123 35 133 57Q141 72 123 81Q114 84 106 76Q125 76 114 57Q103 44 115 29Z',base)+line('M117 44Q121 28 148 22M121 54Q133 68 119 75',glint,2);
    if(hair==='victoria'){
      back+=path('M116 48Q85 31 102 14Q122 -1 139 18L136 42Z',base)+line('M107 31Q97 12 120 13',glint,2);
      front+=curl(128,25,10)+curl(144,20,9)+curl(158,22,8);
      for(let i=0;i<4;i++)front+=curl(109+3*(i%2),53+i*12,8-i*.5);
      ornament=dot(113,35,3,gold)+dot(118,30,2.5,gold);
    }
    break;
  case 'braids':
    back=braid(113,46,15,7,.92)+braid(172,47,-9,6,.82);
    front=path('M118 59Q92 19 145 13Q176 15 179 40Q158 35 149 23Q136 44 118 59Z',base)+line('M114 39Q120 24 141 20M119 46L135 32M157 23L171 32',glint,2);
    break;
  case 'pony':
    back=path('M119 32C73 -14 99 71 68 51C78 85 107 63 104 40Q107 26 119 38Z',shade)+line('M97 30Q96 61 83 62',glint,2);
    front=path('M120 61Q103 46 109 26Q149 1 178 39L158 29Q140 54 120 61Z',base)+line('M115 33Q139 16 156 22M115 42Q130 40 144 30',glint,2);
    ornament=line('M111 23L105 35','#b64b30',4);
    break;
  case 'bun':
  case 'messy':
  case 'samurai':{
    const top=hair==='samurai',x=top?131:106;
    back=dot(x,18,14,shade)+line('M'+(x-9)+' 19q4 -16 17 -6q7 8 -6 11',glint,1.8);
    if(!top)back+=path('M97 34C76 26 99 1 112 11M109 11C130 0 132 26 116 30M102 31Q88 31 88 45');
    if(hair==='messy')back+=path('M89 12L115 40M93 21Q75 19 77 32M110 18Q99 1 85 6M89 48Q80 36 100 26','none',2);
    front=top?path('M120 59C94 21 141 6 164 23L177 38 151 28 128 40 124 56Z',base)+line('M116 34Q124 19 146 22M121 38L132 32',glint,2):
      path('M124 65C104 61 103 24 131 19Q164 13 178 43L160 31Q151 52 124 65Z',base);
    if(hair==='messy')front+=path('M143 29Q126 46 145 62Q122 55 129 38M151 23L177 31 169 26',base)+line('M114 41Q122 25 141 24',glint,2);
    break;
  }
  case 'ruffle':
    back=path('M124 55L109 62 110 46 98 48 115 25Z',shade);
    front=path('M114 54L109 42 98 27 115 29 109 13 134 20 148 7 153 19 180 14 165 27 181 36 150 32 139 44 138 35 120 53Z',base)+line('M119 25L134 29 146 19M118 37L126 35',glint,2);
    break;
  case 'short':
    back=path('M121 55Q104 31 129 22L132 42Z',shade);
    front=path('M121 60Q96 25 134 18Q161 12 178 38L148 32 127 43Z',base)+line('M118 35Q128 21 148 23',glint,2);
    break;
  }
  // The extensions sit behind the skull. Pins and emitters rest on the outer locks.
  if(variant){
    const light=(x,y,r,color,alpha=1)=>'<circle class="cmn-spark" cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="none" fill="'+color+'" opacity="'+alpha+'"/>';
    const star=(x,y,r,c)=>light(x,y,r*1.5,c,.24)+'<path class="cmn-glint" transform="translate('+x+' '+y+') scale('+r/6+')" d="M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z" fill="#fffde5" stroke="'+c+'" stroke-width="1.7"/>';
    const node=(x,y,c)=>dot(x,y,6,'#212239')+light(x,y,4,c)+light(x,y,1.9,'#fff')+'<circle class="cmn-radio" cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="'+c+'" stroke-width="1.5"/>';
    const jade='#38ef91',red='#ff4058',amber='#ffb623',ice='#84eeff';
    switch(g.hair){
    case 'moonWolf':
      back+=star(93,28,5,'#af8afa')+star(82,70,4,amber)+light(87,43,2,amber);
      front+=line('M110 61Q109 78 96 85M118 79L111 91','#d6b4ff',2.4);
      ornament=path('M126 18C102 15 104 47 129 39C116 37 115 24 126 18Z','#ffda70',1.4)+star(130,28,5,amber)+star(106,55,4,amber)+light(99,48,2,'#ffe28e');
      break;
    case 'solarLob':
      back+=line('M106 43Q87 66 98 91',amber,1.6)+star(98,92,5,amber)+star(88,62,4,amber);
      front+=line('M113 73L132 81M112 80L135 88','#ffd776',2.2);
      ornament=path('M119 23L123 30 132 33 124 37 121 47 116 39 107 36 115 32Z','#ffcf58',1.6)+dot(120,35,4,'#fff9ca')+line('M117 44Q110 55 119 65',gold)+star(119,66,5,amber);
      break;
    case 'firefly':
      back+=star(89,35,5,'#70c972')+light(82,51,3,'#77d889')+star(79,82,4,'#60be81');
      front+=line('M116 52Q122 34 141 28M109 90L119 83','#aff47a',2);
      ornament=path('M115 39Q94 33 99 17Q115 19 115 39ZM115 39Q114 18 129 15Q132 31 115 39Z','#8ade80',1.6)+path('M115 39Q103 54 100 40Q103 35 115 39ZM115 39Q130 31 127 43Q123 50 115 39Z','#ffe583',1.4)+dot(115,38,2.7,'#fdf0c0')+star(108,68,5,amber)+star(135,18,3,amber);
      break;
    case 'icePixie':
      back+=glass('M116 42L87 29 102 28 97 12 121 28Z',ice,.56)+star(93,53,4,'#779ada');
      front+=line('M126 31L142 21 154 21','#edfdff',2.4);
      ornament=path('M115 18L121 31 114 45 107 31Z','#a4ecff',1.6)+line('M114 24L114 39M109 31L119 31','#fff',1.8)+star(105,16,4,'#718fee')+star(134,25,4,'#79bcf5');
      break;
    case 'signalWolf':
      back+=glass('M114 51L78 90 98 81 89 105 120 83Z',red,.53)+line('M100 42L85 16','#382335',3)+node(85,16,red);
      front+=line('M103 42L119 28 140 23M101 82L112 72',red,3);
      ornament=path('M101 31L116 34 123 45 115 58 101 55 95 43Z','#302635')+node(109,44,red)+line('M103 54L102 65 95 72','#ff7280',2.5)+light(95,72,2.8,red);
      break;
    case 'matrixLob':
      back+=glass('M111 27L81 41 81 94 110 84Z',jade,.28)+line('M86 49L86 72M92 46L92 56M92 63L92 83M98 57L98 70','#1dba73',2.5);
      front+=glass('M111 46L134 35 130 83 110 97Z',jade,.45)+line('M123 49L123 64 115 71 115 84M129 69V76','#afffcb',1.8);
      ornament=path('M104 31L124 23 126 33 106 42Z','#212c3a')+line('M110 35L121 30',jade,3)+node(105,38,jade);
      break;
    case 'plasmaMullet':
      back+=glass('M111 29L79 22 96 40 74 61 106 54 85 83 114 63Z',jade,.56)+line('M85 54L102 45M94 33L107 39','#b6ffbe',2.5);
      front+=glass('M106 27L134 7 158 12 130 23Z',jade,.75)+line('M113 64L103 83',jade,2.5);
      ornament=path('M104 34H119L126 41 118 50H104Z','#2a3044')+node(114,42,jade)+line('M110 35L99 15','#303343',2.8)+light(99,15,4,jade);
      break;
    case 'rubyBob':
      back+=glass('M116 24L84 31 98 54 80 75 113 67Z',red,.43)+line('M91 36L98 47M96 65L103 57',red,2);
      front+=glass('M111 50L134 37 133 66 104 78Z',red,.56)+line('M111 65L127 56M117 69L126 64','#ffaca5',2);
      ornament=path('M106 30L123 20 131 27 113 42Z','#382638')+line('M112 32L124 25',red,3)+node(111,37,red);
      break;
    }
  }
  const high=['sunAfro','roundAfro','starTwins','lotus','elfWeave','highAfro','cloudCurls','sideFin','pompadour','crest','curls','crownWeave','prismCut'].includes(hair);
  const long=['mane','long','bob','lob','wolf','shag','butterfly','lunaBraid','wanderer','cornrows','marcel','pageBob','prismCut','braids','victoria'].includes(hair);
  const side=long||high?143:136;
  const temple=['mane','long','bob','lob','wolf','shag','butterfly','sunAfro','lotus','elfWeave','antler','comet','jadeBlade','pageBob','cloudCurls','prismCut','wanderer','lunaBraid'].includes(hair)||long||high?141:128;
  if(g.eyes==='round')frames=dot(157,52,8.6,'none')+dot(174,51,7,'none')+path('M148 51L'+temple+' 46M166 51H168','none',1.8);
  if(g.eyes==='visor')frames=line('M'+temple+' 46L149 50','#243947',4)+path('M'+side+' 46Q162 40 181 43L180 57 144 60Z','#286b75')+line('M150 51L175 49','#77fff5',2.5);
  // Recolor the older illustrations by pigment role, keeping jewelry, ties and trim.
  if(tint&&!originalHair[hair]&&hair!=='bald'){
    const accent=new Set(['#42bcb5','#c65289','#31b9bb','#e6609e','#f58440','#ed6838','#f5c56e','#ffe1a4','#b64b30','#e7dec7','#81e8e4','#ffcc62']);
    const low=new Set(['#342a50','#323048','#30242b','#352628','#28304a','#4b3033','#515269']);
    const dye=(svg,isBack)=>svg.replace(/(fill|stroke)="(#[0-9a-f]{6})"/gi,(match,attr,color)=>{
      if(accent.has(color))return match;
      return attr+'="'+(attr==='stroke'?(color==='#231d1d'?shade:glint):low.has(color)&&isBack?shade:base)+'"';
    });
    back=dye(back,true);front=dye(front,false);
  }
  const highlight=front.match(/<path d="([^"]+)" stroke="[^"]+" stroke-width="[^"]+" fill="none"/)?.[1];
  ornament+=detailFx('hair',g.hair,detailArt(g.hair,highlight));
  frames+=detailFx('hair',g.eyes,detailArt(g.eyes));
  const group=(name,body)=>'<g class="cmn-'+name+'">'+body+'</g>';
  const split=layered&&['lunaBraid','wanderer','butterfly','braids','wolf','long','mane','comet','victoria'].includes(hair);
  const rear=group('hair-back',back);
  const faceLayer=group('head',(split?'':rear)+path('M113 41C116 9 174 14 179 47C184 88 111 87 113 41Z','#fffaf0',3.1)+group('hair-front',front)+group('ornament',ornament)+group('eyewear',frames)+
    '<g class="cmn-eyes" fill="#211d1c" stroke="none"><ellipse cx="158" cy="52" rx="2.3" ry="3.1"/><ellipse cx="171" cy="51" rx="1.8" ry="2.7"/></g><path class="cmn-smile" d="M158 62Q164 68 170 61" stroke-width="1.9" stroke="#402935" fill="none"/>' );
  return layered?{rear:split?rear:'',faceLayer}:faceLayer;
}
function portrait(g){
  const ink=items.get(g.ink).color,bg=items.get(g.bg).color;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="63 -4 130 126" aria-hidden="true"><rect x="63" y="-4" width="130" height="126" fill="'+bg+'"/><g fill="none" stroke="'+ink+'" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">'+headArt(g)+'</g></svg>';
}

// Local coordinates shared by the studio, detail view and wardrobe swatches.
// The back falls between chair and spine. The sleeve belongs to the moving arm.
function outfitArt(id,gesture='pen'){
  const p=(d,c='none',w=2)=>'<path d="'+d+'" fill="'+c+'" stroke-width="'+w+'"/>';
  const l=(d,c,w=2)=>'<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+w+'"/>';
  const jewel=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke-width="1.5"/>';
  const gold='#ffd478',cream='#fff0d2',navy='#263454',mint='#62f8c9';
  const star=(x,y,r,c)=>'<path transform="translate('+x+' '+y+') scale('+r/6+')" d="M0 -8L2 -2 6 0 2 2 0 8 -2 2 -6 0 -2 -2Z" fill="'+c+'" stroke-width="1"/>';
  const outline=(d,w)=>'<path d="'+d+'" fill="none" stroke-width="'+w+'"/>';
  const coat=(c)=>p('M126 70Q119 76 115 94L110 118Q125 125 143 118L145 84 138 72Z',c);
  const band=(c)=>p('M113 101L143 104 143 111 112 108Z',c,1.6);
  let back='',torso='',front='',pin='',fabric='',trim='',wide=false,shoulder='';
  switch(id){
  case 'gala':
    fabric='#46263f';trim=gold;
    back=p('M127 71Q102 90 101 132L117 120 129 96Z','#702844');
    torso=coat(fabric)+p('M121 73L139 76 131 103Z',cream)+l('M117 80L130 105 140 82M115 114L142 117',gold,2);
    front=p('M122 76L130 79 138 76V85L130 81 122 85Z','#c14351',1);
    pin=jewel(127,106,2,gold)+jewel(126,112,2,gold);break;
  case 'celestialRobe':
    fabric='#303562';trim=gold;wide=true;
    back=p('M133 70L110 69Q103 107 79 124Q98 139 121 127L138 96Z','#554388')+l('M111 77Q105 108 86 124Q97 132 118 125',gold,2);
    for(const [x,y] of [[101,115],[110,96],[111,122]])back+=star(x,y,4,gold);
    torso=coat(fabric)+band('#7656aa')+l('M121 77L134 99 142 81M113 113L141 117',gold,2);
    front=p('M110 72L136 79 120 94Z','#8662aa');pin=star(123,82,6,gold)+jewel(123,82,2,'#67eefc');break;
  case 'scarf':
    back=p('M127 71Q106 79 102 104L114 109 132 80Z','#c85735')+l('M106 106L104 111M111 108L109 113','#8e3526');
    front=p('M121 69Q132 76 147 72L145 82Q130 85 120 77Z','#d7603b')+l('M124 76L136 80','#ffb479');
    break;
  case 'jumper':
    fabric='#698c74';trim='#cbdda0';torso=coat(fabric)+l('M116 92L122 98 128 92 135 99 142 93M114 112L141 114',trim,3);
    break;
  case 'cape':
    back=p('M134 71Q112 71 88 116Q114 127 135 109L141 75Z','#69467d')+l('M97 113L114 91','#c195d8');
    front=p('M127 71Q114 76 105 109Q123 107 138 77Z','#996cb2');pin=jewel(128,81,4,gold);
    break;
  case 'suit':
    fabric='#465273';trim='#78e9e0';torso=coat(fabric)+l('M122 78L139 89 137 108H116',trim,2.4)+p('M121 90H131V98H121Z','#e99e48');
    break;
  case 'mariner':
    fabric='#faf1d8';trim='#326286';torso=coat(fabric)+l('M120 83L141 87M118 91L142 95M116 99L141 103M114 107L141 111M114 115L135 118',trim,4);
    front=p('M125 70L117 81 131 86 141 74Z','#c5473c')+p('M129 82L121 96 129 92 133 97 135 83Z','#de5744',1.5);
    break;
  case 'linen':
    fabric='#f3ddba';trim='#a75e3d';torso=coat(fabric)+l('M139 86L134 116M123 100L120 113','#c79462');
    front=p('M126 70L118 83 135 91 143 74Z','#fff6df')+p('M133 82L140 78 142 84 134 89 129 84 119 89 120 79Z',trim)+jewel(131,84,2.7,gold);
    for(let y=96;y<117;y+=9)front+=jewel(133,y,1.6,trim);
    break;
  case 'hoodie':
    fabric='#eaa44e';trim='#904a36';back=p('M135 75Q101 54 101 80Q98 99 120 98Z','#be633b')+l('M107 79Q105 91 117 91','#ffce79',3);
    torso=coat(fabric)+p('M114 112L124 101 142 103 142 115Z','#cb743c',1.5)+l('M114 116L140 118',trim,3);
    front=l('M128 78L123 95M134 80L135 97',cream,2.6)+jewel(123,95,1.6,cream)+jewel(135,97,1.6,cream);
    break;
  case 'apron':
    fabric='#d2e5d5';trim='#568a89';torso=coat(fabric)+p('M126 75L132 75 128 89 144 90 143 121 111 118 115 101 122 99Z','#467f82');
    front=p('M119 100L138 102 135 114 118 111Z','#8cc2af',1.5)+l('M122 103L123 109M129 104L129 111','#54897d',1.5)+jewel(125,95,2,gold);
    back=p('M117 99L99 89 100 104 116 103 101 117 110 118Z',trim);
    break;
  case 'plaid':
    fabric='#b53e38';trim='#422b37';torso=coat(fabric)+l('M119 86L142 90M116 100L141 104M115 113L140 116M126 78L117 116M139 82L133 117',trim,4)+l('M120 93L141 96M116 106L140 110M132 80L125 117','#f5ac75',1.6);
    front=p('M121 72L114 82 125 86 139 74Z','#f0c598');
    break;
  case 'tweed':
    fabric='#805139';trim='#d7a15c';torso=coat(fabric)+p('M124 72L143 77 137 104Z',cream)+p('M120 77L115 88 121 87 117 94 136 106 126 78Z','#b8804f');
    front=l('M116 110L129 112',trim,3)+jewel(136,108,2,gold)+jewel(135,116,2,gold);
    shoulder=p('M132 76L137 72 147 80 140 86Z','#b77e52',1.5);
    break;
  case 'raincoat':
    fabric='#f5c648';trim='#36596a';back=p('M128 71Q100 57 98 82L101 90 119 88Z',fabric)+p('M105 78Q108 70 120 76L112 85Z',trim);
    torso=p('M125 70L142 75 144 122 105 119 114 87Z',fabric)+l('M136 82L133 119',trim,2.3)+p('M112 102L128 104 125 112 110 110Z','#efa62e',1.5);
    front=jewel(136,95,2,trim)+jewel(135,108,2,trim)+l('M109 115L142 118','#fff7cc',3);
    break;
  case 'kimono':
    fabric='#91455c';trim='#ffce91';wide=true;
    back=p('M118 94Q92 78 99 104L110 102 99 117 119 111Z','#e59470')+p('M105 94L114 98 110 108 102 104Z',gold);
    torso=coat(fabric)+p('M126 70L139 80 116 105 114 96Z','#ebb295')+l('M122 80L142 99','#ffd8b1',3)+band('#e9a153');
    front=star(121,93,5,'#ffe2dc')+star(134,115,4,'#ffcbcc')+jewel(121,113,2.6,'#ffb8bc');
    break;
  case 'laceDress':
    fabric='#412e4e';trim='#e4c0bc';
    back=p('M134 72Q111 79 110 99L89 122Q108 133 132 116Z','#582945')+l('M95 121L112 114 112 122 125 114',trim);
    torso=coat(fabric)+p('M118 90L141 95 141 114 112 110Z','#822f50')+l('M122 94L134 102 119 106M134 96L121 100 132 109',gold,1.6);
    front=p('M120 70L114 82 122 81 123 89 131 84 136 92 144 77Z',cream);pin=jewel(125,85,4,'#c53457');
    break;
  case 'ranger':
    fabric='#48765a';trim='#c18b4f';
    back=p('M133 71Q102 64 100 84L82 119 101 111 98 126 124 115 135 84Z','#305842')+l('M91 111Q109 92 107 79M106 116L117 98','#93be72',2.6);
    torso=coat(fabric)+band('#855138')+p('M120 78L142 98 141 106 117 85Z','#9b6339');
    front=p('M112 86Q115 67 138 76L131 85 121 95Z','#70a066')+p('M115 102H126V113H114Z',trim);pin=jewel(124,85,4,gold);
    break;
  case 'knight':
    fabric='#71859b';trim=gold;
    back=p('M131 70Q111 69 107 92L86 126 113 119 124 127 135 78Z','#a63140')+l('M95 119L115 112 119 120',gold,2);
    torso=coat('#394561')+p('M121 76L143 80 142 104 125 109 114 102Z','#abc6d4')+l('M118 92L131 99 140 96M115 109L140 113M114 115L138 119',cream,2);
    shoulder=p('M119 81Q127 61 145 78L149 85 136 90Z','#a5bccb')+l('M124 80L137 85 145 83',gold,3);
    front=jewel(120,88,3,gold);
    break;
  case 'detective':
    fabric='#b39266';trim='#573a37';
    back=p('M127 72L105 63 111 83 93 125 121 119Z','#886545')+l('M108 96L101 118','#d5b485');
    torso=coat(fabric)+p('M118 74L109 86 119 86 115 93 138 103 128 75Z','#e7c998')+band(trim);
    front=p('M125 101L136 103 135 112 124 110Z',gold)+jewel(121,97,2,trim)+jewel(134,97,2,trim);
    break;
  case 'starMantle':
    fabric='#59458d';trim=gold;wide=true;
    back=p('M137 73Q114 52 105 68L110 80Q105 99 79 116Q93 130 120 126L135 79Z','#352962')+l('M85 115Q97 124 115 121',gold,2.5)+star(104,101,6,gold)+star(96,112,3,cream)+star(112,89,3,cream);
    torso=coat(fabric)+l('M120 79L135 91 117 119M127 116L141 112',gold,2.4);
    front=p('M112 73L133 80 118 92Z','#8062b9')+star(133,104,5,cream);pin=jewel(123,84,5,gold)+jewel(123,84,2.6,'#84e2ef');
    shoulder=star(141,82,4,gold);
    break;
  case 'emberCoat':
    fabric='#932942';trim='#ff9754';
    back=p('M131 71L110 61 106 83 81 105 99 103 87 124 111 115 109 132 134 102Z','#6e223a')+p('M111 88L94 102 109 98 99 116 120 103Z','#f25336',1.5)+l('M102 109L111 100',gold,3);
    torso=coat(fabric)+p('M114 117L125 99 126 111 140 96 142 118Z','#ed5b38')+l('M120 116L128 113 136 108',gold,3);
    front=p('M110 72L138 78 121 94 122 84Z','#ffac49');pin=jewel(124,84,3.6,'#ed4233');
    break;
  case 'pulse':
    fabric='#29334c';trim=mint;
    back=p('M128 70L109 62 105 80 99 83 96 112 113 115Z',navy)+l('M113 70L113 84 104 89 102 104',mint,3)+jewel(102,108,3,mint);
    torso=coat(fabric)+p('M119 76L137 84 125 101 115 97Z','#445a7f')+l('M119 83L128 89 121 97 121 111 141 113',mint,2.6);
    front=p('M128 101H141V109H128Z','#19243c')+l('M131 105H138','#ef6ba6',2.5);
    shoulder=jewel(138,80,5,'#24334b')+jewel(138,80,2.8,mint);
    break;
  case 'aurora':
    fabric='#423b7b';trim='#71f2ff';wide=true;
    back='<g fill-opacity=".62">'+p('M123 74L86 61 98 89 76 121 111 110Z','#49d5f1',1.6)+p('M117 75L101 109 94 134 124 116Z','#b880fa',1.6)+'</g>'+l('M93 70L103 92 88 112M109 104L102 123',trim,2.5);
    torso=coat(fabric)+l('M120 85L134 94 116 107 131 115 141 110','#e0a1ff',3);
    front=p('M110 73L124 80 117 98 109 88Z','#759aff')+jewel(136,103,3.3,trim);pin=star(119,87,6,trim);
    shoulder=p('M129 76L140 73 150 82 141 86Z','#958bea',1.6)+l('M134 77L142 82',trim,2);
    break;
  }
  let sleeve='',raised='';
  if(fabric){
    const end=gesture==='keys'?'Q147 88 159 90':gesture==='spell'?'Q148 89 160 87':'Q146 85 158 88';
    const seam='M134 77'+end;
    sleeve=outline(seam,wide?17:14)+l(seam,fabric,wide?13:10);
    if(wide)sleeve+=p('M129 79L132 99 149 105 160 87 140 79Z',fabric,1.8)+l('M155 88L147 101',trim,3);
    else sleeve+=l(gesture==='keys'?'M151 92L155 84':'M151 90L154 82',trim,3);
    sleeve+=shoulder;
    const reach='M134 76L114 66M139 77L162 76';
    raised=outline(reach,14)+l(reach,fabric,10);
  }
  back+=detailFx('fabric',id,detailArt(id));
  const clasp={starMantle:[123,84],emberCoat:[124,84],aurora:[119,87],laceDress:[125,85],knight:[120,88],ranger:[124,85],pulse:[136,105],detective:[131,106],kimono:[121,93]}[id];
  if(clasp)pin+=detailFx('fabric',id+'-pin','<g transform="translate('+clasp.join(' ')+')"><path class="cmn-flare" fill="#fffad8" d="M0 -6L1 -1 5 0 1 1 0 6 -1 1 -5 0 -1 -1Z"/></g>');
  const layer=(k,s)=>s?'<g data-cloth="'+id+'" class="cmn-garment-'+k+'">'+s+'</g>':'';
  return {back:layer('back',back),torso:layer('torso',torso),front:layer('front',front),pin:layer('pin',pin),sleeve:layer('sleeve',sleeve),raised};
}

function outfitThumb(g){
  const a=outfitArt(g.outfit);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="72 56 100 84" aria-hidden="true"><rect x="72" y="56" width="100" height="84" fill="'+items.get(g.bg).color+'"/><g fill="none" stroke="'+items.get(g.ink).color+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+a.back+'<path d="M135 71Q116 103 119 121L161 126"/>'+a.torso+a.front+a.pin+'<path d="M135 74Q143 84 158 88L169 86"/>'+a.sleeve+'</g></svg>';
}

function artwork(g,books=[]){
  const ink=items.get(g.ink).color, bg=items.get(g.bg).color;
  const path=(d,fill='none',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke-width="'+width+'"/>';
  const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke-width="1.6"/>';
  const wood=g.desk==='carved'?'#aa6741':g.desk==='oak'?'#e2a561':bg;
  const layers=setting(g,books,bg);
  let extras='',tool='',room='',furniture='';
  // One visible spine per book, newest 12, with the same ink as its cover.
  if(!layers.advanced){
  if(g.room!=='empty'&&g.room!=='attic'){
    room+='<ellipse cx="218" cy="169" rx="82" ry="9" fill="#dca86c" stroke-width="1.6"/><ellipse cx="218" cy="169" rx="70" ry="6" fill="none" stroke-width="1.1"/>';
  }
  if(g.room==='attic'){
    room='<rect width="360" height="144" fill="'+wallTint(roomPaint.attic[0],bg)+'" stroke="none"/>'+path('M3 7L90 3 90 9 3 14Z M5 10H12V139H5Z M12 11H52L12 40Z','#ab724b',1.7)+path('M12 16H37L12 33Z',bg,1.4)+room;
    room+=path('M263 7Q326 14 358 53L358 45Q320 5 263 1Z M351 48V143H357V48Z','#ab724b',1.6);
    room+=path('M272 62H337V117H272Z','#ac704b',2)+path('M277 67H332V112H277Z','#f6d594',1.3)+path('M278 93Q288 75 305 95Q317 81 331 86V111H278Z','#819776',1.1);
    room+=dot(316,79,7,'#ffefac')+path('M305 65V115M274 91H335M267 115H341V120H267Z','#ad7248',2);
  }
  if(g.room==='moon'){
    room+=path('M268 108V46A39 39 0 0 1 346 46V108Z','#233457',3)+dot(323,35,10,'#ffdf89');
    for(const [x,y] of [[283,37],[300,20],[298,50],[337,62],[318,70],[290,65]])room+=dot(x,y,1.6,'#ffedb2');
    room+=path('M269 88L280 72L301 93L322 77L345 93V108H269Z','#50678a',1)+path('M308 9V108M269 56H346M261 108H352V114H261Z','#bc8054',2.5);
    if(g.light==='ambient')room+=path('M202 0V23M197 23H207L220 43H184Z','#d9884c')+dot(202,47,4,'#ffce68');
  }
  }
  room+=layers.wall;
  if(g.desk==='carved')furniture=path('M155 102H255V119H155Z','#a86344')+path('M205 102V119M177 110h6M226 110h6');
  if(g.decor==='cup'||g.decor==='crystal')extras+=path('M240 82Q252 78 248 87L242 89M228 79H243L241 94H231Z','#fff3d3')+'<g class="cmn-steam">'+path('M234 75Q229 71 235 67M239 76Q243 72 239 68','none',1.3)+'</g>';
  if(g.decor==='crystal')extras+=path('M251 86L246 69 256 56 265 69 261 86Z','#aa80df')+path('M246 69L256 74 265 69M256 56V86M247 86H265L268 94H244Z','#73539b',1.6);
  if(g.decor==='flowers')extras+=path('M245 84L237 63M245 84V55M245 84L256 62M238 77H252Q258 94 245 94Q232 94 238 77','#72aba1')+dot(237,63,5,'#ed8761')+dot(245,55,5,'#fcc65c')+dot(256,62,5,'#df7866');
  if(g.tool==='typewriter')tool=path('M191 73L197 49 224 49 218 75Z','#fffdf5')+path('M194 70H224L220 94H175L181 82H190Z','#448e89')+path('M179 86H204M186 82H205M191 76H205M197 55H217M196 59H211','none',1.6)+dot(220,74,5,'#82c2b6');
  if(g.tool==='quill')tool=path('M199 79Q176 67 189 43Q208 52 199 79Z','#659e89')+path('M204 94L190 52M194 64L201 57M196 71L186 65');
  if(g.desk==='carved')furniture+=path('M153 120H161M248 120H257M153 158H161M248 158H257','none',1.4);
  if(g.tool==='typewriter')for(let i=0;i<5;i++)tool+=path('M'+(181+i*5)+' 88h2m0 -5h2','none',1.9).replace('fill=', 'stroke="#fff1d2" fill=');
  extras+=layers.objects;
  if(g.tool==='hologram'&&extras)extras='<g transform="translate(44 0) scale(.84 1)">'+extras+'</g>';
  extras=roomDetail(g.desk)+roomDetail(g.tool)+extras;
  const typing=['portable','typewriter','laptop','eink'].includes(g.tool);
  const digital=['tablet','hologram'].includes(g.tool);
  const gesture=typing?'keys':digital?'stylus':g.tool==='spell'?'spell':'pen';
  const dress=outfitArt(g.outfit,gesture);
  // Long braids and projecting locks fall behind the shoulder; bangs remain above the face.
  const {rear,faceLayer}=headArt(g,true);
  let figure=scene.replace('<svg ','<svg class="cmn-mode-'+gesture+'" ');
  if(typing){
    const y=['typewriter','portable'].includes(g.tool)?84:88;
    figure=figure.replace('M134 75L152 94 177 93','M134 75Q152 80 164 83L197 '+(y-3)+'l4 3')
      .replace('M135 74Q143 84 158 88L195 83','M135 74Q145 91 161 90L181 '+(y-2)+'l5 3');
  }else if(g.tool==='spell')figure=figure.replace('M135 74Q143 84 158 88L195 83','M135 74Q151 94 166 86L186 78l4 -5m-4 5h6');
  else {
    const grip={quill:200,codex:200,hologram:197,papyrus:198,tablet:199, journal:197,fountain:197};
    figure=figure.replace('L195 83','L'+(grip[g.tool]||197)+' 83');
  }

  return figure.replace(/<path d="M101 168[^>]+>/,m=>layers.chair||m)
    .replace(/<path fill="#fff9ed"[^>]+>/,m=>layers.desk||m)
    .replace('<path stroke-width="2" d="M34 169',(layers.advanced||g.room==='attic')?'<path opacity="0" stroke-width="2" d="M34 169':'<path stroke-width="2" d="M34 169')
    .replace('</g></svg>',layers.pet+'</g></svg>').replace('#221e1a',ink).replace('stroke-linejoin="round">','stroke-linejoin="round"><rect width="360" height="181" fill="'+bg+'" stroke="none"/>'+room)
    .replace('#fff9ed',wood).replace('<!--head-->',()=>furniture+extras+faceLayer+dress.pin)
    .replace(/<path d="M135 69[^>]+>/,m=>dress.back+rear+m+dress.torso+dress.front)
    .replace(/<g class="cmn-arm"><path [^>]+>/,m=>m+dress.sleeve)
    .replace(/<g class="cmn-cheer"><path [^>]+>/,m=>m+dress.raised)
    .replace(/<path fill="#fffdfa"[^>]+>/,m=>layers.surface||(g.tool==='typewriter'?tool:m))
    .replace(/<path fill="#e3ba78"[\s\S]*?(?=<\/g>)/,m=>typing||g.tool==='spell'?'':layers.pen||tool||m)
    .replace('class="cmn-ink"',(typing||digital||g.tool==='spell')?'visibility="hidden"':'class="cmn-ink"');
}
// Five cumulative, instrument-specific accents. Only the live panel runs them.
function inspirationArt(id){
 const family=({typewriter:'type',portable:'type',laptop:'screen',eink:'screen',hologram:'holo',tablet:'tablet',spell:'magic',crystalNib:'crystal',quill:'feather',codex:'feather',copperNib:'feather',fountain:'ink',papyrus:'ink'})[id]||'lead';
 const [ink,light]=({crystal:['#6446a5','#b2faff'],magic:['#783398','#ffd1fc'],holo:['#165879','#80ffff'],screen:['#235d78','#86f5e6'],tablet:['#5d3d80','#abfff9'],type:['#743e31','#ffce81'],lead:['#8f4e24','#ffe29c'],feather:['#79431c','#ffc977'],ink:['#193f70','#a4d6ff']})[family];
 const path=(d,c=ink,w=1.8)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 const line=d=>path(d,ink,3.2)+path(d,light,1.6);
 const star=(x,y,r)=>'<path transform="translate('+x+' '+y+') scale('+r/6+')" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8Z" fill="'+light+'" stroke="'+ink+'" stroke-width="1.3"/>';
 const spark=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2" fill="'+light+'" stroke="'+ink+'" stroke-width="1"/>';
 let parts;
 if(family==='type'){
  const y=id==='portable'?69:64;
  parts=[line('M198 '+y+'h15'),line('M181 78l-6 -4M182 73l-2 -5'),line('M222 52l5 -6M225 57l7 -2'),line('M194 43q12 -5 22 0'),star(204,35,5)+spark(188,46)];
 }else if(family==='screen'){
  parts=[line('M179 89h22'),line(id==='eink'?'M193 69h18':'M208 80l4 -21'),line('M219 44l3 -6M224 46l6 -4'),line('M186 72v-6h7v-6h6'),star(207,40,5)+spark(201,49)];
 }else if(family==='tablet'||family==='holo'){
  const holo=family==='holo';
  parts=[line('M182 94l7 -4 7 2 10 -5'),line(holo?'M185 67h21':'M203 82l10 -9h8'),line('M212 68l5 -5h8'),line(holo?'M190 40h19l4 4h12':'M195 69l9 -10h9'),star(217,holo?35:52,5)+spark(225,holo?40:57)];
 }else if(family==='magic'||family==='crystal'){
  const x=family==='magic'?215:193;
  parts=[star(206,78,4),line('M193 73q-9 -8 9 -11t12 -9'),star(x+7,43,5)+spark(x-12,48),line('M179 56q16 -15 39 -3t-24 17'),star(x-8,27,6)+star(x+15,33,3)+spark(x+6,21)];
 }else{
  const quill=family==='feather';
  parts=[line('M203 94q5 -4 12 -2'),line('M209 82l4 -5M213 85l6 -2'),
   quill?line('M202 60q11 -4 10 -14'):line('M210 73q8 -2 10 -9'),
   quill?star(210,40,4)+spark(204,33):star(206,58,4)+spark(215,61),
   family==='ink'?line('M192 55q-8 -10 5 -13t2 6q-5 0 -3 -3'):line(quill?'M177 41q-1 -10 9 -15t10 3':'M182 54q5 -12 18 -9')+star(199,quill?27:44,5)];
 }
 return '<g class="cmn-flow-art" data-family="'+family+'" stroke-linecap="round" stroke-linejoin="round">'+parts.map((part,i)=>'<g class="cmn-flow-'+(i+1)+'">'+part+'</g>').join('')+'</g>';
}

function paint(target,gear,books=[],detail=null,live=false){
  const mini=target.classList.contains('cmn-head-thumb');
  // Render isolated furniture without the character, pet or foreground accessories covering the item.
  const slot=target.dataset.giftSlot||items.get(target.dataset.thumb)?.slot;
  const isolated=!!detail&&['bookcase','wall','sill','plant','chair','floor','pet','light','decor','desk','tool'].includes(slot);
  let src;
  if(isolated){
    const g={...gear,room:'empty',wall:'bareWall',floor:'bareFloor',plant:'nativePlant',sill:'bareSill',chair:'simpleSeat',light:'ambient',pet:'noPet',bookcase:'shelves',decor:'bare',desk:'plain',tool:'pencil',[slot]:gear[slot]};
    if(g.bookcase==='autoCase')g.bookcase=finish(gear);
    const art=setting(g,[],items.get(g.bg).color);
    let shape=slot==='chair'?art.chair:slot==='pet'||slot==='floor'?art.pet:slot==='desk'?art.desk:slot==='tool'?art.surface+art.pen:slot==='decor'?art.objects:art.wall;
    if(['wall','plant','sill','light'].includes(slot))shape=shape.replace(/<g data-shelf="shelves">[\s\S]*?<\/g>/,'');
    if(slot==='desk'&&['carved','oak','plain'].includes(g.desk)||slot==='tool'&&['typewriter','quill','pencil'].includes(g.tool)||slot==='decor'&&['flowers','crystal','cup'].includes(g.decor))shape='';
    src=shape?'<svg xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#30272a" stroke-linejoin="round" stroke-linecap="round">'+shape+'</g></svg>':artwork(g);
  }else src=detail==='outfit'?outfitThumb(gear):detail==='portrait'?portrait(gear):artwork(gear,books);
  if(live)src=src.replace('</svg>',inspirationArt(gear.tool)+'</svg>');
  const svg=new DOMParser().parseFromString(src,'image/svg+xml').documentElement;
  if(detail&&detail!=='portrait'&&detail!=='outfit'){
    svg.setAttribute('viewBox',detail);
    const [, ,width,height]=detail.split(' ').map(Number);
    svg.style.aspectRatio=width+' / '+height;
    svg.style.width='auto';svg.style.maxWidth='100%';
    svg.style.margin='auto';
  }
  if(svg.localName!=='svg')throw Error('Ilustración inválida');
  if(mini)for(const effect of svg.querySelectorAll('.cmn-fx'))effect.remove();
  target.replaceChildren(target.ownerDocument.importNode(svg,true));
}

class CamenaModal extends Modal {
  open(){
    const r=this.plugin.root;
    const focused=r?.ownerDocument.activeElement;
    this.origin=r?.contains(focused)?focused:null;
    this.contentEl.lang=language;
    const heading=this instanceof TimeCapsules?local('Cápsulas del tiempo','Time capsules'):this instanceof WritingSession?local('Sesión de escritura','Writing session'):this instanceof Rivalry?local('Rivalidad','Rivalry'):this instanceof Diary?local('Diario','Diary'):this instanceof Challenges?local('Desafíos','Challenges'):this instanceof Statistics?local('Estadísticas','Statistics'):this instanceof Achievements?'Logros':this instanceof Shop?(this.inventory?'Inventario':'Tienda'):this instanceof Library?'Biblioteca':this instanceof Projects?'Proyectos':'Ajustes';
    this.modalEl.setAttribute('aria-label','Camena · '+trUI(heading));
    this.contentEl.classList.add('cmn-dialog');
    this.contentEl.classList.toggle('cmn-contrast',this.plugin.state.contrast);
    motionClasses(this.contentEl,this.plugin.state);
    super.open();applyAccent(this.contentEl,this.plugin.state);
    r?.classList.add('cmn-obscured');
  }
  returnFocus(){
    this.plugin.root?.classList.remove('cmn-obscured');
    const origin=this.origin;
    if(origin)queueMicrotask(()=>{if(origin.isConnected&&this.plugin.dialog===this)origin.focus();});
  }
}
const local=(es,en)=>language==='en'?en:es;
const awardName=x=>local(x.f.esNames[x.index],x.f.enNames[x.index]);
function conditionFor(x){
 const n=x.target;
 if(n===1){
  const single={library:['Publicá una obra de 500 palabras o más','Publish a work of 500+ words'],collection:['Conseguí tu primer artículo','Collect your first item'],rooms:['Conseguí otra habitación','Get another room'],workshop:['Conseguí un artículo de una categoría','Collect an item in one category']};
  if(single[x.f.id])return local(...single[x.f.id]);
 }
 if(x.f.id==='royalty'&&n===10000)return local('Alcanzá +1 moneda/s en regalías','Reach +1 coin/s in royalties');
 return local(x.f.condition,x.f.hint).replace('#',x.f.id==='royalty'?rateText(n):fmt(n));
}
function emblem(parent,x){
 const ns='http://www.w3.org/2000/svg';
 const svg=parent.ownerDocument.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 68 72');svg.setAttribute('aria-hidden','true');
 function path(d,fill='none',width=2){
  const node=parent.ownerDocument.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({d,fill,stroke:'currentColor','stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}))node.setAttribute(k,String(v));
  svg.appendChild(node);return node;
 }
 path('M34 3C52 3 64 15 64 32Q65 55 42 62L34 67L25 62C10 58 3 47 4 32Q5 5 34 3Z','var(--seal)',1.6);
 path('M12 44C3 23 18 7 34 7C51 6 66 23 56 45', 'none',.85);
 path(x.f.path,'none',2.25).setAttribute('transform','translate(8 3) scale(.86)');
 for(let i=0;i<x.f.goals.length;i++){
  const a=x.f.goals.length===1?34:17+i*8.5,b=55-Math.abs(2-i)*2;
  path('M'+a+' '+(b-2.5)+'l2 2.5 -2 2.5 -2 -2.5Z',i<=x.index?'currentColor':'none',1);
 }
 parent.appendChild(svg);
}
function meter(parent,label,n,max){
 const bar=el(parent,'progress','cmn-meter');bar.max=max;bar.value=n;
 bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuetext',percentText(n,max));
 return bar;
}
// Local civil hours, independent of UTC offset. Repeated DST hours share one bucket.
// Only opt-in periods and positive hourly counts are stored.
const HOUR=3600000;
const civil=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours())/HOUR;
const dayOf=h=>Math.floor(h/24);
const civilDate=d=>new Date(d*24*HOUR);
// An activity model, not a measurement of attention. All runtime clocks are in ms.
const flowGoals=[0,120000,300000,600000,1200000,1800000];
const flowLabels=[['Preparándose','Preparing'],['En concentración','Concentrating'],['Con inspiración','Inspired'],['En racha','On a roll'],['En flujo','In flow'],['Inspiración absoluta','Full inspiration']];
const flowName=i=>local(...flowLabels[i]);
const flowIdle=600000, flowGrace=90000, flowStep=60000;
function newFlow(t){
 return {start:t,cursor:t,input:t,drop:t+flowGrace,score:0,level:0,active:0,log:null};
}
function beginLog(f,hour){
 f.log={hour,partial:f.cursor!==f.start,origin:f.cursor,base:f.active,stageWords:flowGoals.map(()=>0),marks:[[0,f.level,0]]};
}
function flowMark(f,time,level){
 f.level=level;
 const l=f.log;
 if(l)l.marks.push([time-l.origin,level,f.active-l.base]);
}
function moveFlow(f,time){
 const end=Math.max(f.cursor,Math.min(time,f.input+flowIdle));
 const active=Math.max(0,Math.min(end,f.input+3000)-f.cursor);
 let remaining=active;
 while(f.level<5&&f.score+remaining>=flowGoals[f.level+1]){
  const need=flowGoals[f.level+1]-f.score;
  f.active+=need;f.score+=need;remaining-=need;
  flowMark(f,f.cursor+active-remaining,f.level+1);
 }
 f.active+=remaining;f.score=Math.min(flowGoals[5],f.score+remaining);
 // A short return after a drop needs 30 active seconds to regain that stage.
 while(f.drop<=end){
  if(f.level){
   f.score=flowGoals[f.level]-30000;
   flowMark(f,f.drop,f.level-1);
  }else f.score=0;
  f.drop+=flowStep;
 }
 f.cursor=end;
 return end>=f.input+flowIdle;
}
function flowRow(f){
 const l=f.log;
 return {hour:l.hour,partial:l.partial,elapsed:f.cursor-l.origin,active:f.active-l.base,marks:l.marks.slice(),stageWords:l.stageWords.slice()};
}
function readFlow(row){
 const bad=()=>{throw Error('Sesión de inspiración inválida');};
 if(!row||!natural(row.hour)||row.hour>=70400000||typeof row.partial!=='boolean'||
  !natural(row.elapsed)||!natural(row.active)||row.active>row.elapsed||!Array.isArray(row.marks)||!row.marks.length)bad();
 let t=0,a=0,last=0;
 const marks=row.marks.map((m,i)=>{
  if(!Array.isArray(m)||m.length!==3||!m.every(natural))bad();
  const [when,stage,active]=m;
  if(stage>5||when<t||when>row.elapsed||active<a||active>row.active||active-a>when-t||
    (i?Math.abs(stage-last)!==1:when||active||(!row.partial&&stage)))bad();
  t=when;a=active;last=stage;
  return [when,stage,active];
 });
 if(row.active-a>row.elapsed-t)bad();
 const result={hour:row.hour,partial:row.partial,elapsed:row.elapsed,active:row.active,marks};
 if(row.stageWords!==undefined){
  const a=row.stageWords;
  if(!Array.isArray(a)||a.length!==flowGoals.length||!a.every(natural)||!natural(a.reduce((n,x)=>n+x,0))||
    a.some((x,i)=>x&&!marks.some(m=>m[1]===i)))bad();
  result.stageWords=a.slice();
 }
 return result;
}
// Every row ends at its last observation. No fabricated downward step on close.
function flowReport(row){
 const totals=flowGoals.map(()=>({elapsed:0,active:0,first:null,visits:[],recoveries:[]}));
 const dropped=[];
 row.marks.forEach(([t,k,a],i)=>{
  const next=row.marks[i+1], [end,to,active]=next||[row.elapsed,null,row.active];
  const x=totals[k];
  x.first??=t;x.elapsed+=end-t;x.active+=active-a;
  x.visits.push({duration:end-t,to});
  if(dropped[k]!=null){x.recoveries.push(t-dropped[k]);dropped[k]=null;}
  if(next&&to<k)dropped[k]=end;
 });
 return totals;
}
function flowClock(ms){
 if(ms==null)return '—';
 const n=Math.floor(ms/1000),digits=x=>String(x).padStart(2,'0');
 return [Math.floor(n/3600),digits(Math.floor(n/60)%60),digits(n%60)].join(':');
}
function flowPlot(row,report){
 const max=Math.max(1,...report.map(x=>x.elapsed)),duration=Math.max(1,row.elapsed);
 const bars=report.map(x=>[100*x.active/max,100*(x.elapsed-x.active)/max]);
 const points=row.marks.map(([t,k])=>[100*t/duration,5-k]);
 const path=points.map(([x,y],i)=>i?'H'+x+'V'+y:'M0 '+y).join('')+(row.elapsed?'H100':'');
 return {bars,points,path};
}
function flowCharts(host,row,report,p){
 const L=local,chart=flowPlot(row,report);
 const nav=el(host,'div','cmn-flow-switch');nav.setAttribute('role','group');
 nav.setAttribute('aria-label',L('Vista de sesión','Session view'));
 const bars=el(host,'div','cmn-bars'),timeline=el(host,'div','cmn-timeline');
 const table=el(host,'div','cmn-tabular');
 const views=[bars,timeline,table];
 const choose=i=>{
  p.flowView=i;
  views.forEach((v,k)=>{v.hidden=i!==k;buttons[k].setAttribute('aria-pressed',String(i===k));});
 };
 const buttons=[L('Tiempos','Durations'),L('Evolución','Timeline'),L('Tabla','Table')].map((label,i)=>button(nav,label,null,()=>choose(i)));
 choose(p.flowView??0);
 const legend=el(bars,'div','cmn-bars-key');
 el(legend,'span','',L('Actividad','Active'));el(legend,'span','',L('Pausa','Paused'));
 const group=el(bars,'div','cmn-bars-list'),readout=el(bars,'div','cmn-flow-readout');
 const details=k=>{
  const x=report[k];
  return flowName(k)+' · '+(x.first==null?L('Sin alcanzar','Not reached'):
   [L('Llegada','Arrival')+' '+flowClock(x.first),L('Actividad','Active')+' '+flowClock(x.active),
    L('Pausa','Paused')+' '+flowClock(x.elapsed-x.active),L('Recuperación','Recovery')+' '+flowClock(x.recoveries.at(-1))].join(' · '));
 };
 const highlight=k=>{
  readout.textContent=details(k);
  Array.from(group.children).forEach((b,i)=>b.classList.toggle('is-inspected',k===i));
 };
 report.forEach((x,k)=>{
  const b=button(group,'',null,()=>highlight(k)),total=flowClock(x.first==null?null:x.elapsed);
  b.removeAttribute('title');b.setAttribute('aria-label',details(k)+' · '+L('Total','Total')+' '+total);
  b.onfocus=b.onmouseenter=()=>highlight(k);
  el(b,'span','cmn-bar-name',flowName(k));
  const track=el(b,'span','cmn-bar-track');
  for(const w of chart.bars[k])el(track,'span').style.width=w+'%';
  el(b,'span','cmn-bar-number',total);
 });
 highlight(row.marks.at(-1)[1]);
 const plot=el(timeline,'div','cmn-step');
 const labels=el(plot,'div','cmn-step-labels'),grid=el(plot,'div','cmn-step-grid');
 for(let k=5;k>=0;k--){el(labels,'span','',flowName(k));el(grid,'div','cmn-grid-line');}
 const ns='http://www.w3.org/2000/svg';
 const svg=grid.ownerDocument.createElementNS(ns,'svg'),path=grid.ownerDocument.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 100 5');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d',chart.path);path.setAttribute('vector-effect','non-scaling-stroke');svg.appendChild(path);grid.appendChild(svg);
 const active=el(grid,'span','cmn-step-pointer');
 const axis=el(timeline,'div','cmn-step-axis');
 for(const fraction of [0,.25,.5,.75,1])el(axis,'span','',flowClock(row.elapsed*fraction));
 const cursor=el(grid,'input','cmn-step-input');cursor.type='range';cursor.min='0';cursor.max=String(row.marks.length);cursor.step='1';
 cursor.setAttribute('aria-label',L('Explorar la sesión por tiempo','Explore session by time'));
 const info=el(timeline,'div','cmn-flow-readout');
 let current=0;
 const inspect=t=>{
  t=Math.max(0,Math.min(row.elapsed,Math.round(t)));
  while(current>0&&row.marks[current][0]>t)current--;
  while(current+1<row.marks.length&&row.marks[current+1][0]<=t)current++;
  const [start,k]=row.marks[current],end=row.marks[current+1]?.[0]??row.elapsed;
  active.style.left=(100*t/Math.max(1,row.elapsed))+'%';active.style.top=(5-k)*20+'%';
  cursor.value=String(t===row.elapsed?row.marks.length:current);
  info.textContent=flowName(k)+' · '+flowClock(start)+' – '+flowClock(end)+' · '+L('Permanencia','Time in stage')+' '+flowClock(end-start);
  cursor.setAttribute('aria-valuetext',flowClock(t)+' · '+info.textContent);
 };
 cursor.oninput=()=>inspect(row.marks[+cursor.value]?.[0]??row.elapsed);
 const point=e=>{
  const box=grid.getBoundingClientRect();
  inspect((e.clientX-box.left)*row.elapsed/Math.max(1,box.width));
 };
 cursor.onpointerdown=e=>{
  e.preventDefault();cursor.focus();cursor.setPointerCapture(e.pointerId);point(e);
 };
 cursor.onpointermove=point;
 inspect(row.elapsed);
 el(timeline,'p','',L('Tiempo desde el inicio del registro. Mové el cursor o usá las flechas para recorrer los cambios de estado.','Time from tracking start. Move the pointer or use the arrow keys to explore stage changes.'));
 return table;
}

function flowStats(root,p,rows,live,expanded=false){
 const L=local;
 const wrap=el(root,'details','cj-data cmn-flow-report');
 const summary=el(wrap,'summary');
 summary.textContent=L('Detalle por sesión','Session details')+' · '+fmt(rows.length)+(live?' · '+flowName(p.flow.level):'');
 const body=el(wrap,'div');
 wrap.open=expanded;
 wrap.ontoggle=()=>{
  if(!wrap.open||body.childElementCount)return;
  el(body,'p','',L('Minutos activos para subir de estado: 2, 5, 10, 20 y 30. Tras 90 s de pausa bajás un estado y luego uno por minuto. La sesión termina a los 10 min de inactividad.','Active minutes to advance: 2, 5, 10, 20 and 30. After 90 s idle you drop one stage, then one per minute. Sessions end after 10 idle minutes.'));
  if(!rows.length){el(body,'p','',L('Sin sesiones registradas. Para guardar los tiempos, activá el historial y escribí en una nota.','No recorded sessions. Enable history and write in a note to save times.'));return;}
  let index=rows.length-1;
  const controls=el(body,'div','cj-line');
  const prev=button(controls,L('Anterior','Previous'),null,()=>{index--;draw();});
  const title=el(controls,'select','dropdown cs-session');
  title.setAttribute('aria-label',L('Seleccionar sesión','Select session'));
  rows.forEach((row,i)=>el(title,'option','',(i+1)+' / '+rows.length+' · '+dateLabel(dayOf(row.hour),{day:'numeric',month:'short',year:'numeric'})+' · '+hourLabel(row.hour%24)+'–'+hourLabel(row.hour%24+1)+(live&&i===rows.length-1?L(' · En curso',' · In progress'):'')).value=i);
  title.onchange=()=>{index=+title.value;draw();};
  const next=button(controls,L('Siguiente','Next'),null,()=>{index++;draw();});
  const data=el(body,'div');
  const draw=()=>{
   const row=rows[index],open=live&&index===rows.length-1;
   data.replaceChildren();prev.disabled=index===0;next.disabled=index===rows.length-1;
   title.value=String(index);
   if(row.partial)el(data,'p','',L('Registro parcial. Los tiempos se miden desde que comenzó el registro.','Partial session. Times start when tracking began.'));
   const line=el(data,'div','cmn-flow-kpis');
   for(const [name,value] of [[L('Duración','Elapsed'),row.elapsed],[L('Actividad','Active'),row.active],[L('Pausa','Paused'),row.elapsed-row.active]]){
    const box=el(line,'div');el(box,'small','',name);el(box,'strong','',flowClock(value));
   }
   const report=flowReport(row),tabular=flowCharts(el(data,'div','cmn-flow-views'),row,report,p);
   const area=el(tabular,'div','cmn-flow-table');area.tabIndex=0;
   const table=el(area,'table');table.setAttribute('aria-label',L('Tiempos por estado','Time per stage'));
   const header=el(el(table,'thead'),'tr'),tbody=el(table,'tbody');
   for(const label of [L('Estado','Stage'),L('Llegada','Arrival'),L('Tiempo total','Total time'),L('Actividad','Active'),L('Recuperación','Recovery')])el(header,'th','',label).scope='col';
   report.forEach((x,k)=>{
    const tr=el(tbody,'tr');el(tr,'th','',flowName(k)).scope='row';
    for(const v of [x.first,x.first==null?null:x.elapsed,x.first==null?null:x.active,x.recoveries.at(-1)])el(tr,'td','',flowClock(v));
   });
   el(tabular,'p','',L('Horas, minutos y segundos. Llegada desde el inicio del registro. Recuperación desde el último descenso que se revirtió. El guion indica que no ocurrió.','Hours, minutes and seconds. Arrival from tracking start. Recovery from the last reversed drop. A dash means it did not occur.'));
   const trace=el(data,'details');el(trace,'summary','',L('Permanencia y salidas','Visits and exits'));
   const list=el(trace,'ol');
   row.marks.forEach(([t,k],i)=>{
    const end=row.marks[i+1];
    el(list,'li','',flowClock(t)+' · '+flowName(k)+' · '+flowClock((end?.[0]??row.elapsed)-t)+' · '+(end?(end[1]>k?L('Ascenso','Up'):L('Descenso','Down')):open?L('En curso','Ongoing'):L('Fin de registro','End of record')));
   });
  };draw();
 };
}

const emptyHistory=()=>({enabled:false,spans:[],hours:{}});
function readHistory(h){
 const validHour=n=>natural(n)&&n<70400000;
 const invalid=()=>{throw Error('Historial inválido')};
 if(!h||typeof h.enabled!=='boolean'||!Array.isArray(h.spans)||!h.hours||typeof h.hours!=='object'||Array.isArray(h.hours))invalid();
 const out=emptyHistory();out.enabled=h.enabled;
 let end=-1,sum=0;
 for(const pair of h.spans){
  if(!Array.isArray(pair)||pair.length!==2)invalid();
  const [a,b]=pair;
  if(!validHour(a)||a<=end||(b!==null&&(!validHour(b)||b<a)))invalid();
  end=b??Infinity;out.spans.push([a,b]);
 }
 if((end===Infinity)!==h.enabled)invalid();
 let i=0;
 for(const [key,n] of Object.entries(h.hours)){
  const t=Number(key);
  if(!validHour(t)||String(t)!==key||!natural(n)||!n||!natural(sum+=n))invalid();
  while(i<h.spans.length&&(h.spans[i][1]??Infinity)<t)i++;
  if(!h.spans[i]||t<h.spans[i][0])invalid();
  out.hours[key]=n;
 }
 if(h.challenges!==undefined)out.challenges=readQuestLog(h.challenges);
 if(h.sessions!==undefined){
  if(!Array.isArray(h.sessions))invalid();
  out.sessions=h.sessions.map(readFlow);
 }
 return out;
}
function toggleHistory(h,t){
 const spans=h.spans.map(pair=>pair.slice());
 if(h.enabled){
  const last=spans.at(-1);
  last[1]=Math.max(t,last[0],...Object.keys(h.hours).slice(-1).map(Number));
 }else{
  while(spans.length&&spans.at(-1)[1]>=t)t=Math.min(t,spans.pop()[0]);
  spans.push([t,null]);
 }
 return {...h,enabled:!h.enabled,spans};
}
function recordHistory(s,n,t){
 const h=s.history;
 if(!h.enabled||n<=0)return;
 // A clock moving backwards must not invalidate an earlier save.
 if(t<h.spans.at(-1)[0])s.history=toggleHistory(toggleHistory(h,t),t);
 h.hours[t]=(h.hours[t]||0)+n;
}
function periodStart(day,mode,step=0){
 const d=civilDate(day),m=d.getUTCMonth(),y=d.getUTCFullYear();
 return mode===0?day+step:Date.UTC(y+(mode===2?step:0),mode===1?m+step:0,1)/86400000;
}
function dateLabel(day,opts){
 return civilDate(day).toLocaleDateString(local('es-AR','en-US'),{...opts,timeZone:'UTC'});
}
const hourLabel=i=>String(i).padStart(2,'0')+':00';
const weekday=i=>dateLabel(4+i,{weekday:'short'});
function report(h,now,day,mode){
 const start=periodStart(day,mode),end=periodStart(day,mode,1),today=dayOf(now);
 const days=new Map(),hours=Array(24).fill(0),week=Array(7).fill(0),parts=Array(4).fill(0);
 const inside=t=>t>=start*24&&t<end*24;
 for(const [key,n] of Object.entries(h.hours)){
  const t=+key,d=dayOf(t);
  days.set(d,(days.get(d)||0)+n);
  if(inside(t)){hours[t%24]+=n;week[(d+3)%7]+=n;parts[Math.floor(t%24/6)]+=n;}
 }
 let record=0,streak=0,last=-2;
 for(const d of days.keys()){
  if(d>today)break;
  streak=d===last+1?streak+1:1;record=Math.max(record,streak);last=d;
 }
 if(last<today-1)streak=0;
 const coverage=(a,b)=>h.spans.some(([x,y])=>x<b&&(y??Math.max(now,x))>=a);
 const calendar=[];
 let best=null,total=0,active=0;
 for(let d=start;d<end;d++){
  const value=days.get(d)??(coverage(d*24,d*24+24)?0:null);
  calendar.push({d,value});
  if(value){total+=value;active++;if(!best||best.value<value)best={d,value};}
 }
 const rows=[];
 if(mode===0){
  hours.forEach((n,i)=>rows.push({label:hourLabel(i),value:n||(coverage(start*24+i,start*24+i+1)?0:null)}));
 }else if(mode===1){
  calendar.forEach(({d,value},i)=>rows.push({label:String(i+1),value,d}));
 }else{
  for(let i=0;i<12;i++){
   const d=periodStart(start,1,i),next=periodStart(start,1,i+1);
   const n=calendar.slice(d-start,next-start).reduce((v,r)=>v+(r.value||0),0);
   rows.push({label:dateLabel(d,{month:'short'}),value:n||(coverage(d*24,next*24)?0:null),d});
  }
 }
 return {start,end,rows,calendar,streak,record,hours,week,parts,total,best,active,known:rows.some(r=>r.value!==null)};
}
// Civil periods use local calendar dates. The highest observed date is a
// watermark: moving the clock back never reopens a paid or discarded slot.
const questDay=()=>dayOf(civil(new Date()));
const monday=d=>d-(d+3)%7;
const questKinds=['daily','weekly'];
const questCategories=[['Producción','Production'],['Inspiración','Inspiration'],['Superación','Personal best']];
const questDefs={
 pages:[0,'words',.55,35,'Avanzá en tu manuscrito','Move your manuscript forward'],
 sprint:[0,'peak',.35,45,'Escribí en una sola sesión','Write in one session'],
 sessions:[0,'sessions',0,55,'Sesiones de 50 palabras o más','Sessions with 50 or more words'],
 level:[1,'level',0,50,'Alcanzá el estado indicado','Reach the target stage'],
 ink:[1,'inspired',.24,55,'Escribí desde En concentración','Write from Concentrating onward'],
 flow:[1,'deep',.12,75,'Escribí desde Con inspiración','Write from Inspired onward'],
 stretch:[2,'words',1.1,85,'Superá tu referencia','Exceed your baseline'],
 endurance:[2,'peak',.8,80,'Extendé una sesión','Stretch one session'],
 steady:[2,'best',1.25,95,'Batí la meta en un día','Beat the one-day target'],
 days:[0,'days',0,55,'Días con escritura','Writing days'],
 habit:[1,'litDays',0,70,'Días de escritura con concentración','Days writing while concentrating'],
 prolific:[2,'strongDays',0,90,'Días con media meta diaria','Days at half the daily baseline']
};
const questFields=['words','peak','sessions','level','inspired','deep','best','days','litDays','strongDays'];
const questPool=(week)=>Object.keys(questDefs).slice(0,week?12:9);
function questBaseline(h,day,fallback){
 if(!h.enabled)return [fallback,false];
 const totals=Array(14).fill(0);
 for(let d=0;d<14;d++)for(let i=0;i<24;i++)totals[d]+=h.hours[(day-1-d)*24+i]||0;
 const active=totals.filter(Boolean).sort((a,b)=>a-b);
 if(active.length<3)return [fallback,false];
 const mid=Math.floor(active.length/2);
 return [Math.max(100,Math.min(20000,Math.round((active[mid]+active[Math.floor((active.length-1)/2)])/20)*10)),true];
}
function questTarget(b,id){
 const [,metric,factor]=questDefs[id];
 const fixed={days:3,litDays:2,strongDays:3,sessions:b.week?5:2,level:Math.min(5,(b.base>=1500?3:b.base>=600?2:1)+Number(b.week))};
 if(fixed[metric])return fixed[metric];
 const scale=b.week?(metric==='peak'||metric==='best'?1.4:4):1;
 return Math.max(10,Math.round(b.base*factor*scale/5)*5);
}
function questPrize(b,id){return questDefs[id][3]*(b.week?3:1);}
function questValue(b,id){return b.counts[questDefs[id][1]];}
const questDone=(b,id)=>questValue(b,id)>=questTarget(b,id);
function newBoard(week,day,base,adaptive){
 const pool=questPool(week),used=new Set();
 const draw=category=>{
  const candidates=pool.filter(id=>category==null||questDefs[id][0]===category);
  const different=candidates.filter(id=>!used.has(questDefs[id][1]));
  const choices=different.length?different:candidates;
  const id=choices[Math.floor(Math.random()*choices.length)];
  used.add(questDefs[id][1]);pool.splice(pool.indexOf(id),1);return id;
 };
 const ids=[draw(0),draw(1),draw(2)];
 if(week)ids.push(draw(),draw());
 return {week,start:week?monday(day):day,base,adaptive,ids,discarded:[],counts:Object.fromEntries(questFields.map(k=>[k,0])),today:0,lit:false};
}
function readQuests(q){
 const bad=()=>{throw Error('Desafíos inválidos');};
 if(!q||!natural(q.day)||q.day>=2933333||!natural(q.pending)||!natural(q.base)||q.base<100||q.base>20000)bad();
 const out={day:q.day,base:q.base,pending:q.pending};
 for(const key of questKinds){
  const b=q[key],week=key==='weekly',size=week?5:3;
  if(!b||b.week!==week||b.start!==(week?monday(q.day):q.day)||typeof b.adaptive!=='boolean'||!natural(b.base)||b.base<100||b.base>20000||
   !Array.isArray(b.ids)||b.ids.length!==size||!Array.isArray(b.discarded)||b.discarded.length>size||
   typeof b.lit!=='boolean'||!natural(b.today)||!b.counts||questFields.some(k=>!natural(b.counts[k]))||b.counts.level>5)bad();
  const all=b.ids.concat(b.discarded);
  if(new Set(all).size!==all.length||all.some(id=>!questPool(week).includes(id)))bad();
  out[key]={week,start:b.start,base:b.base,adaptive:b.adaptive,ids:[...b.ids],discarded:[...b.discarded],counts:Object.fromEntries(questFields.map(k=>[k,b.counts[k]])),today:b.today,lit:b.lit};
 }
 return out;
}
// Optional analytics are separate from the two current boards and unpaid coins.
function readQuestLog(rows){
 if(!Array.isArray(rows))throw Error('Registro de desafíos inválido');
 return rows.map(x=>{
  if(!x||typeof x.week!=='boolean'||!questPool(x.week).includes(x.id)||!natural(x.start)||!natural(x.slot)||x.slot>=(x.week?5:3)||
   !natural(x.minute)||!['open','done','swap','expired','paused'].includes(x.status)||!natural(x.duration)||!natural(x.coins)||x.coins!==(x.status==='done'?questPrize(x,x.id):0))throw Error('Registro de desafíos inválido');
  return {week:x.week,start:x.start,slot:x.slot,id:x.id,category:questDefs[x.id][0],minute:x.minute,status:x.status,duration:x.duration,coins:x.coins};
 });
}
function logQuest(h,b,slot,status,minute){
 if(!h.enabled)return;
 const id=b.ids[slot],logs=h.challenges||[];
 let i=logs.length-1;
 for(;i>=0;i--){
  const x=logs[i];
  if(x.week===b.week&&x.start===b.start&&x.slot===slot&&x.id===id&&x.status==='open')break;
 }
 const prior=i>=0?logs[i]:null;
 if(prior&&status==='open'||!prior&&status==='expired')return;
 const entry={week:b.week,start:b.start,slot,id,category:questDefs[id][0],minute:prior?.minute??minute,status,duration:prior?Math.max(0,minute-prior.minute):0,coins:status==='done'?questPrize(b,id):0};
 const copy=logs.slice();if(prior)copy[i]=entry;else copy.push(entry);
 h.challenges=copy;
}
function initQuestLog(h,b,minute){
 if(h.enabled)b.ids.forEach((id,i)=>{if(!questDone(b,id))logQuest(h,b,i,'open',minute);});
}
function renewQuests(s,day=questDay(),minute=Math.floor(Date.now()/60000)){
 const old=s.quests;
 if(old&&day<=old.day)return false;
 const base=old?.base??500,[target,adaptive]=questBaseline(s.history,day,base);
 const q={day,base,pending:old?.pending||0};
 for(const key of questKinds){
  const b=old?.[key],week=key==='weekly';
  if(week&&b?.start===monday(day)){q[key]={...b,today:0,lit:false};continue;}
  if(b&&s.history.enabled){
   const d=civilDate(b.start+(week?7:1));
   const boundary=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()).getTime()/60000;
   b.ids.forEach((id,i)=>{if(!questDone(b,id))logQuest(s.history,b,i,'expired',Math.min(minute,boundary));});
  }
  q[key]=newBoard(week,day,target,adaptive);initQuestLog(s.history,q[key],minute);
 }
 s.quests=q;return true;
}
function grantQuest(s,q,b,i,minute){
 q.pending+=questPrize(b,b.ids[i]);
 logQuest(s.history,b,i,'done',minute);
}
function questProgress(s,f,n,stage,day=questDay(),minute=Math.floor(Date.now()/60000)){
 renewQuests(s,day,minute);
 const old=s.quests,q={...old};
 if(day<q.day)return false;
 for(const key of questKinds){
  const before=q[key],c={...before.counts},b={...before,counts:c};
  const tag=key+'Quest',session=f?.[tag]?.start===b.start?f[tag].words:0;
  if(f)f[tag]={start:b.start,words:session+n};
  c.words+=n;c.peak=Math.max(c.peak,session+n);
  if(session<50&&session+n>=50)c.sessions++;
  c.level=Math.max(c.level,stage);
  if(n&&!b.today)c.days++;
  if(n&&stage>=1){c.inspired+=n;if(!b.lit){b.lit=true;c.litDays++;}}
  if(stage>=2)c.deep+=n;
  const half=Math.ceil(b.base/2);
  if(b.today<half&&b.today+n>=half)c.strongDays++;
  b.today+=n;c.best=Math.max(c.best,b.today);
  b.ids.forEach((id,i)=>{if(!questDone(before,id)&&questDone(b,id))grantQuest(s,q,b,i,minute);});
  q[key]=b;
 }
 s.quests=q;return q.pending!==old.pending;
}
function swapQuest(s,key,i,expected,day=questDay(),minute=Math.floor(Date.now()/60000)){
 const q=s.quests,b=q?.[key];
 if(!questKinds.includes(key)||!b||q.day!==day||b!==expected||!Number.isInteger(i)||!b.ids[i]||b.discarded.length>=b.ids.length||questDone(b,b.ids[i]))return false;
 const pool=questPool(b.week).filter(id=>!b.ids.includes(id)&&!b.discarded.includes(id));
 const pending=pool.filter(id=>!questDone(b,id));
 if(!pending.length)return false;
 const other=b.ids.filter((_,j)=>i!==j).map(k=>questDefs[k][1]);
 const unique=pending.filter(k=>!other.includes(questDefs[k][1]));
 const choices=unique.length?unique:pending;
 const ids=b.ids.slice();ids[i]=choices[Math.floor(Math.random()*choices.length)];
 logQuest(s.history,b,i,'swap',minute);
 const next={...b,ids,discarded:[...b.discarded,b.ids[i]]};
 s.quests={...q,[key]:next};logQuest(s.history,next,i,'open',minute);return true;
}
function collectQuests(s){
 const q=s.quests;
 if(!q?.pending||!natural(s.coins+q.pending))return 0;
 s.coins+=q.pending;s.quests={...q,pending:0};return q.pending;
}

function questTitle(b,id){
 const L=local,g=questTarget(b,id),name=L(...questDefs[id].slice(4));
 if(id==='stretch'&&b.week)return L('Superá cuatro veces tu referencia diaria','Exceed four times your daily baseline');
 if(id==='level')return L('Alcanzá «','Reach “')+flowName(g)+L('»','”');
 if(id==='prolific')return L('Días con al menos ','Days with at least ')+fmt(Math.ceil(b.base/2))+L(' palabras',' words');
 if(id==='habit')return L('Días con palabras desde «En concentración»','Days writing at Concentrating or higher');
 if(id==='ink')return L('Palabras desde «En concentración»','Words at Concentrating or higher');
 if(id==='flow')return L('Palabras desde «Con inspiración»','Words at Inspired or higher');
 return name;
}
class Challenges extends CamenaModal{
 constructor(p){super(p.app);this.plugin=p;this.key='daily';}
 onOpen(){
  this.modalEl.classList.add('cmn-quests-modal');this.contentEl.classList.add('cmn-quests');
  this.build();
  this.clock=setInterval(()=>{if(this.plugin.closed||this.plugin.resetting)return;
   const before=this.plugin.state.quests;
   if(renewQuests(this.plugin.state)){this.plugin.persist();this.build();}
   else if(this.lastBoard!==before[this.key]||this.locked!==(questDay()<before.day))this.build();
  },1000);
 }
 onClose(){clearInterval(this.clock);this.returnFocus();this.contentEl.replaceChildren();}
 build(message='',focus=''){
  const root=this.contentEl,p=this.plugin,s=p.state,q=s.quests,L=local,key=this.key,b=q[key],week=b.week;
  this.lastBoard=b;const locked=this.locked=questDay()<q.day,remaining=b.ids.length-b.discarded.length;
  root.replaceChildren();
  const header=el(root,'div','cq-line');
  el(header,'h2','',L('Desafíos','Challenges'));
  const claim=button(header,q.pending?L('Cobrar ','Collect ')+fmt(q.pending)+L(' monedas',' coins'):L('Sin cobros pendientes','No unclaimed rewards'),null,()=>{
    if(p.closed||p.resetting)return;
    const n=collectQuests(s);if(!n)return;
    p.draw();p.persist();this.build('+'+fmt(n)+L(' monedas · Saldo ',' coins · Balance ')+fmt(s.coins),'tab');
  });
  claim.classList.add('mod-cta','cq-claim');claim.disabled=!q.pending;
  const nav=el(root,'div','cq-line'),tabs=el(nav,'div','cq-tabs');
  for(const k of questKinds){
   const group=q[k],n=group.ids.filter(id=>questDone(group,id)).length;
   const tab=button(tabs,(k==='daily'?L('Diarios','Daily'):L('Semanales','Weekly'))+' · '+n+'/'+group.ids.length,null,()=>{this.key=k;this.build('','tab');});
   tab.dataset.period=k;tab.setAttribute('aria-pressed',String(k===key));
  }
  el(nav,'span','cq-left',L('Reemplazos · ','Replacements · ')+remaining+'/'+b.ids.length);
  const until=dateLabel(b.start+(week?7:1),{weekday:'short',day:'numeric',month:'short'});
  el(root,'div','cq-caption',L('Renovación · ','Resets · ')+until+' · 00:00  ·  '+L('Hora local','Local time'));
  const notice=el(root,'div','cq-status',locked?L('El reloj retrocedió. Los desafíos se reanudarán el ','Clock moved back. Challenges resume on ')+dateLabel(q.day,{dateStyle:'medium'}):message);
  notice.setAttribute('role','status');
  const list=el(root,'div','cq-list');
  b.ids.forEach((id,i)=>{
   const g=questTarget(b,id),n=Math.min(g,questValue(b,id)),done=n===g,category=questDefs[id][0];
   const card=el(list,'div','cq-card'+(done?' cq-done':'')),icon=el(card,'span','cq-icon');
   setIcon(icon,done?'check':['pen-line','sparkles','trending-up'][category]);
   const body=el(card,'div','cq-body');
   const tag=el(body,'div','cq-tag');el(tag,'span','',L(...questCategories[category]));
   el(tag,'span','cq-prize','+'+fmt(questPrize(b,id))+L(' monedas',' coins'));
   const name=questTitle(b,id);
   el(body,'strong','',name);
   const track=el(body,'div','cq-track');meter(track,name,n,g);
   const metric=questDefs[id][1];
   const unit=['words','peak','best','deep','inspired'].includes(metric)?L(' palabras',' words'):
    metric==='sessions'?L(' sesiones',' sessions'):metric==='level'?(g===1?L(' avance',' stage'):L(' avances',' stages')):L(' días',' days');
   el(track,'small','',fmt(n)+' / '+fmt(g)+unit);
   if(done)el(body,'span','cq-complete',L('Completado','Completed'));
   else {
    const swap=button(card,L('Reemplazar','Replace')+' · '+name,'refresh-cw',()=>{
      if(p.closed||p.resetting)return;
      if(renewQuests(s)){p.persist();this.build();return;}
      if(!swapQuest(s,key,i,b)){this.build(L('No hay otro objetivo pendiente disponible.','No alternative pending goal available.'),'tab');return;}
      p.persist();this.build(L('Nuevo objetivo · ','New goal · ')+questTitle(s.quests[key],s.quests[key].ids[i]),'swap'+i);
    });
    swap.classList.add('cq-swap');swap.dataset.index=i;
    swap.disabled=locked||!remaining||!questPool(week).some(k=>!b.ids.includes(k)&&!b.discarded.includes(k)&&!questDone(b,k));
   }
  });
  const info=el(root,'details','cq-config');
  el(info,'summary','',L('Referencia diaria · ','Daily baseline · ')+fmt(b.base)+L(' palabras',' words')+(b.adaptive?L(' · Adaptada',' · Adaptive'):L(' · Manual',' · Manual')));
  el(info,'p','',L('Usamos la mediana de los días con escritura de las últimas dos semanas si el historial está activo y hay al menos tres días registrados. En otro caso usamos tu referencia manual. Las metas con progreso se actualizan en la próxima renovación.','With history enabled we use the median of writing days over the past two weeks, with at least three recorded days. Otherwise we use your manual baseline. Goals in progress update at the next reset.'));
  const form=el(info,'form','cq-line'),label=el(form,'label','',L('Meta manual por día ','Manual daily goal ')),field=el(label,'input');
  field.type='number';field.min='100';field.max='20000';field.step='1';field.required=true;field.value=String(q.base);
  el(form,'button','',L('Guardar','Save')).type='submit';
  form.onsubmit=e=>{e.preventDefault();if(p.closed||p.resetting||!field.checkValidity())return;
   const next={...s.quests,base:Number(field.value)};
   for(const k of questKinds){
    const board=next[k];
    if(!board.adaptive&&!board.counts.words&&!board.counts.level)next[k]={...board,base:next.base};
   }
   s.quests=next;p.persist();this.build(L('Referencia guardada. Las metas en curso se conservan.','Baseline saved. Goals in progress are unchanged.'),'tab');};
  el(root,'p','cq-caption',L('Los reemplazos cuentan el avance del período. Los cupos no se acumulan. Las monedas pendientes no vencen.','Replacements include progress this period. Unused replacements expire. Unclaimed coins never expire.'));
  if(focus)(root.querySelector('[data-index="'+focus.slice(4)+'"]:not(:disabled)')||tabs.querySelector('[aria-pressed=true]')).focus();
 }
}

// Time-based measures use only the sessions whose local start belongs to the filter.
// Old format 25 sessions have no per-stage word counts; never estimate them.
function sessionMetrics(rows){
 const stages=flowGoals.map(()=>({count:0,elapsed:0,active:0,words:0,measured:0,first:[],stay:[],back:[],up:0,down:0}));
 let active=0,elapsed=0,measured=0,words=0,partial=0;
 for(const row of rows){
  active+=row.active;elapsed+=row.elapsed;if(row.partial)partial++;
  if(row.stageWords){measured+=row.active;words+=row.stageWords.reduce((a,b)=>a+b,0);}
  flowReport(row).forEach((x,k)=>{
   if(x.first===null)return;
   const v=stages[k];v.count++;v.elapsed+=x.elapsed;v.active+=x.active;
   if(!row.partial)v.first.push(x.first);
   if(row.stageWords){v.words+=row.stageWords[k];v.measured+=x.active;}
   for(const n of x.recoveries)v.back.push(n);
   for(const visit of x.visits){
    if(visit.to===null)continue;
    if(visit.to>k)v.up++;else v.down++;
    if(!(row.partial&&x.first===0&&visit===x.visits[0]))v.stay.push(visit.duration);
   }
  });
 }
 return {stages,active,elapsed,partial,measured,words,count:rows.length};
}
function questMetrics(log,start,end,today){
 const slots=new Map(),replacements=[];
 for(const x of log){
  if(x.start<start||x.start>=end)continue;
  const key=[x.week,x.start,x.slot].join('/');
  if(x.status==='swap')replacements.push(x);
  slots.set(key,x);
 }
 // Replaced entries are events, not additional objectives. A paused observation
 // without a subsequent outcome is unknown and cannot be called a failure.
 const known=[...slots.values()].filter(x=>x.status!=='swap'&&x.status!=='paused');
 function group(predicate){
  const rows=known.filter(predicate),done=rows.filter(x=>x.status==='done');
  return {count:rows.length,done:done.length,coins:done.reduce((a,x)=>a+x.coins,0),
    minutes:done.map(x=>x.duration),swaps:replacements.filter(predicate).length};
 }
 const closed=x=>x.start+(x.week?7:1)<=today;
 const periods=[false,true].map(week=>[false,true].map(past=>group(x=>x.week===week&&closed(x)===past)));
 return {all:group(()=>true),periods,unknown:slots.size-known.length,
  categories:questCategories.map((_,i)=>group(x=>x.category===i))};
}
function sessionGrid(rows,stage=-1){
 const grid=Array.from({length:7},()=>Array(24).fill(0));
 for(const x of rows)if(stage<0||x.marks.some(m=>m[1]===stage))grid[(dayOf(x.hour)+3)%7][x.hour%24]++;
 return grid;
}
const statMean=values=>values.length?values.reduce((a,n)=>a+n,0)/values.length:null;
const pace=(n,ms)=>ms?decimal.format(n*60000/ms):'—';
const share=(n,d)=>d?percentText(n,d):'—';
function statTable(root,caption,cols,rows){
 const wrap=el(root,'div','cs-table');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',caption);
 const t=el(wrap,'table');el(t,'caption','',caption);
 const head=el(el(t,'thead'),'tr'),body=el(t,'tbody');
 for(const label of cols)el(head,'th','',label).scope='col';
 for(const cells of rows){
  const tr=el(body,'tr');el(tr,'th','',cells[0]).scope='row';
  for(const v of cells.slice(1))el(tr,'td','',v);
 }
}
function statBox(root,title,caption){
 const box=el(root,'section','cj-box cs-section');el(box,'h3','',title);
 if(caption)el(box,'p','cs-note',caption);
 return box;
}
function statBar(parent,name,n,max,value){
 const line=el(parent,'div','cs-row');el(line,'span','',name);
 const bar=el(line,'div','cs-track');bar.setAttribute('aria-hidden','true');
 el(bar,'i').style.width=(max?100*n/max:0)+'%';el(line,'strong','',value);
}
function statCards(root,rows){
 const cards=el(root,'div','cj-cards');
 for(const [label,value,unit] of rows){
  const c=el(cards,'div','cj-box');el(c,'small','',label);el(c,'strong','',value);el(c,'small','',unit);
 }
}
function productionSessions(root,rows,live){
 const L=local;
 const section=statBox(root,L('Producción por sesión','Production by session'),L('Por fecha y franja de inicio. Los totales por hora usan el momento de escritura, así que pueden diferir cuando una sesión cruza la medianoche.','By start date and hour. Hourly totals use the time of writing, so the figures can differ for sessions that cross midnight.'));
 if(!rows.length){el(section,'p','cs-note',L('Sin sesiones que empiecen en este período.','No sessions started in this period.'));return;}
 const list=rows.map((row,i)=>[fmt(i+1)+(row.partial?' *':'')+(live&&i===rows.length-1?L(' · En curso',' · In progress'):''),
  dateLabel(dayOf(row.hour),{day:'numeric',month:'short'})+' · '+hourLabel(row.hour%24)+'–'+hourLabel(row.hour%24+1),
  flowClock(row.elapsed),flowClock(row.active),row.stageWords?fmt(row.stageWords.reduce((n,x)=>n+x,0)):'—',
  row.stageWords?pace(row.stageWords.reduce((n,x)=>n+x,0),row.active):'—']).reverse();
 const display=el(section,'div'),nav=el(section,'div','cj-line');
 let page=0;
 const back=button(nav,L('Anterior','Previous'),null,()=>{page--;draw();});
 const label=el(nav,'small');label.setAttribute('aria-live','polite');
 const next=button(nav,L('Siguiente','Next'),null,()=>{page++;draw();});
 const draw=()=>{
  display.replaceChildren();const start=page*10;
  statTable(display,L('Sesiones recientes primero · h:min:s','Newest first · h:min:s'),
   [L('Sesión','Session'),L('Inicio','Start'),L('Duración','Duration'),L('Actividad','Active'),L('Palabras','Words'),L('Pal/min activo','Words/active min')],list.slice(start,start+10));
  label.textContent=fmt(start+1)+'–'+fmt(Math.min(start+10,list.length))+' / '+fmt(list.length);
  back.disabled=!page;next.disabled=start+10>=list.length;
 };
 draw();
 if(list.length<=10)nav.remove();
 el(section,'p','cs-note',L('El asterisco indica un registro parcial. Las sesiones anteriores a la v0.12.0 no tienen conteo propio de palabras.','An asterisk marks partial records. Sessions before v0.12.0 lack individual word totals.'));
}

function statHeat(root,rows){
 const L=local;
 const box=statBox(root,L('Frecuencia por día y hora','Frequency by weekday and hour'),L('Sesiones agrupadas por su hora local de inicio. Elegí un estado para ver cuántas lo alcanzaron.','Sessions by local start hour. Select a stage to count sessions that reached it.'));
 const nav=el(box,'div','cj-line cs-heat-nav');
 const select=el(nav,'select','dropdown');select.setAttribute('aria-label',L('Estado alcanzado','Stage reached'));
 [L('Todas las sesiones','All sessions'),...flowGoals.map((_,i)=>flowName(i))].forEach((s,k)=>el(select,'option','',s).value=k-1);
 const info=el(nav,'small');info.setAttribute('role','status');
 const host=el(box,'div','cs-matrix');
 const draw=()=>{
  host.replaceChildren();
  const grid=sessionGrid(rows,+select.value),max=Math.max(...grid.flat()),total=grid.flat().reduce((a,b)=>a+b,0);
  const msg=fmt(total)+L(' sesiones · Máximo por celda ',' sessions · Peak per cell ')+fmt(max);
  info.textContent=msg;
  const scroll=el(host,'div','cs-table');scroll.tabIndex=0;
  const t=el(scroll,'table','cs-heat');t.setAttribute('aria-label',L('Sesiones por día y hora','Sessions by weekday and hour'));
  const tr=el(el(t,'thead'),'tr');el(tr,'th','',L('Día','Day')).scope='col';
  for(let i=0;i<24;i++)el(tr,'th','',String(i).padStart(2,'0')).scope='col';
  const body=el(t,'tbody');
  grid.forEach((line,i)=>{
   const r=el(body,'tr');el(r,'th','',weekday(i)).scope='row';
   line.forEach((n,j)=>{
    const cell=el(r,'td','',n?fmt(n):'·');
    const label=weekday(i)+' · '+hourLabel(j)+' · '+fmt(n)+L(' sesiones',' sessions');
    cell.setAttribute('aria-label',label);cell.title=label;
    if(n){cell.style.setProperty('--weight',Math.round(16+42*n/max)+'%');cell.tabIndex=0;}
    cell.onmouseenter=cell.onfocus=()=>info.textContent=label;
    cell.onmouseleave=cell.onblur=()=>info.textContent=msg;
   });
  });
 };
 select.onchange=draw;draw();
}
function inspirationSummary(root,rows,a){
 const L=local;
 if(!rows.length){statBox(root,L('Sin sesiones en este período','No sessions in this period'),L('Solo se incluyen registros que empezaron dentro del período elegido.','Only records that started within the selected period are included.'));return;}
 statCards(root,[[L('Sesiones','Sessions'),fmt(a.count),fmt(a.partial)+L(' parciales',' partial')],
  [L('Actividad','Active time'),flowClock(a.active),share(a.active,a.elapsed)+L(' del tiempo',' of duration')],
  [L('Pausas','Pauses'),flowClock(a.elapsed-a.active),L('h:min:s','h:min:s')],
  [L('Velocidad','Speed'),pace(a.words,a.measured),L('palabras/min activo','words/active min')]]);
 const box=statBox(root,L('Distribución del tiempo','Time distribution'),L('Tiempo total por estado, incluidas las pausas. Cada barra se mide sobre la duración acumulada de las sesiones.','Time in each stage including pauses, as a share of total session duration.'));
 a.stages.forEach((v,i)=>statBar(box,flowName(i),v.elapsed,a.elapsed,flowClock(v.elapsed)+' · '+share(v.elapsed,a.elapsed)));
 statTable(root,L('Alcance y velocidad','Reach and speed'),[L('Estado','Stage'),L('Sesiones','Sessions'),L('Alcance','Reach'),L('Actividad','Active'),L('Palabras medidas','Measured words'),L('Pal/min activo','Words/active min')],
 a.stages.map((v,i)=>[flowName(i),v.count+' / '+a.count,share(v.count,a.count),flowClock(v.active),v.measured||v.words?fmt(v.words):'—',pace(v.words,v.measured)]));
 el(root,'p','cs-note',L('Velocidad = palabras registradas desde la v0.12.0 divididas por los minutos activos de esos registros. Los tiempos previos se conservan.','Speed = words tracked since v0.12.0 divided by the active minutes of those records. Earlier durations are retained.'));
 statTable(root,L('Transiciones y tiempos medios · h:min:s','Transitions and mean times · h:min:s'),[L('Estado','Stage'),L('Llegada','Arrival'),L('Permanencia','Stay'),L('Recuperación','Recovery'),L('Ascensos','Up'),L('Descensos','Down')],
 a.stages.map((v,i)=>[flowName(i),...[v.first,v.stay,v.back].map(xs=>flowClock(statMean(xs))),fmt(v.up),fmt(v.down)]));
 el(root,'p','cs-note',L('Llegada desde el inicio de sesiones no parciales. Permanencia hasta cambiar de estado. Recuperación desde una caída hasta volver al mismo estado. Se cuentan las salidas desde cada fila. — indica falta de observaciones.','Arrival from the start of non-partial sessions. Stay until the next transition. Recovery from a drop until returning to the same stage. Exits are counted from each row. — indicates no observations.'));
 statHeat(root,rows);
}
function challengeSummary(root,q){
 const L=local,x=q.all;
 const avg=v=>v.minutes.length?(statMean(v.minutes)<1?'<1 min':decimal.format(statMean(v.minutes))+' min'):'—';
 const foot=L('Se incluyen los días y semanas que empiezan en el período elegido. Las semanas se asignan al lunes. Cada posición cuenta una vez, incluso si reemplazaste el objetivo.','Includes days and weeks starting in the selected period. Weeks are assigned to Monday. Each slot counts once even after replacements.');
 if(!x.count&&!x.swaps){statBox(root,L('Sin desafíos medibles en este período','No measurable challenges this period'),foot);return;}
 statCards(root,[[L('Cumplimiento','Completion'),share(x.done,x.count),x.done+L(' de ',' of ')+x.count],
  [L('Reemplazos','Replacements'),fmt(x.swaps),L('cambios realizados','targets replaced')],
  [L('Tiempo medio','Mean time'),avg(x),L('hasta completar','until completion')],
  [L('Premios','Rewards'),fmt(x.coins),L('monedas ganadas','coins earned')]]);
 const periods=statBox(root,L('Cumplimiento por período','Completion by period'),foot);
 const lines=[];
 q.periods.forEach((pair,i)=>pair.forEach((v,j)=>{
  const name=(i?L('Semanales','Weekly'):L('Diarios','Daily'))+' · '+(j?L('cerrados','closed'):L('en curso','open'));
  statBar(periods,name,v.done,v.count,v.count?v.done+' / '+v.count+' · '+share(v.done,v.count):'—');
  lines.push([name,v]);
 }));
 const cols=[L('Grupo','Group'),L('Completados','Completed'),L('Cumplimiento','Completion'),L('Cambios','Swaps'),L('Tiempo medio','Mean time'),L('Monedas','Coins')];
 const values=([name,v])=>[name,v.count?v.done+' / '+v.count:'—',share(v.done,v.count),v.count||v.swaps?fmt(v.swaps):'—',avg(v),v.count?fmt(v.coins):'—'];
 statTable(root,L('Totales diarios y semanales','Daily and weekly totals'),cols,lines.map(values));
 statTable(root,L('Por categoría','By category'),cols,q.categories.map((v,k)=>values([L(...questCategories[k]),v])));
 el(root,'p','cs-note',L('El objetivo final determina la categoría. Los cambios se atribuyen al objetivo descartado. El tiempo se mide desde la asignación registrada hasta completar la meta. Incluye premios pendientes de cobro. Posiciones sin resultado observable excluidas: ','The final goal sets the category. Swaps count against the discarded goal. Time runs from tracked assignment to completion. Includes earned rewards awaiting collection. Excluded slots without an observable result: ')+q.unknown);
}

// Prespecified comparisons. No scanning for the largest difference or storing results.
function findingSpecs(){
 const L=local;
 return [
  {id:'words',title:L('Palabras por sesión','Words per session'),unit:L('palabras','words'),
   labels:['20:00–23:00',L('Otras horas','Other hours')],match:h=>h%24>=20&&h%24<23,
   value:r=>r.stageWords?.reduce((s,n)=>s+n,0),
   source:L('Suma de palabras acreditadas en los seis estados.','Sum of credited words across all six stages.'),
   limit:L('Las sesiones pueden durar distinto. Esta medida no indica velocidad.','Sessions may differ in length. This does not measure speed.')},
  {id:'pace',title:L('Velocidad de escritura','Writing speed'),unit:L('pal/min activo','words/active min'),
   labels:['06:00–12:00',L('Otras horas','Other hours')],match:h=>h%24>=6&&h%24<12,
   value:r=>r.active>=60000&&r.stageWords?Math.round(r.stageWords.reduce((s,n)=>s+n,0)*600000/r.active)/10:null,
   source:L('Palabras acreditadas divididas por los minutos activos de cada sesión. Se requiere un minuto activo.','Credited words divided by active minutes per session. At least one active minute required.'),
   limit:L('El tiempo activo excluye pausas. La comparación no mide la calidad del texto.','Active time excludes pauses. This comparison does not measure writing quality.')},
  {id:'time',title:L('Tiempo activo por sesión','Active time per session'),unit:L('min activos','active min'),
   labels:[L('Sáb y dom','Sat & Sun'),L('Lun a vie','Mon to Fri')],match:h=>(dayOf(h)+3)%7>=5,
   value:r=>Math.round(r.active/6000)/10,
   source:L('Tiempo activo en milisegundos dividido por 60.000. Incluye sesiones antiguas con duración registrada.','Active milliseconds divided by 60,000. Includes older sessions with recorded durations.'),
   limit:L('Solo se incluyen días con sesiones. No se compara la producción semanal.','Only days with sessions are included. This does not compare weekly output.')}
 ];
}
function compareSessions(spec,sessions,start,end,open){
 const groups=[[],[]],excluded=[0,0,0];
 for(const row of sessions){
  const day=dayOf(row.hour);
  if(day<start||day>=end)continue;
  if(row===open){excluded[0]++;continue;}
  if(row.partial){excluded[1]++;continue;}
  const value=spec.value(row);
  if(!Number.isFinite(value)||value<0){excluded[2]++;continue;}
  groups[spec.match(row.hour)?0:1].push({hour:row.hour,value});
 }
 const stats=groups.map(group=>{
  const sorted=group.map(x=>x.value).sort((a,b)=>a-b),n=sorted.length;
  const days=Array.from(new Set(group.map(x=>dayOf(x.hour)))).sort((a,b)=>a-b);
  const span=n?days.at(-1)-days[0]+1:0;
  const median=n?Math.round((sorted[(n-1)>>1]+sorted[n>>1])*50)/100:null;
  return {n,days:days.length,span,median,ready:n>=6&&days.length>=4&&span>=7};
 });
 const [a,b]=stats.map(s=>s.median);
 const delta=stats.every(s=>s.ready)&&b>0?Math.round((a-b)*1000/b)/10:null;
 return {spec,groups,stats,excluded,delta};
}
function findingNum(n){
 return n.toLocaleString(local('es-AR','en-US'),{maximumFractionDigits:2});
}
function findingRange(start,end){
 const label=d=>dateLabel(d,{day:'numeric',month:'short',year:'numeric'});
 return label(start)+(end>start+1?' – '+label(end-1):'');
}
function findingBars(box,result){
 const {stats,spec}=result,max=Math.max(...stats.map(s=>s.median));
 stats.forEach((s,i)=>statBar(box,spec.labels[i],s.median,max,findingNum(s.median)+' '+spec.unit));
}
function findingData(root,result,range,back){
 const L=local,{spec,groups,stats}=result;
 const box=statBox(root,spec.title+' · '+L('Medianas','Medians'),range+' · '+L('Hora local de inicio','Local start time'));
 findingBars(box,result);
 const nav=el(box,'div','cf-nav');
 button(nav,L('Volver al hallazgo','Back to finding'),null,back).dataset.cj='backFinding';
 el(box,'p','cs-note',spec.source);
 const tabs=el(box,'div','cf-nav'),out=el(box,'div');
 const buttons=groups.map((g,i)=>button(tabs,spec.labels[i]+' · '+fmt(g.length),null,()=>draw(i)));
 function draw(i){
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  out.replaceChildren();
  const sorted=groups[i].slice().sort((a,b)=>a.value-b.value);
  const mid=(sorted.length-1)/2;
  const list=sorted.map((x,j)=>[fmt(j+1),dateLabel(dayOf(x.hour),{day:'numeric',month:'short',year:'numeric'})+' · '+hourLabel(x.hour%24),findingNum(x.value),Math.abs(j-mid)<=.5?L('Centro','Middle'):'']);
  statTable(out,L('Valores ordenados · mediana de ','Sorted values · median of ')+findingNum(stats[i].median)+' '+spec.unit,['#',L('Inicio · franja','Start hour'),spec.unit,L('Posición','Position')],list);
 }
 draw(0);
}
function showFindings(root,results,range,view,show,short=false){
 const L=local,valid=results.filter(x=>x.delta!==null);
 const rules=L('Por grupo se requieren 6 sesiones completas en 4 días distintos como mínimo, con al menos 7 días entre la primera y la última fecha, ambas incluidas. La mediana de referencia debe ser positiva.','Each group requires 6 complete sessions on at least 4 distinct days spanning at least 7 calendar days inclusive. The reference median must be positive.');
 if(short){
  const box=statBox(root,L('Hallazgos','Findings'),range);
  el(box,'p','cf-line',valid.length?valid.map(x=>x.spec.title+' ('+x.spec.labels[0]+') '+(x.delta>0?'+':'')+findingNum(x.delta)+' %').join(' · '):L('Todavía no hay comparaciones con suficiente cobertura.','No comparisons have sufficient coverage yet.'));
  button(box,L('Ver hallazgos y metodología','View findings and methods'),null,show);
  return;
 }
 el(root,'p','cs-note',range+' · '+L('Comparaciones descriptivas por inicio local de sesión. El límite horario final queda excluido.','Descriptive comparisons by local session start. End hours are exclusive.'));
 const missing=[];
 for(const result of results){
  const {spec,stats,delta,excluded}=result,[a,b]=stats.map(x=>x.median);
  if(delta===null){missing.push(result);continue;}
  const box=statBox(root,spec.title),top=el(box,'div','cf-head');
  const signed=(delta>0?'+':'')+findingNum(delta)+' %';
  el(top,'strong','',signed);
  const text=el(top,'span');
  const key=button(text,L('Mediana','Median'),null,()=>expand(detail.hidden));
  key.classList.add('cf-key');key.removeAttribute('title');key.dataset.cj='method-'+spec.id;
  key.setAttribute('aria-label',L('Mediana · metodología de ','Median · method for ')+spec.title);
  const contrast=spec.id==='time'?L('en fin de semana que de lunes a viernes','on weekends than on weekdays'):L('de ','from ')+spec.labels[0]+L(' que a otras horas',' than at other hours');
  text.append(delta===0?L(' · sin diferencia a la precisión mostrada',' · no difference at displayed precision'):L(delta>0?' mayor ':' menor ',delta>0?' higher ':' lower ')+contrast);
  const tip=el(box,'div','cf-tip',L('Valor central de la serie ordenada. Si hay dos valores centrales, se promedian. Pulsá para ver el cálculo.','Middle of the sorted series. Two central values are averaged. Press to see the calculation.'));
  tip.id='cf-tip-'+spec.id;tip.setAttribute('role','tooltip');key.setAttribute('aria-describedby',tip.id);
  findingBars(box,result);
  const foot=el(box,'div','cf-nav');
  el(foot,'small','',stats.map(s=>fmt(s.n)+L(' sesiones',' sessions')).join(' / '));
  button(foot,L('Ver datos en Producción','View data in Production'),null,()=>view(result));
  const detail=el(box,'div','cf-detail');detail.hidden=true;detail.id='cf-method-'+spec.id;
  key.setAttribute('aria-controls',detail.id);key.setAttribute('aria-expanded','false');
  const toggle=button(foot,L('Metodología','Method'),null,()=>key.click());
  toggle.setAttribute('aria-controls',detail.id);
  const expand=open=>{detail.hidden=!open;for(const b of [key,toggle])b.setAttribute('aria-expanded',String(open));};
  expand(false);
  const dl=el(detail,'dl'),item=(k,v)=>{el(dl,'dt','',k);el(dl,'dd','',v);};
  item(L('Serie','Series'),range+' · '+spec.source);
  stats.forEach((s,i)=>item(spec.labels[i],fmt(s.n)+L(' sesiones en ',' sessions on ')+fmt(s.days)+L(' días · intervalo de ',' days · span of ')+fmt(s.span)+L(' días',' days')));
  item(L('Mediana','Median'),L('Ordenar los valores y tomar el central o la media de los dos centrales.','Sort the values and take the middle one or the mean of the two middle ones.'));
  item(L('Diferencia','Difference'),'('+findingNum(a)+' − '+findingNum(b)+') / '+findingNum(b)+' × 100 ≈ '+signed);
  item(L('Precisión','Precision'),(spec.id==='words'?L('Palabras enteras. ','Whole words. '):L('Cada sesión se redondea a un decimal antes de ordenar. ','Each session is rounded to one decimal before sorting. '))+L('Porcentaje redondeado a un decimal.','Percentage rounded to one decimal.'));
  item(L('Exclusiones','Exclusions'),L('En curso, parciales y sin medida válida','Open, partial and without valid measure')+' · '+excluded.join(' / '));
  item(L('Cobertura','Coverage'),rules);
  item(L('Límites','Limits'),spec.limit+' '+L('La diferencia observada no demuestra causalidad.','The observed difference does not establish causation.'));
  button(detail,L('Abrir gráfico y muestras','Open chart and samples'),null,()=>view(result));
 }
 if(missing.length){
  const box=statBox(root,L('Cobertura insuficiente','Insufficient coverage'),rules);
  for(const {spec,stats} of missing){
   el(box,'h4','',spec.title);
   stats.forEach((s,i)=>el(box,'p','cs-note',spec.labels[i]+' · '+s.n+L(' sesiones · ',' sessions · ')+s.days+L(' días distintos · intervalo de ',' distinct days · span of ')+s.span+L(' días',' days')));
   if(stats[1].median===0)el(box,'p','cs-note',L('Mediana de referencia igual a cero.','Reference median is zero.'));
  }
 }
}

class Statistics extends CamenaModal{
 constructor(plugin){super(plugin.app);this.plugin=plugin;this.mode=1;this.section=0;this.day=dayOf(civil(new Date()));}
 onOpen(){
  this.modalEl.classList.add('cmn-stats-modal');
  this.contentEl.classList.add('cmn-journal');
  this.build();
 }
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
 build(focus){
  const root=this.contentEl,p=this.plugin,L=local;
  p.syncFlow(p.now());
  const h=p.state.history,section=this.section;
  root.scrollTop=0;
  const now=civil(new Date()),today=dayOf(now),mode=this.mode;
  const r=report(h,now,this.day,mode),prev=report(h,now,periodStart(this.day,mode,-1),mode);
  root.replaceChildren();
  const line=(parent,cls='')=>el(parent,'div','cj-line '+cls);
  const btn=(parent,label,fn,id)=>{const b=button(parent,label,null,fn);if(id)b.dataset.cj=id;return b;};
  const title=line(root,'cj-heading');
  el(title,'h2','',L('Estadísticas','Statistics'));
  const actions=line(title);
  const refresh=button(actions,L('Actualizar datos','Refresh data'),'refresh-cw',()=>this.build('refresh'));
  refresh.dataset.cj='refresh';
  const toggle=btn(actions,h.enabled?L('Pausar historial','Pause history'):L('Activar historial','Enable history'),()=>{
   p.flushWords();p.settle();p.closeLog();
   if(h.enabled&&h.challenges){
    const nowMinute=Math.floor(Date.now()/60000);
    h.challenges=h.challenges.map(x=>x.status==='open'?{...x,status:'paused',duration:Math.max(0,nowMinute-x.minute)}:x);
   }
   p.state.history=toggleHistory(h,civil(new Date()));
   if(p.state.history.enabled&&p.state.quests&&questDay()>=p.state.quests.day){
    renewQuests(p.state);
    for(const key of questKinds)initQuestLog(p.state.history,p.state.quests[key],Math.floor(Date.now()/60000));
   }
   p.persist();this.build('toggle');
  },'toggle');
  if(!h.enabled)toggle.classList.add('mod-cta');
  const explanation=L('Se guardan totales por hora local, períodos de registro, sesiones con recuentos por estado de inspiración y datos de desafíos (categoría, resultado, reemplazos, tiempos y monedas). No se guardan textos ni pulsaciones. Los horarios revelan rutinas y pueden quedar en Git o en copias sincronizadas.','Local hourly totals, tracking periods, sessions with word counts by inspiration stage and challenge data (category, result, replacements, times and coins) are saved. No text or keystrokes are stored. Your schedule can reveal routines and remain in Git or synced copies.');
  if(!h.spans.length){
   const empty=el(root,'div','cj-box cj-empty');
   el(empty,'h3','',L('Descubrí tu ritmo de escritura','Discover your writing rhythm'));
   el(empty,'p','',L('Activá el historial para ver palabras por día, mes y año, tus mejores horarios y tus rachas. Empieza desde cero. Tus logros siguen funcionando aunque esté apagado.','Enable history to see daily, monthly and yearly words, peak times and streaks. It starts from zero. Achievements still work when history is off.'));
   el(empty,'p','',explanation);
  }else{
   if(!h.enabled)el(root,'p','cj-paused',L('Historial en pausa. Solo se muestran datos anteriores.','History paused. Only previously tracked data is shown.'));
   const pages=el(root,'div','cs-tabs');pages.setAttribute('role','group');pages.setAttribute('aria-label',L('Secciones','Sections'));
   [L('Resumen','Overview'),L('Producción','Production'),L('Hábitos','Habits'),L('Inspiración','Inspiration'),L('Desafíos','Challenges'),L('Hallazgos','Findings')].forEach((name,i)=>{
    btn(pages,name,()=>{this.filter=null;this.rolling=false;this.section=i;this.build('section'+i);},'section'+i).setAttribute('aria-pressed',String(i===section));
   });
   const nav=line(root,'cj-nav'),tabs=line(nav);
   const go=(day,m,id)=>{this.filter=null;this.rolling=false;this.day=Math.min(day,today);this.mode=m;this.build(id);};
   [L('Día','Day'),L('Mes','Month'),L('Año','Year')].forEach((label,i)=>{
    btn(tabs,label,()=>go(this.day,i,'mode'+i),'mode'+i).setAttribute('aria-pressed',String(i===mode));
   });
   const move=line(nav);
   const arrow=step=>{
    const id=step<0?'prev':'next';
    const b=button(move,step<0?L('Anterior','Previous'):L('Siguiente','Next'),step<0?'chevron-left':'chevron-right',()=>go(periodStart(this.day,mode,step),mode,id));
    b.dataset.cj=id;b.disabled=step>0?r.end>today:r.start<=0;
   };
   arrow(-1);
   const period=el(move,'strong','cj-period',dateLabel(r.start,[{day:'numeric',month:'short',year:'numeric'},{month:'long',year:'numeric'},{year:'numeric'}][mode]));
   period.setAttribute('aria-live','polite');arrow(1);
   btn(move,L('Hoy','Today'),()=>go(today,mode,'today'),'today');
   const inPeriod=x=>dayOf(x.hour)>=r.start&&dayOf(x.hour)<r.end;
   const rows=(h.sessions||[]).filter(inPeriod);
   const current=p.flow?.log&&h.enabled?flowRow(p.flow):null,live=!!current&&inPeriod(current);
   if(live)rows.push(current);
   const a=section===0||section===3?sessionMetrics(rows):null;
   const q=section===0||section===4?questMetrics(h.challenges||[],r.start,r.end,today):null;
   const shortDate=d=>dateLabel(d,{day:'numeric',month:'short'});
   const periods=[L('Madrugada','Early hours'),L('Mañana','Morning'),L('Tarde','Afternoon'),L('Noche','Evening')];
   const peak=(arr,format)=>r.total?format(arr.indexOf(Math.max(...arr))):'—';
   const end=Math.min(today+1,r.end),start=this.rolling?Math.max(0,end-28):r.start;
   const find=section===0||section===5||this.filter;
   const range=find?findingRange(start,end):'';
   const results=find?findingSpecs().map(spec=>compareSessions(spec,live?[...(h.sessions||[]),current]:h.sessions||[],start,end,current)):[];
   const chosen=results.find(x=>x.spec.id===this.filter&&x.delta!==null);
   if(section===5){
    const options=el(root,'div','cf-nav');
    [L('Período seleccionado','Selected period'),L('28 días hasta la fecha final','28 days ending on last date')].forEach((label,i)=>{
     btn(options,label,()=>{this.rolling=!!i;this.build('span'+i);},'span'+i).setAttribute('aria-pressed',String(!!this.rolling===!!i));
    });
    showFindings(root,results,range,x=>{this.filter=x.spec.id;this.section=1;this.build('backFinding');});
   }
   if(chosen){
    findingData(root,chosen,range,()=>{
     this.filter=null;this.section=5;this.build('method-'+chosen.spec.id);
     const k=root.querySelector('[data-cj="method-'+chosen.spec.id+'"]');if(k)k.click();
    });
   }
   if(section===0){
   const cards=el(root,'div','cj-cards');
   const card=(label,value,caption)=>{
    const c=el(cards,'div','cj-box');el(c,'small','',label);el(c,'strong','',value);el(c,'small','',caption);
   };
   const diff=r.total-prev.total;
   card(L('Palabras','Words'),r.known?fmt(r.total):'—',r.known&&prev.known?(diff>0?'+':'')+fmt(diff)+L(' vs. anterior',' vs. previous'):L('Sin comparación','No comparison'));
   card(L('Por día activo','Per active day'),r.active?fmt(Math.round(r.total/r.active)):'—',L('palabras de media','mean words'));
   card(L('Mejor día','Best day'),r.best?shortDate(r.best.d):'—',r.best?fmt(r.best.value)+(r.best.value===1?L(' palabra',' word'):L(' palabras',' words')):'—');
   card(L('Días con escritura','Writing days'),r.known?fmt(r.active):'—',L('en el período','in period'));
   }
   if(section===1&&!chosen){
   const graph=el(root,'div','cj-box cj-graph');
   const top=line(graph);
   el(top,'h3','',[L('Palabras por hora','Words by hour'),L('Palabras por día','Words by day'),L('Palabras por mes','Words by month')][mode]);
   el(top,'small','',L('Anterior · ','Previous · ')+(prev.known?fmt(prev.total):'—'));
   if(!r.known)el(graph,'p','',L('Sin datos para este período.','No data for this period.'));
   else{
    const max=Math.max(1,...r.rows.map(x=>x.value||0)),unit=10**Math.floor(Math.log10(max));
    const scale=Math.ceil(max/Math.max(2,unit))*Math.max(2,unit);
    const plot=el(graph,'div','cj-plot');
    const y=el(plot,'div','cj-axis');
    for(const v of [scale,scale>1?Math.floor(scale/2):null,0])el(y,'span','',v===null?'':fmt(v));
    const bars=el(plot,'div','cj-bars');
    const readout=el(graph,'small','cj-readout');
    const hint=L('— Sin datos · 0 Sin palabras · Comparación con lo registrado en el período anterior','— No data · 0 No words · Compared with tracked data in the previous period');
    readout.textContent=hint;
    r.rows.forEach(({label,value},i)=>{
     const col=el(bars,'div','cj-col');col.tabIndex=0;
     col.setAttribute('role','img');col.setAttribute('aria-label',label+' · '+(value===null?L('Sin datos','No data'):fmt(value)+L(' palabras',' words')));
     const bar=el(col,'div','cj-bar');bar.style.height=(100*value/scale)+'%';
     if(value)bar.classList.add('positive');else el(col,'span','cj-zero',value===null?'–':'0');
     el(col,'span','cj-tick',mode===0?(i%2?'':label.slice(0,2)):mode===1&&i%2?'':label);
     col.onfocus=col.onmouseenter=col.onclick=()=>readout.textContent=label+' · '+(value===null?L('Sin datos','No data'):fmt(value)+L(' palabras',' words'));
     col.onblur=col.onmouseleave=()=>readout.textContent=hint;
    });
   }
   }
   if(section===0){
    const lower=el(root,'div','cj-lower');
    const f=statBox(lower,L('Actividad de escritura','Writing activity'),L('Sesiones iniciadas en el período · h:min:s','Sessions started in period · h:min:s'));
    const elapsed=a.elapsed;
    statBar(f,L('Actividad','Active'),a.active,elapsed,rows.length?flowClock(a.active):'—');
    statBar(f,L('Pausas','Paused'),elapsed-a.active,elapsed,rows.length?flowClock(elapsed-a.active):'—');
    btn(f,fmt(rows.length)+L(' sesiones · Ver inspiración',' sessions · View inspiration'),()=>{this.section=3;this.build('section3');});
    const c=statBox(lower,L('Desafíos','Challenges'),L('Objetivos por fecha de inicio','Goals by start date'));
    q.periods.forEach((pair,i)=>{
     const n=pair[0].count+pair[1].count,d=pair[0].done+pair[1].done;
     statBar(c,i?L('Semanales','Weekly'):L('Diarios','Daily'),d,n,n?d+' / '+n:'—');
    });
    btn(c,L('Ver desafíos','View challenges'),()=>{this.section=4;this.build('section4');});
   }
   if(section===0)showFindings(root,results,range,null,()=>{this.section=5;this.build('section5');},true);
   if(section===2){
    if(!r.known)el(root,'p','cs-note',L('Sin registros para este período. Las rachas abarcan todo el historial.','No records for this period. Streaks use all recorded dates.'));
    const countDays=n=>fmt(n)+L(n===1?' día':' días',n===1?' day':' days');
    statCards(root,[[L('Hora pico','Peak hour'),peak(r.hours,hourLabel),L('hora local','local time')],
     [L('Día más productivo','Top weekday'),peak(r.week,weekday),L('por palabras','by words')],
     [L('Racha actual','Current streak'),countDays(r.streak),L('historial completo','all time')],
     [L('Récord de racha','Longest streak'),countDays(r.record),L('historial completo','all time')]]);
   const lower=el(root,'div','cj-lower');
   const habits=el(lower,'div','cj-box');
   el(habits,'h3','',L('Palabras por franja horaria','Words by time of day'));

   const split=line(habits,'cj-split'),ring=el(split,'div','cj-ring'),legend=el(split,'div','cj-legend');
   ring.setAttribute('aria-hidden','true');
   const segments=[];let at=0;
   periods.forEach((name,i)=>{
    const pct=r.total?r.parts[i]*100/r.total:0,color='var(--cj'+i+')';
    segments.push(color+' '+at+'% '+(at+pct)+'%');at+=pct;
    const row=line(legend);el(row,'i','').style.background=color;
    el(row,'span','',name+' · '+(i*6)+'–'+(i*6+5));
    el(row,'b','',share(r.parts[i],r.total));
   });
   if(r.total)ring.style.background='conic-gradient('+segments.join(',')+')';
   const weekdayBox=statBox(lower,L('Palabras por día de la semana','Words by weekday'));
   r.week.forEach((n,i)=>statBar(weekdayBox,weekday(i),n,Math.max(...r.week),r.known?fmt(n):'—'));
   if(rows.length)statHeat(root,rows);
   }
   if(section===1&&!chosen){
   productionSessions(root,rows,live);
   const cal=el(root,'div','cj-box cs-section');
   el(cal,'h3','',mode===2?L('Explorá un mes','Explore a month'):dateLabel(this.day,{month:'long',year:'numeric'}));
   const grid=el(cal,'div','cj-calendar'+(mode===2?' cj-months':''));
   if(mode!==2)for(let i=0;i<7;i++)el(grid,'small','',weekday(i).slice(0,2));
   const cells=mode===2?r.rows:mode===1?r.calendar:report(h,now,this.day,1).calendar;
   const high=Math.max(1,...cells.map(c=>c.value||0));
   cells.forEach(({d,value,label},i)=>{
    const b=btn(grid,label||String(i+1),()=>go(d,mode===2?1:0,'mode'+(mode===2?1:0)));
    if(!i&&mode!==2)b.style.gridColumnStart=(d+3)%7+1;
    b.disabled=d>today;
    b.title=(label||shortDate(d))+' · '+(value===null?L('Sin datos','No data'):fmt(value)+L(' palabras',' words'));
    b.setAttribute('aria-label',b.title);
    if(value){b.classList.add('cj-active');b.style.setProperty('--cj-weight',Math.round(14+value/high*32)+'%');}
    else if(value===null)b.classList.add('cj-unknown');
    if(d===today&&mode!==2)b.setAttribute('aria-current','date');
   });
   }
   if(section<=2&&!chosen){
   const data=el(root,'details','cj-data');el(data,'summary','',L('Ver tabla de datos','View data table'));
   const table=(title,rows)=>{
    const t=el(data,'table','');el(t,'caption','',title);
    for(const [name,n] of rows){const tr=el(t,'tr','');el(tr,'th','',name).scope='row';el(tr,'td','',n===null?L('Sin datos','No data'):fmt(n));}
   };
   table(period.textContent+L(' · Palabras',' · Words'),r.rows.map(x=>[x.label,x.value]));
   if(r.known){
    table(L('Palabras por franja','Words by time of day'),r.parts.map((n,i)=>[periods[i],n]));
    if(mode!==0)table(L('Palabras por hora','Words by hour'),r.hours.map((n,i)=>[hourLabel(i),n]).filter(x=>x[1]));
    table(L('Palabras por día de la semana','Words by weekday'),r.week.map((n,i)=>[weekday(i),n]).filter(x=>x[1]));
   }
   }
   if(section===3)inspirationSummary(root,rows,a);
   if(section===4)challengeSummary(root,q);
   const privacy=el(root,'details','cj-data');el(privacy,'summary','',L('Historial y privacidad','History and privacy'));
   el(privacy,'p','',explanation);
   el(privacy,'p','',L('Borrar también desactiva el registro. No afecta tus libros, logros, monedas ni copias externas.','Clearing also stops tracking. Your books, achievements, coins and external copies are unaffected.'));
   const clear=btn(privacy,L('Borrar historial','Clear history'),()=>{
    clear.hidden=true;
    const box=line(privacy);el(box,'span','',L('¿Borrar todas las estadísticas?','Delete all statistics?'));
    const cancel=btn(box,L('Cancelar','Cancel'),()=>{box.remove();clear.hidden=false;clear.focus();});
    btn(box,L('Sí, borrar','Yes, delete'),async()=>{
     if(p.closed)return;
     p.flushWords();p.settle();p.closeLog();p.state.history=emptyHistory();this.day=dayOf(civil(new Date()));this.build('toggle');
     await p.persist(true);
     if(p.failed||p.blocked)new Notice(L('No se pudo verificar el borrado. Revisá el guardado.','Could not verify deletion. Check your save.'),0);
    }).classList.add('mod-warning');cancel.focus();
   });
   if(section===0||section===3)flowStats(root,p,rows,live,section===3&&rows.length>0);
  }
  if(focus)(root.querySelector('[data-cj="'+focus+'"]:not(:disabled)')||toggle).focus();
 }
}

const rankMarks=[
 'M12 37L16 26 33 9 40 16 23 33Z M16 26L23 33M29 13L36 20M12 37L17 35L14 32Z',
 'M24 15Q16 10 6 12V35Q17 33 24 38Q31 33 42 35V12Q32 10 24 15V38M11 19L19 20M11 24L19 25M29 20L37 19',
 'M10 39L31 18M15 32Q11 15 39 8Q38 28 25 27L21 32Z M16 24L20 25M29 15V19',
 'M9 39L33 15M14 33Q11 13 39 8L35 19 27 23H33Q29 32 14 33M13 8V16M9 12H17M34 31V39M30 35H38',
 'M12 9L38 6V35L12 40Q6 39 9 33V13Q9 10 12 9ZM9 34L38 29M16 9V32M24 14L32 13M24 20L29 19',
 'M24 5L29 18 43 19 32 28 35 42 24 34 12 42 16 28 5 19 19 18ZM12 9L15 12M36 9L33 12',
 'M24 40Q8 34 12 12M24 40Q40 34 36 12M10 19L5 13Q4 23 12 24L18 16ZM37 19L43 13Q44 23 36 24L30 16ZM14 31L6 27Q9 36 19 37L20 28ZM34 31L42 27Q39 36 29 37L28 28Z',
 'M24 6L27 15 36 16 29 22 31 30 24 25 17 30 19 22 12 16 21 15ZM21 40Q6 37 6 17M27 40Q42 37 42 17M10 31L5 29M38 31L43 29M14 36V31M34 36V31',
 'M11 30H40V38H11Q5 34 11 30ZM36 30H7V21H36Q43 26 36 30ZM14 21H38V13H14Q7 17 14 21ZM16 34H39M8 26H31M24 6V9M17 7L19 10M31 7L29 10',
 'M24 6L38 19 24 42 10 19ZM10 19H38M24 6L18 19 24 42 30 19ZM7 8V14M4 11H10M40 29V37M36 33H44',
 'M9 17L17 24 24 11 31 24 39 17 35 32H13ZM14 37H34M24 23V27M5 12Q1 32 10 35M43 12Q47 32 38 35M21 6H27M24 3V9',
 'M24 29Q13 22 5 24V37Q14 35 24 41Q34 35 43 37V24Q35 22 24 29V41M24 4L27 12 35 15 27 18 24 25 21 18 13 15 21 12ZM8 9V15M5 12H11M39 5V11M36 8H42'
];
function rankSeal(parent,index){
 const wrap=el(parent,'span','cmn-insignia'),ns='http://www.w3.org/2000/svg';
 wrap.dataset.metal=['ink','ink','bronze','silver','bronze','gold','silver','gold','gold','crystal','gold','celestial'][index];
 const svg=wrap.ownerDocument.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 48 48');svg.setAttribute('aria-hidden','true');
 const path=wrap.ownerDocument.createElementNS(ns,'path');path.setAttribute('d',rankMarks[index]);
 svg.appendChild(path);wrap.appendChild(svg);return wrap;
}
function promotionText(s,r){
 const next=ranks[r.index+1];
 if(!next)return local('Título máximo alcanzado','Highest title earned');
 const required=[];
 for(const [value,goal,es,en] of [[r.count,next[0],'logros','achievements'],[r.words,next[4],'palabras publicadas','published words']]){
   const n=goal-value;if(n>0)required.push(fmt(n)+' '+(n===1?local(es==='logros'?'logro':'palabra publicada',es==='logros'?'achievement':'published word'):local(es,en)));
 }
 return rankName(r.index+1,s.gear.gender)+' · '+required.join(local(' y ',' and '))+local(' para ascender',' to go');
}
function progressPair(parent,r,index){
 const [goal,,,,words]=ranks[index];
 const bars=el(parent,'div','cmn-pair');
 for(const [label,n,target] of [[local('Logros únicos','Unique achievements'),r.count,goal],[local('Palabras publicadas','Published words'),r.words,words]]){
   const cell=el(bars,'div'),line=el(cell,'div','cmn-ach-row');
   el(line,'span','',label);
   el(line,'b','',(n>=target?'✓ ':'')+fmt(Math.min(n,target))+' / '+fmt(target));
   meter(cell,label,Math.min(n,target),target);
 }
}
// Fit just the career medallion. Store tiles and the desk keep their own framing.
function frameCareerPortrait(target){
 const svg=target.querySelector('svg'),art=svg.querySelector('g');
 const frame=()=>{
   if(!svg.isConnected)return;
   const box=art.getBBox(),matrix=art.getCTM();
   if(!box.width||!box.height||!matrix)return;
   const x=box.x+box.width/2,y=box.y+box.height/2;
   // The circular mask can clip a bun or a diagonal braid even when its
   // bounding rectangle fits. Measure the outer contour in drawing units.
   let radius=Math.max(box.width,box.height)/2;
   const inverse=matrix.inverse();
   for(const shape of art.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')){
     const transform=inverse.multiply(shape.getCTM()),length=shape.getTotalLength();
     const steps=Math.max(4,Math.min(80,Math.ceil(length/4)));
     for(let i=0;i<=steps;i++){
       const point=shape.getPointAtLength(length*i/steps).matrixTransform(transform);
       radius=Math.max(radius,Math.hypot(point.x-x,point.y-y));
     }
   }
   radius=Math.ceil((radius+2)*1.09);
   svg.setAttribute('viewBox',[x-radius,y-radius,radius*2,radius*2].join(' '));
 };
 const paper=svg.querySelector('rect');
 target.style.backgroundColor=paper.getAttribute('fill');
 paper.remove();
 if(svg.isConnected)frame();
 else target.ownerDocument.defaultView.requestAnimationFrame(frame);
}
function careerSummary(root,p,visit){
 const s=p.state,a=s.achievements,r=standing(s),next=r.index+1;
 const hero=el(root,'div','cmn-ach-hero cmn-profile');
 const head=el(hero,'div','cmn-bio');
 const face=el(head,'div','cmn-head-thumb cmn-career-face');paint(face,s.gear,[],'portrait');frameCareerPortrait(face);
 const title=el(head,'div','cmn-bio-name');
 el(title,'div','cmn-kicker',local('NIVEL ','LEVEL ')+(r.index+1)+' / '+ranks.length);
 el(title,'h2','',s.name);
 el(title,'strong','',r.title);
 rankSeal(head,r.index);
 const stats=el(hero,'div','cmn-biostats');
 for(const [label,value] of [[local('Obras publicadas','Works published'),fmt(s.books.length+s.removed)],[local('Palabras publicadas','Published words'),fmt(r.words)],[local('Logros únicos','Unique achievements'),r.count+' / '+awards.length],[local('Monedas en premios','Reward coins'),fmt(r.paid)]]){
   const box=el(stats,'div');el(box,'strong','',value);el(box,'span','',label);
 }
 if(r.protected)el(hero,'p','cmn-caption',local('Conservás el título que ganaste antes de actualizar.','You keep the title earned before this update.'));
 if(s.record.partial)el(hero,'p','cmn-caption',local('Historial parcial. Faltan datos de algunas obras eliminadas.','Partial history. Some removed works lack records.'));
 const progress=el(root,'div','cmn-advance');
 if(next<ranks.length){
   el(progress,'div','cmn-kicker',local('PRÓXIMO TÍTULO','NEXT TITLE'));
   el(progress,'h3','',rankName(next,s.gear.gender));progressPair(progress,r,next);
 }else el(progress,'h3','',promotionText(s,r));
 const rows=awardRows(a),pins=s.record.pins.map(id=>rows.find(x=>x.id===id));
 const picked=pins.length?pins:rows.filter(x=>!a.ever.includes(x.id)).sort((x,y)=>y.ratio-x.ratio||x.target-y.target).slice(0,3);
 function highlights(label,entries){
   if(!entries.length)return;
   const section=el(root,'div','cmn-highlights');el(section,'h3','',label);
   const list=el(section,'div','cmn-highlist');
   for(const x of entries){
     const b=button(list,awardName(x),null,()=>visit(x));b.replaceChildren();
     b.classList.toggle('is-done',x.done);emblem(el(b,'span','cmn-seal'),x);
     const copy=el(b,'span');el(copy,'strong','',awardName(x));
     el(copy,'small','',x.done?'✓ '+local('Obtenido','Unlocked'):percentText(x.value,x.target)+' · '+local(x.f.es,x.f.en));
   }
 }
 highlights(pins.length?local('Objetivos fijados','Pinned goals'):local('Próximos objetivos','Next goals'),picked);
 highlights(local('Últimos logros del recorrido','Latest achievements this run'),[...a.ever].reverse().map(id=>rows.find(x=>x.id===id)).filter(x=>x.done).slice(0,3));
}
function careerPath(root,s,p){
 const r=standing(s);
 el(root,'p','cmn-caption',local('Cada ascenso requiere cumplir ambas metas. Los logros repetidos no vuelven a contar.','Each promotion requires both goals. Repeat achievements only count once.'));
 el(root,'p','cmn-caption',local('Cada ascenso desbloquea una pieza exclusiva. Equipala acá. Al quitarla, vuelve la pieza anterior de tu inventario.','Each promotion unlocks an exclusive item. Equip it here. Removing it restores your previous inventory item.'));
 const list=el(root,'ol','cmn-rank-path');
 ranks.forEach(([n,,,,words],i)=>{
   const row=el(list,'li',i<r.index?'past':i===r.index?'current':'future');
   rankSeal(row,i);
   const info=el(row,'div','cmn-path-copy');
   el(info,'strong','',String(i+1).padStart(2,'0')+' · '+rankName(i,s.gear.gender));
   el(info,'small','',i?fmt(n)+local(' logros · ',' achievements · ')+fmt(words)+local(' palabras publicadas',' published words'):local('Al comenzar','Starting title'));
   const status=i<r.index?local('✓ Obtenido','✓ Earned'):i===r.index?local('Actual','Current'):i===r.index+1?local('Siguiente','Next'):local('Pendiente','Locked');
   el(row,'span','cmn-path-status',status);
   if(i===r.index){row.setAttribute('aria-current','step');if(r.protected)el(info,'small','',local('Título conservado al actualizar','Title retained on update'));}
   if(i===r.index+1)progressPair(row,r,i);
   if(i)giftCard(row,p,i);
   if(i===ranks.length-1)el(info,'small','',local('Hay 32 logros literarios. Necesitás al menos 13 de colección.','There are 32 literary achievements. You need at least 13 collecting achievements.'));
 });
}
class Achievements extends CamenaModal {
 constructor(plugin,tab='summary'){
  super(plugin.app);this.plugin=plugin;this.category='all';this.filter='all';this.tab=tab;this.query='';
 }
 onOpen(){
  this.modalEl.classList.add('cmn-ach-modal');
  this.modalEl.setAttribute('aria-label',local('Carrera literaria','Writing career'));
  this.contentEl.classList.add('cmn-ach');
  this.fresh=new Set(this.plugin.state.achievements.unread);
  this.build();
 }
 build(){
  const root=this.contentEl,p=this.plugin,s=p.state,a=s.achievements;
  root.replaceChildren();root.scrollTop=0;
  const tabs=el(root,'nav','cmn-career-nav');tabs.setAttribute('aria-label',local('Carrera literaria','Writing career'));
  const show=id=>{this.tab=id;this.build();root.querySelector('.cmn-career-nav [aria-pressed=true]').focus({preventScroll:true});};
  for(const [id,caption] of [['summary',local('Resumen','Overview')],['awards',trUI('Logros')],['path',local('Trayectoria','Journey')]]){
    const tab=button(tabs,caption,null,()=>show(id));
    tab.dataset.tab=id;tab.setAttribute('aria-pressed',String(this.tab===id));
    if(id==='awards'&&a.unread.length)el(tab,'span','cmn-fresh-count',String(a.unread.length));
  }
  if(this.tab==='summary')return careerSummary(root,p,x=>{
    this.category=x.f.id;this.filter='all';this.query=awardName(x);show('awards');
  });
  if(this.tab==='path'){
    careerPath(root,s,p);
    const current=root.querySelector('[aria-current=step]');
    if(standing(s).index>3)requestAnimationFrame(()=>{
      if(current.isConnected)root.scrollTop+=current.getBoundingClientRect().top-root.getBoundingClientRect().top-root.clientHeight*.34;
    });
    return;
  }
  if(a.unread.length){
    s.achievements={...a,unread:[]};p.indicate();p.persist();
    tabs.querySelector('.cmn-fresh-count')?.remove();
  }
  const count=earned(a).length,total=awards.length;
  const hero=el(root,'div','cmn-ach-hero');
  el(hero,'div','cmn-kicker',local('CARRERA LITERARIA','WRITING CAREER'));
  const row=el(hero,'div','cmn-ach-row');
  el(row,'h2','',trUI('Logros'));el(row,'strong','cmn-ach-pct',percentText(count,total));
  meter(hero,local('Progreso general','Overall progress'),count,total);
  el(hero,'div','cmn-ach-count',count+' / '+total+local(' logros en este recorrido',' achievements this run'));

  const tools=el(root,'div','cmn-ach-tools');
  const search=el(tools,'input','cmn-ach-search');search.type='search';
  search.value=this.query;
  search.placeholder=local('Buscar logro o requisito','Search achievements or requirements');
  search.setAttribute('aria-label',search.placeholder);
  const filters=el(root,'div','cmn-ach-filters');
  const category=el(tools,'select','dropdown');category.setAttribute('aria-label',trUI('Categoría'));
  el(category,'option','',local('Todas las categorías','All categories')).value='all';
  el(category,'option','',local('Solo literarios','Literary only')).value='literary';
  el(category,'option','',local('Solo colección','Collecting only')).value='collecting';
  for(const f of families){
   const n=awardRows(a,f.id,'done').length;
   el(category,'option','',local(f.es,f.en)+' · '+n+'/'+f.goals.length+' · '+percentText(n,f.goals.length)).value=f.id;
  }
  category.value=this.category;
  const choices=[['all','Todos','All'],['near','Más cerca','Closest'],['todo','Pendientes','Locked'],['done','Obtenidos','Unlocked']];
  if(this.fresh.size)choices.push(['new','Nuevos','New']);
  choices.push(['pins','Fijados','Pinned']);
  const buttons=[];
  for(const [id,es,en] of choices){
   const b=button(filters,local(es,en),null,()=>{this.filter=id;list();});
   buttons.push([b,id]);
  }
  const result=el(filters,'span','cmn-ach-results');result.setAttribute('role','status');
  const grid=el(root,'div','cmn-ach-grid');grid.tabIndex=0;
  grid.setAttribute('role','region');grid.setAttribute('aria-label',local('Lista de logros','Achievement list'));
  const list=()=>{
   grid.replaceChildren();
   for(const [b,id] of buttons)b.setAttribute('aria-pressed',String(id===this.filter));
   const group=['literary','collecting'].includes(this.category);
   let rows=awardRows(a,group?'all':this.category,this.filter==='new'?'done':this.filter==='pins'?'all':this.filter);
   if(group)rows=rows.filter(x=>literaryIds.has(x.id)===(this.category==='literary'));
   if(this.filter==='pins')rows=rows.filter(x=>s.record.pins.includes(x.id));
   if(this.filter==='new')rows=rows.filter(x=>this.fresh.has(x.id));
   if(this.filter==='all')rows.sort((x,y)=>Number(this.fresh.has(y.id))-Number(this.fresh.has(x.id)));
   const query=shopText(search.value.trim());
   if(query)rows=rows.filter(x=>shopText([awardName(x),conditionFor(x),local(x.f.es,x.f.en)].join(' ')).includes(query));
   result.textContent=local('Resultados: ','Results: ')+rows.length;
   if(!rows.length)el(grid,'p','cmn-empty',local('No hay logros para estos filtros.','No achievements match these filters.'));
   for(const x of rows){
    const card=el(grid,'article','cmn-ach-card');card.dataset.award=x.id;
    card.classList.toggle('is-done',x.done);
    const stamp=el(card,'div','cmn-seal');emblem(stamp,x);
    const body=el(card,'div','cmn-ach-copy'),name=awardName(x);
    const series=el(body,'div','cmn-ach-row');
    card.dataset.tier=String(x.index);
    const rarity=local(['Común','Distinguido','Especial','Extraordinario','Legendario'],['Common','Distinguished','Special','Extraordinary','Legendary'])[x.index];
    el(series,'div','cmn-ach-series',local(x.f.es,x.f.en)+' · '+(x.index+1)+'/'+x.f.goals.length+' · '+rarity);
    const pinned=s.record.pins.includes(x.id);
    const pin=button(series,pinned?'★':'☆',null,()=>{
      if(!pinned&&s.record.pins.length>=3)return;
      const pins=pinned?s.record.pins.filter(k=>k!==x.id):[...s.record.pins,x.id];
      const scroll=grid.scrollTop;
      s.record={...s.record,pins};p.persist();list();grid.scrollTop=scroll;
      (grid.querySelector('[data-award="'+x.id+'"] .cmn-pin')||grid).focus({preventScroll:true});
    });
    pin.classList.add('cmn-pin');pin.disabled=!pinned&&s.record.pins.length>=3;
    pin.title=pin.disabled?local('Máximo de tres objetivos','Three goals maximum'):(pinned?local('Dejar de fijar','Unpin goal'):local('Fijar objetivo','Pin goal'))+' · '+name;
    pin.setAttribute('aria-label',pin.title);pin.setAttribute('aria-pressed',String(pinned));
    const line=el(body,'div','cmn-ach-row');
    el(line,'h3','',name);
    if(x.done)el(line,'span','cmn-ach-check',this.fresh.has(x.id)?local('✦ Nuevo','✦ New'):'✓').setAttribute('aria-label',local('Desbloqueado','Unlocked'));
    el(body,'div','cmn-ach-desc',conditionFor(x));
    if(Object.hasOwn(s.record.dates,x.id))el(body,'small','cmn-ach-desc',local('Primera vez · ','First earned · ')+dateLabel(s.record.dates[x.id],{year:'numeric',month:'short',day:'numeric'}));
    const stats=el(body,'div','cmn-ach-row cmn-ach-stats');
    const num=x.f.id==='royalty'?rateText:fmt;
    el(stats,'span','',num(x.value)+' / '+num(x.target)+(x.f.id==='royalty'?' /s':''));
    el(stats,'strong','',percentText(x.value,x.target));
    meter(body,name,x.value,x.target);
    const claimed=a.ever.includes(x.id);
    const prize=el(body,'div','cmn-prize'+(claimed?' claimed':''));
    el(prize,'span','cmn-coin-icon').setAttribute('aria-hidden','true');
    el(prize,'span','','+'+fmt(awardedValue(a,x.id))+trUI(' monedas'));
    el(prize,'span','cmn-paid',claimed?local('✓ Cobrado','✓ Paid'):local('Al desbloquear','On unlock'));
   }
   grid.scrollTop=0;
  };
  search.oninput=()=>{this.query=search.value;list();};category.onchange=()=>{this.category=category.value;list();};list();
  const bottom=el(root,'div','cmn-ach-bottom');
  if(a.partial)el(bottom,'div','cmn-caption',local('Historial parcial. Las obras borradas antes de actualizar no se pudieron reconstruir.','Partial history. Works removed before updating could not be recovered.'));
  if(a.restarted)el(bottom,'div','cmn-caption',local('Nuevo recorrido. Volvé a equipar tus piezas para contarlas sin volver a pagar.','New run. Equip your items again to count them at no cost.'));
  const reset=button(bottom,local('Reiniciar todos los logros','Reset all achievements'),null,()=>{
   reset.hidden=true;
   const box=el(bottom,'div','cmn-ach-confirm');
   const msg=el(box,'p','',local('¿Volver a 0/'+total+'? Se reinician las barras y los logros de este recorrido. Conservás tu título, obra, libros, monedas, regalías e inventario. Los premios ya cobrados no se repiten. No se puede deshacer.','Return to 0/'+total+'? This resets achievement progress for this run. You keep your title, project, books, coins, royalties and inventory. Paid rewards cannot be earned twice. This cannot be undone.'));
   msg.id='cmn-reset-explain';
   const actions=el(box,'div','camena-actions');
   const cancel=button(actions,trUI('Cancelar'),null,()=>{box.remove();reset.hidden=false;reset.focus();});
   cancel.setAttribute('aria-describedby',msg.id);cancel.focus();
   const confirm=button(actions,local('Confirmar reinicio','Confirm reset'),null,async()=>{
    confirm.disabled=cancel.disabled=true;
    await p.resetAwards();
    if(!p.closed&&root.isConnected){
     this.fresh.clear();this.query='';this.category=this.filter='all';this.build();
     root.querySelector('select').focus();
    }
   });confirm.classList.add('mod-warning');
  });
  reset.classList.add('cmn-ach-reset');
 }
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
}

const shopGroups=[
 ['','', [['all','layout-grid'],['favorites','star'],['looks','layers']]],
 ['Personaje','Character',[['hair','scissors'],['dye','droplet'],['outfit','shirt'],['eyes','glasses'],['gender','user']]],
 ['Estudio','Studio',[['room','house'],['bookcase','library'],['desk','table'],['chair','armchair'],['tool','pen-tool'],['light','lamp-desk']]],
 ['Detalles','Details',[['decor','coffee'],['plant','sprout'],['pet','paw-print'],['wall','frame'],['sill','panels-top-left'],['floor','box'],['bg','palette'],['ink','pen-line']]]
];
function shopLabel(slot){
 if(slot==='all')return local('Todo','All');
 if(slot==='favorites')return local('Favoritos','Favorites');
 return trUI(slot==='looks'?'Estudios completos':categories[slot]);
}
function shopQuote(s,id){
 const o=Object.hasOwn(looks,id)?lookOffer(s,id):offer(s,id);
 if(o)o.gear=careerGear(s,o.gear,o.slots||[o.item.slot]);
 return o;
}
const shopText=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const shopIds=[...Object.keys(looks),...items.keys()];
// Price bands describe individual designs. Ownership changes the bill, never the band.
function priceBand(item){
 if(!item.price||item.slot==='gender')return '';
 if(item.price<500)return local('Común','Common');
 if(item.price<1200)return local('Distinguido','Distinctive');
 if(item.price<3000)return local('Especial','Special');
 if(item.price<6000)return local('Extraordinario','Extraordinary');
 return local('Legendario','Legendary');
}
function shopList(s,inventory,{slot,query,filter,sort}){
 const words=shopText(query.trim()).split(/\s+/).filter(Boolean);
 const favorites=new Set(s.favorites);
 const entries=[];
 for(const id of shopIds){
  if(slot==='favorites'&&!favorites.has(id))continue;
  const kind=items.get(id)?.slot||'looks';
  if(slot!=='all'&&slot!=='favorites'&&kind!==slot)continue;
  const o=shopQuote(s,id);
  if(inventory&&(kind==='gender'||o.cost))continue;
  if(filter==='owned'&&(o.cost||kind==='gender')||filter==='new'&&!o.cost||
     filter==='budget'&&(!o.cost||o.cost>s.coins)||filter==='wearing'&&!o.equipped)continue;
  const name=productName(o.item,o.gear);
  if(words.length){
   const text=shopText(name+' '+shopLabel(kind)+' '+(o.parts?.map(k=>productName(items.get(k),o.gear)).join(' ')||''));
   if(!words.every(word=>text.includes(word)))continue;
  }
  entries.push({id,o,name});
 }
 // Preserve category grouping in All. Studies use their remaining price.
 if(sort==='default'&&slot!=='all'&&slot!=='favorites'&&!words.length){
  const price=o=>o.parts?(inventory?o.listPrice:o.cost):o.item.price;
  entries.sort((a,b)=>price(a.o)-price(b.o));
 }
 if(words.length&&sort==='default'){
  const phrase=words.join(' ');
  const rank=e=>{const name=shopText(e.name);return name===phrase?0:name.startsWith(phrase)?1:name.includes(phrase)?2:3;};
  entries.sort((a,b)=>rank(a)-rank(b));
 }
 if(sort==='low'||sort==='high')entries.sort((a,b)=>(sort==='low'?1:-1)*(a.o.cost-b.o.cost));
 if(sort==='az')entries.sort((a,b)=>a.name.localeCompare(b.name,language));
 return entries;
}
function shopView(slot){
 return {slot,query:'',filter:'all',sort:'default',positions:new Map(),nav:0};
}
const productCrops={
 bookcase:'-6 -3 98 157',wall:'-4 -4 96 49',plant:'-4 -3 93 177',
 decor:'216 42 63 60',tool:'155 34 84 72',desk:'129 76 150 103',pet:'262 121 71 56',
 floor:'318 95 48 82',sill:'296 0 68 133',light:'175 0 109 62',chair:'61 47 108 130',outfit:'72 48 118 96'
};
class Shop extends CamenaModal {
  constructor(plugin,owned=false){
    super(plugin.app);this.plugin=plugin;this.inventory=owned;
    this.views=plugin.shopViews??=[shopView('looks'),shopView('all')];
  }
  get view(){return this.views[Number(this.inventory)];}
  onOpen(){
    this.modalEl.classList.add('camena-store');
    this.contentEl.classList.add('cmn-store');
    this.build();
  }
  remember(){
    if(!this.rows)return;
    this.view.nav=this.nav.scrollTop;
    this.view.positions.set(this.view.slot,{top:this.rows.scrollTop,id:this.id,zoom:this.zoom});
  }
  build(message=''){
    const root=this.contentEl,v=this.view;
    this.observer?.disconnect();root.replaceChildren();
    this.modalEl.setAttribute('aria-label','Camena · '+trUI(this.inventory?'Inventario':'Tienda'));
    const head=el(root,'div','cmn-store-head');
    for(const [title,owned] of [[trUI('Tienda'),false],[trUI('Inventario'),true]]){
      const tab=button(head,title,null,()=>{
        if(owned===this.inventory)return;
        this.remember();this.inventory=owned;this.build();
        root.querySelector('.cmn-store-head [aria-pressed=true]').focus();
      });
      tab.setAttribute('aria-pressed',String(owned===this.inventory));
    }
    this.balance=el(head,'span','cmn-balance');
    const layout=el(root,'div','cmn-store-layout');
    this.nav=el(layout,'nav','cmn-categories');this.nav.setAttribute('aria-label',trUI('Categoría'));
    for(const [es,en,slots] of shopGroups){
      if(es)el(this.nav,'div','cmn-section',local(es,en));
      for(const [slot,icon] of slots){
        if(this.inventory&&slot==='gender')continue;
        const b=button(this.nav,shopLabel(slot),icon,()=>{
          this.remember();v.slot=slot;v.query='';v.filter='all';this.search.value='';v.previous=null;this.filter.value='all';
          this.list();this.markCategory();
        });
        b.dataset.category=slot;el(b,'span','',shopLabel(slot));
      }
    }
    this.nav.tabIndex=0;
    this.nav.addEventListener('focusin',e=>{if(e.target!==this.nav)e.target.scrollIntoView({block:'nearest'});});
    const right=el(layout,'div','cmn-right');
    this.heading=el(right,'div','cmn-list-title');this.heading.setAttribute('aria-live','polite');
    const search=el(right,'input','cmn-find');this.search=search;
    search.type='search';search.placeholder=local('Buscar en todo el catálogo','Search entire catalog');
    search.setAttribute('aria-label',search.placeholder);search.value=v.query;
    const tools=el(right,'div','cmn-shop-tools');
    const select=(key,label,options)=>{
      const field=el(tools,'select','dropdown');field.setAttribute('aria-label',label);
      for(const [val,es,en] of options)el(field,'option','',local(es,en)).value=val;
      field.value=v[key];field.onchange=()=>{v[key]=field.value;this.list('',false);};return field;
    };
    this.filter=select('filter',local('Filtrar','Filter'),[['all','Todos','All'],['wearing','En uso','Equipped'],
      ...(this.inventory?[]:[['budget','A mi alcance','Affordable'],['new','Sin comprar','Unowned'],['owned','En inventario','Owned']])]);
    select('sort',local('Ordenar','Sort'),[['default','Catálogo','Catalog'],['low','Menor precio','Lowest price'],['high','Mayor precio','Highest price'],['az','Nombre A–Z','Name A–Z']]);
    search.oninput=()=>{
      if(!v.query&&search.value){this.remember();v.previous=v.slot;v.slot='all';}
      v.query=search.value;
      if(!v.query){v.slot=v.previous||'all';v.previous=null;}
      this.markCategory();this.list('',!v.query);
    };
    this.rows=el(right,'div','cmn-products');
    this.hint=el(right,'p','cmn-shop-hint');
    const left=el(layout,'div','cmn-left');this.left=left;
    this.preview=el(left,'div','camena-scene');
    this.previewText=el(left,'span','cmn-reader');
    this.previewText.id='camena-preview-'+this.inventory;
    this.preview.setAttribute('aria-labelledby',this.previewText.id);
    this.zoomBar=el(left,'div','cmn-zoom-bar');
    this.title=el(left,'strong','cmn-item-title');
    this.detail=el(left,'div','cmn-detail');this.detail.setAttribute('aria-live','polite');
    this.estimate=el(left,'p','cmn-estimate');
    const acts=el(left,'div','cmn-shop-actions');
    this.confirm=button(acts,trUI('Equipar'),null,()=>this.commit());this.confirm.classList.add('mod-cta');
    this.compare=button(acts,local('Comparar con lo equipado','Compare with equipped'), 'columns-2',()=>{
      this.comparing=!this.comparing;this.renderPreview(this.quote(this.id));
    });
    this.parts=el(left,'div','cmn-parts');
    this.status=el(left,'div','cmn-status',message);this.status.setAttribute('role','status');
    this.markCategory();this.nav.scrollTop=v.nav;this.list(message);
  }
  markCategory(){
    for(const b of this.nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.category===this.view.slot));
  }
  list(message='',restorePosition=true){
    const v=this.view,s=this.plugin.state,entries=shopList(s,this.inventory,v);
    const position=restorePosition&&v.positions.get(v.slot);
    this.observer?.disconnect();this.rows.replaceChildren();
    this.heading.textContent=shopLabel(v.slot)+' · '+entries.length;
    this.hint.textContent=v.slot==='looks'?local('Biblioteca incluida. Solo pagás lo que te falta.','Bookcase included. Pay only for missing items.'):
      v.slot==='gender'?trUI('Cada cambio cuesta 500 monedas. Conservás el peinado, el color y todas tus compras.'):
      v.slot==='bookcase'?local('El modo automático usa el estilo de la habitación si lo tenés.','Auto matches your room if the style is unlocked.'):'';
    this.left.hidden=!entries.length;
    if(!entries.length){
      this.id=null;this.preview.replaceChildren();this.sync();
      el(this.rows,'p','cmn-detail',v.slot==='favorites'&&!v.query&&v.filter==='all'?local('Marcá la estrella de un artículo para verlo acá.','Star an item to see it here.'):local('No hay coincidencias.','No matches.'));
      button(this.rows,local('Ver todo','Show all'),null,()=>{v.query='';v.slot='all';v.filter='all';this.build();this.search.focus();});
      if(message)el(this.rows,'div','cmn-status',message);
      return;
    }
    const obs=this.rows.ownerDocument.defaultView.IntersectionObserver;
    const draw=thumb=>{
      const o=this.quote(thumb.dataset.thumb),slot=o.item.slot;
      paint(thumb,displayGear(s,o.gear),[],['hair','eyes','gender'].includes(slot)?'portrait':slot==='outfit'?'outfit':productCrops[slot]||null);
    };
    if(obs)this.observer=new obs((batch,observer)=>{
      if(observer!==this.observer)return;
      for(const e of batch)if(e.target.isConnected){
        if(e.isIntersecting){if(!e.target.firstChild)draw(e.target);}
        else if(e.target.firstChild)e.target.replaceChildren();
      }
    },{root:this.rows,rootMargin:'140px'});
    for(const {id,o,name} of entries){
      const row=el(this.rows,'div','cmn-product-row');
      const b=button(row,name,null,()=>this.show(id));b.dataset.product=id;b.replaceChildren();
      if(o.item.color&&id!=='naturalHair'){const swatch=el(b,'i');swatch.style.backgroundColor=o.item.color;}
      else{
        const thumb=el(b,'div','cmn-head-thumb');thumb.setAttribute('aria-hidden','true');thumb.dataset.thumb=id;
        if(this.observer)this.observer.observe(thumb);else draw(thumb);
      }
      const copy=el(b,'span','cmn-product-name',name);
      const band=priceBand(o.item);
      const price=(o.equipped?trUI('En uso'):o.cost?fmt(o.cost)+' ◉':trUI('Disponible'))+(band?' · '+band:'');
      el(copy,'small','',price);b.setAttribute('aria-label',name+' · '+price);
      if(o.item.slot!=='gender'){
        const fav=button(row,local('Favorito','Favorite')+' · '+name,'star',()=>{
          const set=new Set(s.favorites);if(set.has(id))set.delete(id);else set.add(id);
          if(set.size)s.favorites=[...set];else delete s.favorites;
          this.plugin.persist();fav.setAttribute('aria-pressed',String(set.has(id)));
          if(v.slot==='favorites'){
            const index=[...this.rows.children].indexOf(row);
            this.remember();this.list();
            (this.rows.children[Math.min(index,this.rows.children.length-1)]?.querySelector('.cmn-fav')||this.search).focus();
          }
        });
        fav.classList.add('cmn-fav');fav.setAttribute('aria-pressed',String(!!s.favorites?.includes(id)));
      }
    }
    const selected=entries.find(e=>e.id===position?.id)||entries.find(e=>e.o.equipped&&this.inventory)||entries[0];
    this.rows.scrollTop=position?.top||0;
    this.show(selected.id,message,!!position,position?.zoom);
  }
  quote(id){return shopQuote(this.plugin.state,id);}
  setupZoom(slot,zoom){
    const portrait=['hair','dye','eyes','gender'].includes(slot);
    this.crop=portrait?'portrait':productCrops[slot];
    this.zoom=!!this.crop&&(zoom??(portrait||slot==='outfit'));
    this.zoomBar.replaceChildren();
    if(this.crop)this.zoomButtons=[false,true].map(on=>button(this.zoomBar,on?(portrait?local('Retrato','Portrait'):local('Detalle','Detail')):local('Estudio','Studio'),null,()=>{
      this.zoom=on;this.renderPreview(this.quote(this.id));
    }));
  }
  renderPreview(o){
    this.compare.setAttribute('aria-pressed',String(this.comparing));
    this.compare.disabled=o.equipped;
    if(this.comparing)o={...o,gear:careerGear(this.plugin.state)};
    
    this.sync();
    const crop=this.zoom?this.crop:null;
    this.preview.classList.toggle('cmn-zoomed',!!crop);
    this.preview.style.setProperty('--cmn-preview-bg',items.get(o.gear.bg).color);
    this.preview.dataset.thumb=this.id;
    paint(this.preview,displayGear(this.plugin.state,o.gear),this.plugin.state.books,crop);
    if(this.crop)this.zoomButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===this.zoom)));
    this.preview.setAttribute('role','img');
    const hair=productName(items.get(o.gear.hair),o.gear);
    this.previewText.textContent=[this.comparing?local('Equipado','Equipped'):trUI('Vista previa'),this.comparing?'':productName(o.item,o.gear),hair,trUI(items.get(o.gear.dye).label),trUI(items.get(o.gear.eyes).label)].filter((v,i,a)=>a.indexOf(v)===i).join(' · ');
  }
  show(id,message='',keep=false,zoom){
    const o=this.quote(id);
    this.setupZoom(o.item.slot,zoom??(this.slot===o.item.slot?this.zoom:undefined));
    this.slot=o.item.slot;this.comparing=false;this.left.scrollTop=0;
    this.id=id;this.price=o.cost;
    this.purchaseBonus=0;
    if(o.cost>0){
      const s=this.plugin.state,keys=o.parts||[id];
      const simulated={...s,owned:[...s.owned,...keys.filter(key=>items.get(key).slot!=='gender'&&items.get(key).price)]};
      collect(simulated,keys);
      this.purchaseBonus=simulated.coins-s.coins;
    }
    for(const b of this.rows.querySelectorAll('[data-product]'))b.setAttribute('aria-pressed',String(b.dataset.product===id));
    const selected=this.rows.querySelector('[data-product][aria-pressed=true]')?.parentElement;
    if(selected&&(!keep||!this.rows.scrollTop)){
      const box=selected.getBoundingClientRect(),list=this.rows.getBoundingClientRect();
      if(box.top<list.top)this.rows.scrollTop+=box.top-list.top;
      else if(box.bottom>list.bottom)this.rows.scrollTop+=box.bottom-list.bottom;
    }
    this.renderPreview(o);
    this.title.textContent=productName(o.item,o.gear);
    this.parts.replaceChildren();
    if(o.parts){
      if(o.listPrice>o.cost&&o.cost>0){
        el(this.parts,'p','cmn-credit',local('Conjunto completo ','Full set ')+fmt(o.listPrice)+local(' · Ya tenés piezas por ',' · Already owned ')+fmt(o.listPrice-o.cost));
      }
      const details=el(this.parts,'details');
      el(details,'summary','',o.parts.length+local(' piezas · ',' pieces · ')+o.missing.length+local(' por comprar',' to buy'));
      for(const key of o.parts){
        const item=items.get(key),line=el(details,'div');
        el(line,'span','',productName(item,o.gear));
        el(line,'span','',o.missing.includes(key)?fmt(item.price):trUI('Incluido'));
      }
    }
    this.status.textContent=message;
    this.sync();
  }
  sync(){
    if(!this.balance||this.plugin.dialog!==this)return;
    const s=this.plugin.state,o=this.id&&this.quote(this.id);
    this.balance.textContent=fmt(s.coins);
    this.balance.setAttribute('aria-label',fmt(s.coins)+trUI(' monedas'));
    if(!o)return;
    if(this.comparing){
      this.detail.textContent=local('Viendo tu equipo actual','Showing your current setup');
      this.estimate.textContent='';this.confirm.disabled=true;
      this.confirm.textContent=local('Equipo actual','Current setup');this.confirm.setAttribute('aria-label',this.confirm.textContent);return;
    }
    this.detail.textContent=o.equipped?trUI('Equipado actualmente'):!o.cost?trUI('En tu inventario · Sin costo'):
      trUI('Precio: ')+fmt(o.cost)+' · '+(o.after<0?trUI('Te faltan ')+fmt(-o.after):(this.purchaseBonus?local('Premios +','Rewards +')+fmt(this.purchaseBonus)+' · ':'')+trUI('Saldo final: ')+fmt(o.after+this.purchaseBonus));
    this.estimate.textContent=o.after<0?trUI('Escritura activa a tu ritmo actual · ')+duration(activeSeconds(-o.after,s.ticks,this.plugin.units)):'';
    const label=o.equipped?trUI('En uso'):!o.cost?trUI('Equipar'):o.after<0?trUI('Saldo insuficiente'):
       o.item.slot==='gender'?trUI('Confirmar cambio'):o.parts?trUI('Comprar conjunto por ')+fmt(o.cost):trUI('Comprar y equipar');
    this.confirm.textContent=label;this.confirm.removeAttribute('title');
    this.confirm.setAttribute('aria-label',label);
    this.confirm.disabled=o.equipped||o.after<0||this.busy;
    if(this.slot==='dye'&&s.gear.hair==='bald'&&o.cost){
      this.confirm.disabled=true;this.confirm.textContent=local('Elegí primero un peinado','Choose a hairstyle first');
      this.confirm.title=this.confirm.textContent;this.confirm.setAttribute('aria-label',this.confirm.title);
    }
  }
  async commit(){
    const p=this.plugin;
    if(this.busy||this.comparing||!this.id||p.closed||p.dialog!==this)return;
    p.settle();
    const o=this.quote(this.id);
    const before=p.state.coins;
    const apply=this.slot==='looks'?applyLook:equip;
    if(!o||!apply(p.state,this.id,this.price)){this.sync();return;}
    if(o.cost)p.say('buy');
    const bonus=p.state.coins-before+o.cost;
    this.busy=true;this.confirm.disabled=true;
    this.purchased=this.purchased||!!o.cost;
    p.draw();
    // Preserve ordering with pending progress writes. Never repeat a debit on retry.
    await p.persist();
    this.busy=false;
    if(p.closed||p.dialog!==this||!this.contentEl.isConnected)return;
    this.remember();this.list(p.failed?trUI('Cambio pendiente de guardar. Revisá los permisos.'):productName(o.item,o.gear)+' · '+(o.cost?trUI('Pago de ')+fmt(o.cost)+trUI(' monedas'):trUI('Equipado'))+(bonus?local(' · Premios +',' · Rewards +')+fmt(bonus):''));
    (this.rows.querySelector('[data-product][aria-pressed=true]')||this.search).focus({preventScroll:true});
  }
  onClose(){
    this.remember();this.observer?.disconnect();
    for(const v of this.views)if(v.query){v.query='';v.slot=v.previous||'all';v.previous=null;}
    const r=this.plugin.root;
    if(this.purchased&&r&&!concentrating(this.plugin.state)&&!this.plugin.closed&&!this.plugin.state.mini&&this.plugin.state.motion&&!this.plugin.state.pausedEffects?.includes('actor')){
      r.classList.add('cmn-proud');
      clearTimeout(this.plugin.proudTimer);
      this.plugin.proudTimer=setTimeout(()=>r.classList.remove('cmn-proud'),1450);
    }
    this.returnFocus();this.contentEl.replaceChildren();this.balance=null;
  }
}

// Publication order never changes. The seed is persisted independently of sorting,
// the current profile, the user's theme and the UI language.
const jackets=[
  ['#244639','#ffdda0'],['#873d32','#ffe3ad'],['#253956','#ffe1a1'],
  ['#59405e','#ffdcba'],['#1b5257','#ffedc3'],['#844825','#ffdf97'],
  ['#344466','#fff1c8'],['#6e3044','#ffdcab']
];
function seedFor(index){
  return Math.imul(index+1,2654435761)>>>0;
}
function career(books){
  return books.reduce((r,b,i)=>{
    r.words+=b.goal;r.units+=b.units;
    if(r.longest<0||b.goal>books[r.longest].goal)r.longest=i;
    return r;
  },{words:0,units:0,longest:-1});
}
const kindOf=b=>tiers.find(([n])=>n===b.goal)?.[2]||(b.goal<500?trUI('Obra breve'):trUI('Obra personalizada'));
const dateOf=b=>b.date?new Date(b.date).toLocaleDateString(locale,{day:'numeric',month:'long',year:'numeric'}):trUI('Sin fecha registrada');
const bookNumber=i=>String(i+1).padStart(2,'0');
function coverArt(seed){
  const [bg,foil]=jackets[seed%jackets.length];
  const icons=[
    '<path d="M10 64L33 31L44 46L62 22L91 64M25 42L32 39L36 43L39 40M52 35L61 32L66 36L69 33M13 70H86M28 76H72"/><circle cx="32" cy="18" r="7"/>',
    '<path d="M50 9C82 25 85 63 50 76C15 63 18 25 50 9ZM50 21V84M50 64L28 44M50 49L33 31M50 57L72 34M50 70L74 49"/>',
    '<path d="M31 71L37 32H63L69 71M31 31H69L50 15ZM45 46H55V54H45ZM10 37L29 33M90 37L71 33M10 24L29 28M90 24L71 28M10 75Q20 67 30 75T50 75T70 75T90 75M23 82H77"/>',
    '<path d="M56 8A34 34 0 1 0 84 58A39 39 0 0 1 56 8ZM69 13L72 27L84 30L72 34L69 48L65 34L53 30L65 27Z"/>',
    '<circle cx="50" cy="44" r="31"/><circle cx="50" cy="44" r="25"/><path d="M50 4L56 37L90 44L56 51L50 84L44 51L10 44L44 37ZM50 4V84M10 44H90"/>',
    '<path d="M14 73Q30 37 62 20L85 10Q82 38 65 49L54 50L59 55Q43 65 21 64M12 82L71 25M32 59L46 58M42 48V35M53 37L67 36"/>',
    '<path d="M10 62H90L77 74H24ZM48 13V58H19Z M54 24V58H81Z M10 81Q20 75 30 81T50 81T70 81T90 81"/><circle cx="74" cy="22" r="8"/>',
    '<path d="M18 73V37A32 32 0 0 1 82 37V73ZM26 73V37A24 24 0 0 1 74 37V73ZM50 14V73M26 39H74M13 79H87M8 85H92M26 59L37 46L52 62L63 53L74 66"/>'
  ];
  return {bg,foil,icon:icons[(seed>>>29)%icons.length],frame:(seed>>>9)%3};
}
// Stable edition v1. Only book metadata and elapsed days enter this model.
const publishers=[
 ['La Última Página','M5 7Q12 5 16 10Q20 5 27 7V24Q21 22 16 26Q11 22 5 24ZM16 10V26M20 11L24 10M20 15L24 14'],
 ['Junco','M12 27Q20 16 16 5Q9 11 15 18M14 23Q26 20 25 10Q16 13 14 23M13 25Q5 21 6 14Q13 16 13 25'],
 ['Puerto de Papel','M3 18L28 17L21 24H10ZM15 5V15H6ZM18 8L25 15H18ZM7 27H25'],
 ['Doble Nudo','M16 16C3 -3 0 33 16 16C32 -2 29 34 16 16ZM16 12L12 7L16 3L20 7ZM16 20L12 25L16 29L20 25Z'],
 ['Horizonte Austral','M3 21H29M7 25H25M11 29H21M8 18A8 8 0 0 1 24 18M16 3V7M5 6L9 10M27 6L23 10'],
 ['Tinta de Cuervo','M6 27L19 12M9 22Q4 6 27 4L23 11L18 13L22 14Q18 23 9 22ZM6 27H23'],
 ['Monte Azul','M3 24L13 5L18 13L22 8L30 24ZM9 13L13 16L17 12M13 24L18 14'],
 ['Ámbar','M16 3L27 10V22L16 29L5 22V10ZM16 9Q5 23 16 23Q27 23 16 9Z'],
 ['Oráculo','M2 16Q16 1 30 16Q16 31 2 16ZM16 11A5 5 0 1 0 16 21A5 5 0 1 0 16 11M16 3V6M16 26V29'],
 ['Casa de Sal','M4 15L16 4L28 15M8 13V26H24V13M13 26V18H19V26M16 10V13'],
 ['Faro Sur','M11 26L13 11H19L21 26M10 11L16 4L22 11ZM4 15L9 13M28 15L23 13M6 27H26M13 19H19'],
 ['Nocturna','M21 4A12 12 0 1 0 28 20A11 11 0 0 1 21 4ZM23 10V16M20 13H26'],
 ['Meridian','M4 16A12 12 0 1 0 28 16A12 12 0 1 0 4 16M4 16H28M16 4Q4 16 16 28Q28 16 16 4Z'],
 ['Ediciones Acanto','M16 27V12M16 21Q5 23 4 10Q14 11 16 21Q18 11 28 10Q27 23 16 21M16 14Q9 8 16 3Q23 8 16 14M9 27H23'],
 ['Atlas de Oro','M16 3L20 12L29 16L20 20L16 29L12 20L3 16L12 12ZM16 9V23M9 16H23'],
 ['Lúmina','M16 3V9M16 23V29M3 16H9M23 16H29M7 7L11 11M21 21L25 25M7 25L11 21M21 11L25 7M16 11L21 16L16 21L11 16Z']
];
function editionRoll(b,n){
 let x=(b.seed+Math.imul(n,0x9e3779b9))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
function imprint(b){
 const rank=b.launch??0;
 return Math.floor(editionRoll(b,73)*4)+4*Math.min(3,Math.floor(editionRoll(b,74)*2.6+rank/8));
}
function reception(b,rank,now=Date.now()){
 const roll=n=>editionRoll(b,n),launch=b.launch??0;
 const days=b.date?Math.max(0,Math.floor((now-Date.parse(b.date))/86400000)):0;
 const reach=1+launch*.22, length=1+Math.min(.45,Math.log1p(b.goal/500)*.09);
 const hit=roll(5)<.085,divided=roll(6)<.13;
 const revival=Math.max(0,rank-launch)*.12*days/(days+30);
 const audience=(180+4100*roll(1)**2)*reach*length*(hit?6:1);
 const sales=Math.floor(audience*(.027+.82*days/(days+18)+.055*Math.log1p(days)+revival));
 const votes=Math.max(1,Math.floor(sales*(.042+.085*roll(2))));
 const grade=divided?30+Math.floor(roll(7)*6):26+Math.floor(roll(3)*23);
 // The reception arc is independent of the audience size and the word count.
 const score=Math.min(50,Math.round(grade+(roll(4)-.5)*6/Math.sqrt(days+1)));
 return {sales,votes,score,grade,divided,editions:1+Math.floor(sales/5000)};
}
function readership(s,now=Date.now()){
 const a=s.achievements,rank=standing(s).index;
 let sales=0,readers=0;
 for(let i=a.priorBooks;i<s.books.length;i++){
  const r=reception(s.books[i],rank,now);
  sales+=r.sales;
  if(r.score>=45)readers=Math.max(readers,r.votes);
 }
 sales=Math.max(a.sales||0,sales);readers=Math.max(a.readers||0,readers);
 if(sales===(a.sales||0)&&readers===(a.readers||0))return false;
 track(s,{sales,readers});
 // A newly earned rank can lift backlist sales immediately. Settle once per rank.
 if(standing(s).index>rank)readership(s,now);
 return true;
}
const readerLines=[
 ['Hay ideas que merecían más espacio para respirar.','Some ideas deserved more room to breathe.'],
 ['Me costó seguir los cambios de tono.','I struggled to follow the shifts in tone.'],
 ['El principio prometía algo que después perdí de vista.','I lost sight of what the opening seemed to promise.'],
 ['La prosa tiene personalidad, aunque me dejó afuera por momentos.','The prose has character, though at times I felt left out.'],
 ['Me costó encontrar el hilo. Un poco más de contexto me habría ayudado.','I lost the thread. A little more context would have helped.'],
 ['La idea me atrajo más que la forma de contarla.','The idea appealed to me more than the way it was told.'],
 ['Hubiera preferido un ritmo más parejo.','I would have liked a steadier pace.'],
 ['Hay buenas imágenes, aunque el cierre me dejó a distancia.','There are fine images here, though the ending left me cold.'],
 ['El final me hizo volver sobre algunas dudas.','The ending made me revisit a few doubts.'],
 ['Tengo sentimientos encontrados. Hay pasajes que rescataría.','I have mixed feelings. Some passages stayed with me.'],
 ['Una lectura curiosa. Todavía no sé si la recomendaría.','An intriguing read. I am still unsure whether I would recommend it.'],
 ['Me gustó más la voz que el recorrido.','I enjoyed the voice more than the journey.'],
 ['Me llevó un rato entrar, pero agradecí haber seguido.','It took a while to get into it, but I was glad I kept going.'],
 ['La voz es singular. A veces tuve que volver atrás para seguirla.','A distinctive voice. Sometimes I had to double back to follow it.'],
 ['Disfruté el comienzo más que el final.','I enjoyed the opening more than the ending.'],
 ['Me dejó pensando, aunque por momentos perdí el ritmo.','It made me think, though I lost the rhythm at times.'],
 ['Volví a leer el último tramo en el tren de vuelta.','I read the last part again on the train home.'],
 ['Por fin algo distinto para el club de lectura.','Finally, something different for our book club.'],
 ['Me sorprendió lo natural que suena cada pausa.','I was struck by how natural each pause felt.'],
 ['Lo leí despacio para que durara más.','I read slowly to make it last.'],
 ['Subrayé una frase y terminé volviendo al principio.','I underlined a line and ended up going back to the beginning.'],
 ['Me gustó lo que deja entre líneas.','I liked what was left between the lines.'],
 ['Tiene un ritmo que se disfruta mucho en voz alta.','There is a rhythm to it that I really enjoyed reading aloud.'],
 ['El cierre le dio otro sentido al comienzo.','The ending cast the opening in a different light.'],
 ['Me sorprendí leyéndoselo en voz alta a alguien que quiero.','I found myself reading it aloud to someone I love.'],
 ['Hay frases que ya sé de memoria.','There are lines I already know by heart.'],
 ['Cerré el libro y volví a abrirlo enseguida.','I closed the book and opened it again right away.'],
 ['No recuerdo la última vez que una lectura me hizo perder así la noción del tiempo.','I cannot remember the last time I lost track of time like this while reading.'],
 ['Lo terminé y se lo mandé a mi hermana sin decirle nada más.','I finished it and sent it straight to my sister without a word.'],
 ['Todavía me acompaña la última imagen.','The last image is still with me.'],
 ['Me quedé un rato en silencio al terminar.','I sat in silence for a while after finishing it.'],
 ['En la segunda lectura encontré aún más motivos para recomendarlo.','Reading it twice gave me even more reasons to recommend it.']
];
function reviews(b,r){
 const names=['Vera M.','Luca A.','Inés R.','Nora P.','Santi B.','Ariel F.','Mara L.','Elio V.','Sol N.','Olivia S.','Rita H.','Nico D.'];
 const offset=Math.floor(editionRoll(b,12)*names.length),start=Math.floor(editionRoll(b,13)*8);
 const lines=[];
 for(let i=0;i<Math.min(4,1+Math.floor(Math.log10(r.votes*2)));i++){
  const stars=r.divided?[5,2,4,2][i]:Math.min(5,Math.max(2,Math.round(r.grade/10)+[0,-1,1,0][i]));
  lines.push({name:names[(offset+i*5)%names.length],stars,line:local(...readerLines[(stars-2)*8+(start+i*3)%8])});
 }
 return lines;
}
function seal(parent,b){
 const [name,d]=publishers[imprint(b)],ns='http://www.w3.org/2000/svg';
 const svg=parent.ownerDocument.createElementNS(ns,'svg'),p=parent.ownerDocument.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');svg.classList.add('lit-seal');
 p.setAttribute('d',d);svg.appendChild(p);parent.appendChild(svg);return name;
}
function renderReception(root,b,rank,now){
 const r=reception(b,rank,now);
 const headline=r.votes<3?local('Primeras impresiones','First impressions'):r.divided?local('Opiniones divididas','Divided opinions'):
  r.sales>=10000?(r.score>=43?local('Fenómeno literario','Literary sensation'):local('Superventas','Bestseller')):
  r.votes<10?local('Primeras impresiones','First impressions'):
  r.score>=43?(r.sales<1000?local('Joya olvidada','Hidden gem'):local('Obra de culto','Cult favorite')):
  r.score>=36?local('Buena acogida','Well received'):local('Recepción mixta','Mixed reception');
 const box=el(root,'section','lit-box'),head=el(box,'div','lit-head');
 el(head,'h3','',headline);
 el(head,'span','cmn-caption',local('Recepción ficticia','Simulated readership'));
 const row=el(box,'div','lit-counts');
 const rating=el(row,'div'),stars=el(rating,'span','lit-stars','★★★★★');
 stars.style.setProperty('--rating',r.score*2+'%');stars.setAttribute('aria-hidden','true');
 el(rating,'strong','',(r.score/10).toFixed(1).replace('.',local(',','.'))+' / 5');
 el(rating,'small','',fmt(r.votes)+(r.votes===1?local(' valoración',' rating'):local(' valoraciones',' ratings')));
 for(const [v,label] of [[r.sales,local('Ejemplares vendidos','Copies sold')],[r.editions,local('Ediciones','Editions')]]){
  const stat=el(row,'div');el(stat,'strong','',fmt(v));el(stat,'small','',label);
 }
 el(root,'h3','lit-label',local('Reseñas de lectores','Reader reviews'));
 const grid=el(root,'div','lit-grid');
 for(const x of reviews(b,r)){
  const card=el(grid,'article','lit-card'),author=el(card,'div','lit-head');
  el(author,'strong','',x.name);el(author,'span','lit-mini','★'.repeat(x.stars)+'☆'.repeat(5-x.stars));
  el(card,'p','',x.line);
 }
}
function jacket(parent,b,i){
  const art=coverArt(b.seed);
  const book=el(parent,'span','cmn-jacket cmn-frame-'+art.frame);
  book.style.setProperty('--paper',art.bg);book.style.setProperty('--foil',art.foil);
  book.setAttribute('aria-hidden','true');
  el(book,'span','cmn-vol',trUI('N.º ')+bookNumber(i));
  const name=el(book,'span','cmn-cover-title',b.title);
  if(b.title.length>24)name.classList.add('cmn-long');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 90" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round">'+art.icon+'</svg>';
  book.appendChild(book.ownerDocument.importNode(new DOMParser().parseFromString(svg,'image/svg+xml').documentElement,true));
  seal(book,b);
}
function pageOf(books,query,sort,page){
  const normalize=t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const needle=normalize(query.trim());
  const count=books.length;
  if(!needle&&(sort==='recent'||sort==='first')){
    const pages=Math.max(1,Math.ceil(count/8));
    page=Math.min(pages-1,Math.max(0,page));
    const indices=[];
    for(let i=page*8;i<Math.min(count,page*8+8);i++)indices.push(sort==='recent'?count-i-1:i);
    return {indices,page,pages};
  }
  const all=books.map((b,i)=>i).filter(i=>!needle||normalize(books[i].title).includes(needle));
  if(sort==='recent')all.reverse();
  if(sort==='length')all.sort((a,b)=>books[b].goal-books[a].goal||b-a);
  if(sort==='title')all.sort((a,b)=>books[a].title.localeCompare(books[b].title,locale));
  const pages=Math.max(1,Math.ceil(all.length/8));
  page=Math.min(pages-1,Math.max(0,page));
  return {indices:all.slice(page*8,page*8+8),page,pages};
}
class Library extends CamenaModal {
  constructor(plugin){
    super(plugin.app);this.plugin=plugin;this.query='';this.order='recent';this.page=0;
  }
  onOpen(){
    this.modalEl.classList.add('cmn-library-modal');
    this.contentEl.classList.add('cmn-library');this.shelf();
  }
  shelf(from){
    const s=this.plugin.state,root=this.contentEl,totals=career(s.books);
    root.replaceChildren();
    el(root,'div','cmn-kicker',trUI('CARRERA LITERARIA'));
    const header=el(root,'div','cmn-library-heading');
    const heading=el(header,'h2','',trUI('Biblioteca de ')+s.name);heading.tabIndex=-1;
    const label=el(header,'label','cmn-skin-label',local('Estilo','Style'));
    const selector=el(label,'select','dropdown cmn-skin');
    for(const [id,title] of [...availableShelves(s),...(standing(s).index>=8?[['classics',shelfStyles.classics[0]]]:[])]){
      el(selector,'option','',trUI(title)+(id==='autoCase'?' · '+trUI(shelfStyles[finish(displayGear(s,{...careerGear(s),bookcase:'autoCase'}))][0]):'')).value=id;
    }
    const theme=()=>{
      const key=finish(displayGear(s)),[, ,wood,back,foil,trim]=shelfStyles[key];
      root.dataset.shelf=key;
      for(const [k,v] of Object.entries({wood,back,foil,trim}))root.style.setProperty('--case-'+k,v);
    };
    selector.value=careerGear(s).bookcase;theme();
    selector.onchange=()=>{
      if(this.plugin.closed||!(selector.value==='classics'?toggleGift(s,8):equip(s,selector.value,0)))return;
      theme();this.plugin.draw();this.plugin.persist();
    };
    const stats=el(root,'div','cmn-stats');
    for(const [v,k] of [[fmt(s.books.length),trUI('Obras')],[fmt(totals.words),trUI('Palabras publicadas')],['+'+rateText(totals.units+s.retiredUnits)+'/s',trUI('Regalías al escribir')]]){
      const stat=el(stats,'div');el(stat,'strong','',v);el(stat,'span','',k);
    }
    if(s.retiredUnits)el(root,'p','cmn-caption',trUI('Incluye +')+rateText(s.retiredUnits)+trUI('/s de obras eliminadas.'));
    if(s.shortWords)el(root,'p','cmn-caption',trUI('Acumulado · ')+fmt(s.shortWords)+trUI(' / 500 palabras para +0,1/s'));
    if(!s.books.length){
      el(root,'p','cmn-empty',s.removed?trUI('Tu biblioteca está vacía. Las próximas publicaciones aparecerán acá.'):s.legacy?trUI('Tu primera obra ya está terminada. Importala desde Proyectos para verla acá.'):trUI('Tu primer libro tendrá un lugar acá. Te faltan ')+fmt(s.goal-s.words)+trUI(' palabras para terminar «')+s.title+'».');
      return;
    }
    const filters=el(root,'div','cmn-filters');
    const search=el(filters,'input');search.type='search';search.placeholder=trUI('Buscar por título');search.value=this.query;search.setAttribute('aria-label',search.placeholder);
    const sort=el(filters,'select','dropdown');
    sort.setAttribute('aria-label',trUI('Orden de los libros'));
    for(const [val,name] of [['recent',trUI('Más recientes')],['first',trUI('Primeras obras')],['length',trUI('Más extensas')],['title',trUI('Título · A a Z')]])el(sort,'option','',name).value=val;
    sort.value=this.order;
    const grid=el(root,'div','cmn-shelf'),footer=el(root,'div','cmn-paging');
    const list=()=>{
      grid.replaceChildren();footer.replaceChildren();
      const {indices,page,pages}=pageOf(s.books,this.query,this.order,this.page);
      this.page=page;
      if(!indices.length)el(grid,'p','cmn-caption',trUI('No hay títulos que coincidan.'));
      for(const i of indices){
        const b=s.books[i],btn=button(grid,b.title,null,()=>this.detail(i));
        btn.replaceChildren();btn.classList.add('cmn-book');
        btn.title=b.title+' · '+fmt(b.goal)+trUI(' palabras')+' · '+publishers[imprint(b)][0];
        btn.setAttribute('aria-label',trUI('Abrir libro ')+(i+1)+' · '+btn.title);
        jacket(btn,b,i);el(btn,'span','cmn-book-caption',fmt(b.goal)+trUI(' palabras'));
      }
      if(pages>1){
        const prev=button(footer,trUI('Anterior'),null,()=>{this.page--;list();grid.querySelector("button")?.focus();});prev.disabled=!page;
        el(footer,'span','',fmt(page+1)+' / '+fmt(pages));
        const next=button(footer,trUI('Siguiente'),null,()=>{this.page++;list();grid.querySelector("button")?.focus();});next.disabled=page+1>=pages;
      }
      if(indices.includes(from))grid.children[indices.indexOf(from)].focus();
    };
    search.oninput=()=>{this.query=search.value;this.page=0;list();};
    sort.onchange=()=>{this.order=sort.value;this.page=0;list();};
    list();
  }
  detail(i){
    const s=this.plugin.state,b=s.books[i],root=this.contentEl;
    root.replaceChildren();
    const back=button(root,trUI('‹  Biblioteca'),null,()=>this.shelf(i));back.focus();
    const panel=el(root,'div','cmn-detail-page');
    jacket(panel,b,i);
    const copy=el(panel,'div');
    el(copy,'div','cmn-kicker',trUI('OBRA N.º ')+bookNumber(i));
    el(copy,'h2','',b.title);
    const publisher=el(copy,'div','lit-publisher');
    el(publisher,'span','',seal(publisher,b));
    const dl=el(copy,'dl');
    for(const [k,v] of [[trUI('Categoría'),trUI(kindOf(b))],[trUI('Extensión'),fmt(b.goal)+trUI(' palabras')],[trUI('Publicación'),dateOf(b)],[trUI('Regalías'),b.units?'+'+rateText(b.units)+trUI(' monedas/s'):trUI('Aporte al acumulado')]]){
      el(dl,'dt','',k);el(dl,'dd','',v);
    }
    if(career(s.books).longest===i)el(copy,'p','cmn-caption',trUI('✦ Tu obra más extensa hasta ahora.'));
    if(!b.units)el(copy,'p','cmn-caption',trUI('Cada 500 palabras publicadas suman +0,1/s.'));
    const key=capsuleKey(b),hasScene=s.diary?.some(x=>x.scene?.key===key);
    if(hasScene)button(copy,local('Ver cápsula del tiempo','View time capsule'),null,()=>this.plugin.openCapsules(key)).classList.add('ct-link');
    renderReception(root,b,standing(s).index,Date.now());
    const controls=el(root,'div','cmn-delete');
    button(controls,trUI('Eliminar libro'),null,()=>{
      controls.replaceChildren();
      el(controls,'p','',trUI('¿Eliminar «')+b.title+trUI('» de la biblioteca y del estante? Cambiarán los totales de obras y palabras. Conservás las monedas y el proyecto actual. No se borran notas. Esta acción no se puede deshacer.'));
      if(hasScene)el(controls,'p','',local('También se borrarán la cápsula de esta obra y sus comentarios asociados.','This also deletes the book’s time capsule and linked comments.'));
      const label=el(controls,'label','cmn-royalty');
      const revoke=el(label,'input');revoke.type='checkbox';
      revoke.disabled=!b.units;
      el(label,'span','',b.units?trUI('Eliminar también las regalías de este libro (−')+rateText(b.units)+'/s)':trUI('Este libro no tiene regalías propias. Se conserva el aporte al acumulado.'));
      const impact=el(controls,'p','cmn-caption');impact.setAttribute('role','status');
      const preview=()=>{impact.textContent=trUI('Ingreso al escribir después de eliminarlo: ')+rateText(this.plugin.units-(revoke.checked?b.units:0))+(this.plugin.units-(revoke.checked?b.units:0)===10000?trUI(' moneda/s'):trUI(' monedas/s'));};
      revoke.onchange=preview;preview();
      const row=el(controls,'div','camena-actions');
      button(row,trUI('Cancelar'),null,()=>this.detail(i)).focus();
      button(row,trUI('Confirmar eliminación'),null,()=>{
        this.plugin.removeBook(b,revoke.checked);this.shelf();this.contentEl.querySelector("input,button,h2")?.focus();
      }).classList.add('mod-warning');
    }).classList.add('cmn-remove');
  }
  onClose(){this.returnFocus();this.contentEl.replaceChildren();}
}

class Projects extends CamenaModal {
  constructor(plugin){super(plugin.app);this.plugin=plugin;}
  onOpen(){
    const p=this.plugin,s=p.state,root=this.contentEl;
    root.replaceChildren();
    const welcome=!!p.firstRun;
    el(root,'h2','',welcome?trUI('Empecemos a escribir'):trUI('Elegí tu próxima obra'));
    const available=s.words===s.goal?(s.transfer?s.carry:0):s.words;
    if(s.legacy){
      el(root,'p','', trUI('Terminaste «')+s.title+trUI('» en la v0.1. Podés publicarla una sola vez sin asignarle una fecha ficticia.'));
      button(root,trUI('Publicar · ')+previewReward(s.goal,s.shortWords),null,()=>{p.importLegacy();this.onOpen();});
      return;
    }
    el(root,'p','setting-item-description',available?
      trUI('Al confirmar se aplicarán ')+fmt(available)+trUI(' palabras ')+(s.words<s.goal?trUI('del proyecto actual. Se reemplazará su título.'):trUI('pendientes. El excedente quedará para otra obra.')) :
      trUI('Cada 500 palabras publicadas suman +0,1/s. Las obras más largas reciben un adicional.'));
    const form=el(root,'form','camena-form');
    let author;
    if(welcome){
      author=el(el(form,'label','',trUI('Nombre del personaje')),'input');
      author.value=s.name;author.maxLength=32;author.required=true;
      el(form,'small','setting-item-description',trUI('Elegí una propuesta o editá el título y la meta. El nombre y el título se guardan en tu bóveda.'));
    }
    const tools=el(form,'div','cmn-title-tools');
    const filter=el(tools,'select');
    filter.setAttribute('aria-label',local('Género literario','Literary genre'));
    el(filter,'option','',local('Todos los géneros','All genres')).value='-1';
    genres.forEach((g,i)=>{el(filter,'option','',g[language==='en'?1:0]).value=String(i);});
    button(tools,local('Otros títulos','More titles'),null,()=>refreshTitles());
    const list=el(form,'div','cmn-choices');
    list.setAttribute('aria-live','polite');
    let choices;
    const name=el(el(form,'label','',trUI('Título')),'input');
    name.required=true;name.maxLength=90;name.placeholder=trUI('Tu propio título');
    const goal=el(el(form,'label','',trUI('Palabras')),'input');
    goal.type='number';goal.min='1';goal.max='9999999';goal.required=true;goal.value='500';
    const info=el(form,'div','cmn-reward');info.setAttribute('aria-live','polite');
    const bonus=el(form,'div','cmn-bonus');
    const submit=el(form,'button','mod-cta',welcome?trUI('Empezar a escribir'):s.words<s.goal?trUI('Confirmar cambio de obra'):trUI('Empezar obra'));
    submit.type='submit';
    const update=()=>{
      const n=+goal.value;
      const loss=!s.transfer&&s.words<s.goal&&n<s.words?s.words-n:0;
      submit.disabled=!!loss||!goal.validity.valid;
      bonus.textContent=goal.validity.valid&&!loss&&lengthBonus(n)?trUI('Incluye un adicional por extensión de +')+rateText(STEP*lengthBonus(n))+'/s':'';
      info.textContent=loss?trUI('Con el traslado desactivado, perderías ')+fmt(loss)+trUI(' palabras. Aumentá la meta o activá el traslado.'):goal.validity.valid?trUI('Al publicar · ')+previewReward(+goal.value,s.shortWords):trUI('Ingresá una meta de 1 a 9.999.999.');
      for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',String(name.value===choices[i].title&&+goal.value===choices[i].goal));
    };
    if(welcome)name.value=s.title;
    const refreshTitles=()=>{
      choices=suggestions(s.title,s.books,+filter.value,p.titleHistory??=new Map(),name.value);
      list.replaceChildren();
      for(const {goal:n,label,title,genre} of choices){
        const b=button(list,label,null,()=>{name.value=title;goal.value=n;update();});
        b.replaceChildren();
        const col=el(b,'span');
        el(col,'strong','',title);
        const desc=label+' · '+fmt(n)+trUI(' palabras')+(filter.value==='-1'?' · '+genre:'');
        el(col,'small','',desc);
        const payout='+'+rateText(reward(n))+'/s';
        el(b,'span','',payout);
        b.setAttribute('aria-label',[title,desc,payout].join(', '));
      }
      update();
    };
    filter.onchange=refreshTitles;
    refreshTitles();
    const carryNote=el(form,'div','cmn-carry');
    if(!s.transfer)carryNote.textContent=trUI('Traslado desactivado. No se acumulan palabras nuevas después de la meta.')+(s.carry?trUI(' En reserva: ')+fmt(s.carry)+'.':'');
    if(s.words===s.goal&&s.transfer&&s.carry){
      const explain=()=>{
        const target=+goal.value;
        carryNote.textContent=goal.validity.valid?trUI('Al empezar: ')+fmt(Math.min(target,s.carry))+' / '+fmt(target)+trUI(' palabras')+(s.carry>=target?trUI(' · Se publicará al confirmar. Quedarán ')+fmt(s.carry-target)+trUI(' pendientes.'):''):'';
      };
      form.addEventListener('input',explain);list.addEventListener('click',explain);explain();
    }
    form.appendChild(submit);
    form.oninput=update;update();
    form.onsubmit=e=>{
      e.preventDefault();
      if(!valid(name.value,90)){name.focus();return;}
      if(author){
        if(!valid(author.value,32)){author.focus();return;}
        s.name=author.value.trim();p.dismissWelcome();
      }
      p.selectProject(name.value.trim(),+goal.value);this.close();
    };
  }
  onClose(){this.returnFocus();this.contentEl.replaceChildren();}
}

const resetWord=()=>local('ELIMINAR','DELETE');
function resetControl(parent,p){
  const area=el(parent,'section','cmn-reset-zone');
  el(area,'strong','',local('Reinicio total','Full reset'));
  el(area,'p','',local('Borra tu partida, tus ajustes y las copias automáticas de Camena. No se puede deshacer.','Deletes your progress, settings and automatic Camena backups. This cannot be undone.'));
  button(area,local('Reiniciar Camena…','Reset Camena…'),null,()=>{
    if(p.closed||p.resetting)return;
    if(p.resetDialog)return;
    p.resetDialog=new ResetGame(p);p.resetDialog.open();
  }).classList.add('cmn-reset-danger','cmn-reset-start');
}
class ResetGame extends Modal{
  constructor(plugin){super(plugin.app);this.plugin=plugin;}
  onOpen(){
    const p=this.plugin,root=this.contentEl,word=resetWord();
    const title=local('¿Borrar todo y empezar de cero?','Delete everything and start over?');
    this.modalEl.setAttribute('aria-label',title);
    this.modalEl.setAttribute('role','alertdialog');
    root.lang=language;
    root.classList.add('cmn-reset-confirm');
    el(root,'h2','',title);
    el(root,'strong','',local('Camena quedará como recién instalada. Esta acción es irreversible.','Camena will return to a fresh installation. This action is irreversible.'));
    const list=el(root,'ul');
    for(const line of [
      local('Nombre, apariencia, proyecto, palabras pendientes, libros y regalías.','Name, appearance, project, extra words, books and royalties.'),
      local('Monedas, compras, inventario, favoritos, títulos, logros y premios.','Coins, purchases, inventory, favorites, titles, achievements and rewards.'),
      local('Sesión de escritura, Pomodoro y último informe.','Writing session, Pomodoro and last report.'),
      local('Estadísticas, rachas, sesiones de inspiración y hallazgos.','Statistics, streaks, inspiration sessions and findings.'),
      local('Desafíos diarios y semanales, reemplazos y recompensas pendientes.','Daily and weekly challenges, rerolls and pending rewards.'),
      local('Diario, cápsulas del tiempo, comentarios, rival, su biblioteca y toda la correspondencia.','Diary, time capsules, comments, rival, their library and all correspondence.'),
      local('Idioma, color de navegación, modo concentración y todos los ajustes.','Language, navigation color, focus mode and all settings.'),
      local('Copias automáticas de recuperación, migración y conflictos en la carpeta de Camena.','Automatic recovery, migration and conflict copies inside the Camena folder.')
    ])el(list,'li','',line);
    el(root,'p','',local('Tus notas y las copias externas no se borran. Si sincronizás la partida, el reinicio puede llegar a tus otros equipos.','Your notes and external copies stay intact. Sync may carry the reset to other devices.'));
    const label=el(root,'label','',local('Escribí '+word+' para confirmar.','Type '+word+' to confirm.'));
    const input=el(label,'input');input.type='text';input.autocomplete='off';input.spellcheck=false;
    const actions=el(root,'div','camena-actions');
    const cancel=button(actions,trUI('Cancelar'),null,()=>this.close());
    const confirm=button(actions,local('Borrar todo y reiniciar','Erase everything and reset'),null,async()=>{
      if(confirm.disabled||input.value!==word||p.closed||p.resetting)return;
      confirm.disabled=input.disabled=cancel.disabled=true;
      const result=await p.resetAll(input.value);
      this.close();
      if(result==='ok')new Notice(local('Camena se reinició. Ya podés empezar de cero.','Camena has been reset. You can start over.'));
      else if(result==='partial')new Notice(local('Partida reiniciada. Quedaron copias automáticas sin borrar. Revisá permisos y volvé a intentar.','Progress reset. Some automatic copies remain. Check permissions and try again.'),0);
      else if(!p.blocked)new Notice(local('No se pudo verificar el reinicio. Revisá los permisos y la partida antes de continuar.','Could not verify the reset. Check permissions and progress before continuing.'),0);
    });
    confirm.classList.add('cmn-reset-danger','cmn-reset-submit');confirm.disabled=true;
    input.oninput=()=>{confirm.disabled=input.value!==word;};
    cancel.focus();
  }
  onClose(){this.plugin.resetDialog=null;this.contentEl.replaceChildren();}
}
// Only local templates reach the journal. No editor content or document metadata.
const diaryKinds={
 memory:['Recuerdo','Memory'],
 rival:['Rivalidad','Rivalry'],
 hello:['Primer encuentro','First meeting'],
 book:['Publicación','Publication'],
 buy:['Compra','Purchase'],
 rank:['Ascenso','Promotion'],
 flow:['Inspiración','Inspiration'],
 quest:['Desafío','Challenge'],
 back:['Regreso','Return']
};
const diaryLines={
 rival:[
 ['Mi rival publicó otra obra. Me intriga cómo habrá resuelto el final.','My rival published a book. I wonder how they handled the ending.'],
 ['Vi un lomo nuevo en el estante de mi rival. Ya sé qué leer esta noche.','I spotted a new spine on my rival’s shelf. I know what I’m reading tonight.'],
 ['Llegó la noticia de una publicación. Quiero escribirle una nota de felicitación a mi rival.','News of a publication arrived. I want to send my rival a note of congratulations.']],
 hello:[
 ['¿Me hacés compañía? Cada palabra que escribís me ayuda a terminar mi obra.','Keep me company? Every word you write helps me finish my work.'],
 ['Te guardé un lugar en la mesa. ¿Empezamos con una línea?','I saved you a seat at the desk. Shall we start with one line?']],
 book:[
 ['Le puse el punto final. Ahora quiero ver cómo queda en el estante.','I put in the final period. Now I want to see it on the shelf.'],
 ['Terminé. Quería seguir corrigiendo, pero ya es hora de soltar estas páginas.','Done. I wanted to keep editing, but it’s time to let these pages go.'],
 ['Ya está en la biblioteca. Voy a dejarle un espacio al próximo.','It’s in the library. I’ll leave room for the next one.'],
 ['Me quedé mirando la última línea un rato. Qué lindo llegar hasta acá.','I lingered on the last line for a while. It feels good to get here.']],
 buy:[
 ['Me prometí que hoy solo iba a mirar. Bueno, ya es nuestro.','I promised myself I was only going to look. Well, it’s ours now.'],
 ['Al fin me decidí. Venía ahorrando para darme este gusto.','I finally made up my mind. I’d been saving for this little treat.'],
 ['Ya hice la compra. Ahora sí, vuelvo al manuscrito.','The shopping is done. Back to the manuscript.'],
 ['Voy a guardar el recibo entre las páginas de mi diario.','I’ll tuck the receipt between the pages of my diary.']],
 rank:[
 ['Ensayé mi nueva firma tres veces. Todavía me cuesta creer lo del ascenso.','I tried my new signature three times. I still can’t believe the promotion.'],
 ['Anoté mi nuevo título en el margen, bien chiquito. Después lo subrayé dos veces.','I wrote my new title in tiny letters in the margin. Then I underlined it twice.'],
 ['Hoy subí un peldaño. Me acordé de cuando me costaba empezar la primera página.','I moved up today. I remembered how hard it was to start the first page.']],
 flow:[
 ['Ya sé cómo seguir. Dejame anotar esto antes de que se me escape.','I know what comes next. Let me get it down before it slips away.'],
 ['Por fin encontré el ritmo de esta página.','I finally found the rhythm of this page.'],
 ['Hace un rato que no miro el reloj. Me gusta cuando pasa eso.','I haven’t looked at the clock in a while. I like it when that happens.'],
 ['Se me ocurrió una frase y ya tengo otra esperando turno.','I thought of a sentence and there’s another waiting its turn.']],
 quest:[
 ['Taché un desafío de la lista. Qué gusto me da esa rayita.','I crossed a challenge off the list. I love that little line.'],
 ['Un desafío cumplido. Me voy a estirar un poquito.','Challenge complete. I’m going to stretch a little.'],
 ['Guardé la lista. Hoy ya puedo marcar una meta como cumplida.','I put the list away. I can mark a goal as done today.'],
 ['¡Salió! Voy a marcar este desafío con mi mejor tinta.','We did it! I’ll check this challenge off in my best ink.']],
 back:[
 ['Dejé la cinta entre las páginas. Acá nos habíamos quedado.','I left the ribbon between the pages. This is where we stopped.'],
 ['Qué bueno volver a compartir la mesa.','It’s good to share the desk again.'],
 ['Hoy me dieron ganas de empezar por el medio. ¿Me acompañás?','Today I feel like starting in the middle. Join me?'],
 ['Abrí el cuaderno por donde lo dejamos. Tenemos tiempo.','I opened the notebook where we left off. We have time.']]
};
function diaryDay(d){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function readDiary(s,raw){
 if(!raw||raw.version<27)return;
 if(raw.accent!==undefined){
  if(typeof raw.accent!=='string'||!/^#[0-9a-f]{6}$/i.test(raw.accent))throw Error('Color inválido');
  s.accent=raw.accent;
 }
 if(raw.diary===undefined)return;
 if(!Array.isArray(raw.diary))throw Error('Diario inválido');
 const books=new Map(s.books.filter(b=>b.date).map(b=>[capsuleKey(b),b])),scenes=new Set();
 s.diary=raw.diary.map(x=>{
  if(!x||!Object.hasOwn(diaryKinds,x.kind)||typeof x.kind!=='string'||!valid(x.name,32)||!valid(x.text,500)||
   typeof x.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(x.at)||!Number.isFinite(Date.parse(x.at+'Z')))throw Error('Entrada inválida');
  const row={kind:x.kind,at:x.at,name:x.name,text:x.text};
  if(raw.version>=31&&x.scene!==undefined){
   const m=readScene(x.scene,books);
   if(x.kind!=='book'||scenes.has(m.key))throw Error('Cápsula duplicada');
   scenes.add(m.key);row.scene=m;
  }
  if(x.kind==='memory'){
   if(!scenes.has(x.memoryKey))throw Error('Recuerdo sin cápsula');
   row.memoryKey=x.memoryKey;
  }
  return row;
 });
}
function rememberLine(s,kind,date=new Date(),exact){
 const rows=s.diary||[],pool=(diaryLines[kind]||[]).map(pair=>local(...pair));
 const recent=new Set();
 for(let i=rows.length-1;i>=0&&recent.size<pool.length-1&&i>=rows.length-32;i--){
  if(rows[i].kind===kind&&pool.includes(rows[i].text))recent.add(rows[i].text);
 }
 const choices=pool.filter(t=>!recent.has(t));
 const text=exact??choices[Math.floor(Math.random()*choices.length)];
 const row={kind,at:diaryDay(date)+'T'+date.toTimeString().slice(0,8),name:s.name,text};
 s.diary=[...rows,row];return row;
}
function diaryMatches(x,kind,date,query){
 return (!kind||x.kind===kind)&&(!date||x.at.startsWith(date))&&(!query||shopText(x.name+' '+x.text).includes(shopText(query)));
}
function accentColor(hex,bg){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const lum=a=>a.reduce((v,c,i)=>v+[.2126,.7152,.0722][i]*(c<=10?c/3294.6:((c/255+.055)/1.055)**2.4),0);
 const base=lum(bg),end=base>.179?0:255;
 for(let i=0;i<=100;i++){
  const c=rgb.map(n=>Math.round(n+(end-n)*i/100)),l=lum(c);
  if((Math.max(base,l)+.05)/(Math.min(base,l)+.05)>=4.5)return '#'+c.map(n=>n.toString(16).padStart(2,'0')).join('');
 }
 return end?'#ffffff':'#000000';
}
function applyAccent(root,s){
 if(!root?.style)return;
 if(!s.accent){root.style.removeProperty('--camena-hue');return;}
 const doc=root.ownerDocument,probe=el(root,'span');
 probe.style.color='var(--background-primary)';probe.hidden=true;
 const rgb=doc.defaultView.getComputedStyle(probe).color.match(/[0-9.]+/g)?.slice(0,3).map(Number);
 probe.remove();
 root.style.setProperty('--camena-hue',accentColor(s.accent,rgb?.length===3?rgb:[32,32,32]));
}
// A publication's date and cover seed remain stable when other books are removed.
const capsuleKey=b=>b.date+'/'+b.seed;
function captureScene(s){
 const b=s.books.at(-1);
 return {key:capsuleKey(b),gear:{...displayGear(s)},spines:s.books.slice(-12).map(x=>x.seed),
  number:s.books.length+s.removed,total:s.record.words,rank:standing(s).title};
}
function readScene(m,books){
 const bad=()=>{throw Error('Cápsula inválida');};
 if(!m||!books.has(m.key)||!m.gear||!valid(m.rank,80)||!natural(m.number)||!m.number||
    !natural(m.total)||m.total<books.get(m.key).goal||!Array.isArray(m.spines)||m.spines.length>12||
    m.spines.at(-1)!==books.get(m.key).seed||m.spines.some(n=>!natural(n)||n>0xffffffff))bad();
 const gear={};
 for(const slot of Object.keys(catalog)){
  const id=m.gear[slot];
  if(items.get(id)?.slot!==slot&&!gifts.some(g=>g&&g[0]===id&&g[1]===slot))bad();
  gear[slot]=id;
 }
 return {key:m.key,gear,spines:[...m.spines],number:m.number,total:m.total,rank:m.rank};
}
function publicationLine(s){
 const n=s.books.length+s.removed,b=s.books.at(-1),total=s.record.words;
 if(n===1)return local('Mi primera obra. Dejé un espacio al lado para la que viene.','My first book. I left room beside it for the next one.');
 if(n===5||n===10||n%25===0)return local('Acabo de publicar mi obra número ','I just published book number ')+fmt(n)+local('. Hoy me quedé un rato mirando el estante.','. Today I lingered by the shelf.');
 const mark=[1000000,500000,250000,100000,50000,25000,10000,5000,1000].find(v=>total>=v&&total-b.goal<v);
 if(mark)return local('Con esta obra llegamos a las ','With this book we reached ')+fmt(mark)+local(' palabras publicadas. Quiero acordarme de este día.',' published words. I want to remember this day.');
}
function memoryAge(at,now){
 const date=at.slice(0,10),days=dayOf(civil(now))-Date.parse(date+'T00:00:00Z')/86400000;
 if(days===30||days===100)return local('Hace '+days+' días','Only '+days+' days ago');
 const years=now.getFullYear()-Number(date.slice(0,4));
 const lastDay=new Date(Date.UTC(now.getFullYear(),Number(date.slice(5,7)),0)).getUTCDate();
 if(years>0&&now.getMonth()+1===Number(date.slice(5,7))&&now.getDate()===Math.min(lastDay,Number(date.slice(8))))
  return years===1?local('Hace un año','One year ago'):local('Hace '+years+' años',years+' years ago');
 return '';
}
function dueMemory(s,now=new Date()){
 if(!s.diary?.length)return;
 const day=diaryDay(now);
 if(s.diary.some(x=>x.kind==='memory'&&x.at.startsWith(day)))return;
 // Prefer yearly anniversaries, then the oldest matching milestone. No backlog.
 let best;
 for(const row of s.diary){
  if(!row.scene)continue;
  const age=memoryAge(row.at,now);
  if(age&&(!best||row.at<best.row.at))best={row,age};
 }
 if(!best)return;
 const {row,age}=best,b=s.books.find(x=>capsuleKey(x)===row.scene.key);
 if(!b)return;
 const ending=s.record.words>row.scene.total?
  local(' Desde entonces publicamos ',' Since then we’ve published ')+fmt(s.record.words-row.scene.total)+local(' palabras más.',' more words.'):
  local(' Me gusta volver al escritorio de aquel día.',' I like revisiting the desk from that day.');
 return {key:row.scene.key,text:age+local(' publicamos «',' we published “')+b.title+local('».','”.')+ending};
}
function forgetScene(s,key){
 if(!s.diary?.some(x=>x.scene?.key===key))return false;
 s.diary=s.diary.filter(x=>x.scene?.key!==key&&x.memoryKey!==key);return true;
}
class TimeCapsules extends CamenaModal{
 constructor(plugin,key){super(plugin.app);this.plugin=plugin;this.key=key;}
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
 onOpen(){
  this.modalEl.classList.add('ct-window');this.contentEl.classList.add('ct-archive');
  this.build();
 }
 build(){
  const root=this.contentEl,p=this.plugin,s=p.state,L=local;
  root.replaceChildren();root.scrollTop=0;
  const rows=(s.diary||[]).filter(x=>x.scene).reverse();
  const books=new Map(s.books.map(b=>[capsuleKey(b),b]));
  const heading=el(root,'header','ct-heading');
  button(heading,L('Volver al diario','Back to diary'),'arrow-left',()=>p.openDiary());
  el(heading,'h2','',L('Cápsulas del tiempo','Time capsules'));
  if(!rows.length){
   el(root,'p','ct-empty',L('Tu próxima publicación guardará aquí el estudio y la apariencia de tu escriba. Las obras anteriores a la v0.18.0 no tienen una escena registrada.','Your next publication will capture your writer and studio here. Books published before v0.18.0 have no recorded scene.'));
   return;
  }
  const index=Math.max(0,rows.findIndex(x=>x.scene.key===this.key)),row=rows[index],m=row.scene,b=books.get(m.key);
  this.key=m.key;
  const nav=el(root,'div','ct-nav');
  const go=i=>{this.key=rows[i].scene.key;this.build();root.querySelector('.ct-nav select').focus();};
  button(nav,L('Más reciente','Newer'),'chevron-left',()=>go(index-1)).disabled=!index;
  const select=el(nav,'select');select.setAttribute('aria-label',L('Publicación','Publication'));
  rows.forEach((x,i)=>el(select,'option','',x.at.slice(0,10)+'  ·  '+books.get(x.scene.key).title).value=String(i));
  select.value=String(index);select.onchange=()=>go(+select.value);
  button(nav,L('Más antigua','Older'),'chevron-right',()=>go(index+1)).disabled=index===rows.length-1;
  const frame=el(root,'section','ct-frame'),canvas=el(frame,'div','camena-scene');
  canvas.setAttribute('role','img');
  const bar=el(frame,'div','ct-bar'),label=el(bar,'span'),switches=el(bar,'div');
  const choose=current=>{
   paint(canvas,current?displayGear(s):m.gear,current?s.books:m.spines.map(seed=>({seed})));
   const date=current?L('Hoy','Today'):dateLabel(Date.parse(row.at.slice(0,10)+'T00:00:00Z')/86400000,{day:'numeric',month:'long',year:'numeric'});
   label.textContent=date;canvas.setAttribute('aria-label',L('Estudio de ','Studio of ')+(current?s.name:row.name)+' · '+date);
   then.setAttribute('aria-pressed',String(!current));now.setAttribute('aria-pressed',String(current));
  };
  const then=button(switches,L('Al publicar','At publication'),null,()=>choose(false));
  const now=button(switches,L('Hoy','Today'),null,()=>choose(true));choose(false);
  const info=el(root,'div','ct-info');
  el(info,'small','',L('OBRA N.º ','BOOK NO. ')+fmt(m.number)+'  ·  '+fmt(b.goal)+L(' palabras',' words'));
  el(info,'h3','',b.title);
  el(info,'p','',row.text);
  el(info,'small','','— '+row.name+' · '+m.rank);
  for(const x of s.diary)if(x.memoryKey===m.key){
   const note=el(root,'article','ct-letter');
   el(note,'small','',x.at.slice(0,10)+'  ·  '+x.name);el(note,'p','',x.text);
  }
  const controls=el(root,'div','ct-manage');
  const remove=button(controls,L('Borrar esta cápsula','Delete this capsule'),null,()=>{
   controls.replaceChildren();
   el(controls,'p','',L('¿Borrar la escena y sus comentarios del diario? Conservás el libro, las regalías y el progreso. Esta acción es irreversible.','Delete this scene and its diary entries? You keep the book, royalties and progress. This cannot be undone.'));
   button(controls,L('Cancelar','Cancel'),null,()=>this.build()).focus();
   button(controls,L('Sí, borrar cápsula','Yes, delete capsule'),null,async()=>{
    if(p.closed||p.blocked||p.resetting||p.state!==s||!forgetScene(s,m.key))return;
    p.hideLine();this.build();root.querySelector('button')?.focus();await p.persist(true);
    if(p.failed||p.blocked)new Notice(L('No se pudo verificar el borrado.','Could not verify deletion.'),0);
   }).classList.add('mod-warning');
  });remove.classList.add('ct-remove');
 }
}

class Diary extends CamenaModal{
 constructor(p){super(p.app);this.plugin=p;}
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
 onOpen(){
  const p=this.plugin,s=p.state,L=local,r=this.contentEl;
  this.modalEl.classList.add('cd-window');r.classList.add('cd-diary');
  const head=el(r,'header');
  el(head,'small','',L('ARCHIVO DE COMENTARIOS','COMMENT ARCHIVE'));
  el(head,'h2','',L('Diario de ','Diary of ')+s.name);
  button(head,L('Cápsulas del tiempo','Time capsules'),null,()=>p.openCapsules()).classList.add('ct-link');
  const filters=el(r,'div','cd-filters');
  const input=(label,type)=>{
   const wrap=el(filters,'label','',label),field=el(wrap,type==='select'?'select':'input');
   if(type!=='select')field.type=type;
   return field;
  };
  const search=input(L('Buscar','Search'),'search'),kind=input(L('Acontecimiento','Event'),'select'),date=input(L('Fecha','Date'),'date');
  search.placeholder=L('Texto o firma','Text or signature');
  el(kind,'option','',L('Todos','All')).value='';
  el(kind,'option','',L('Cápsulas del tiempo','Time capsules')).value='capsules';
  for(const [k,pair] of Object.entries(diaryKinds))el(kind,'option','',L(...pair)).value=k;
  const controls=el(r,'div','cd-actions');
  const order=button(controls,'',null,()=>{recent=!recent;draw();});
  button(controls,L('Limpiar filtros','Clear filters'),null,()=>{search.value=kind.value=date.value='';draw();search.focus();});
  const entries=el(r,'div','cd-entries');
  const more=button(r,L('Mostrar más','Show more'),null,()=>{limit+=25;draw(false);});
  let recent=true,limit=25;
  function draw(reset=true){
   if(reset)limit=25;
   const label=recent?L('Más recientes primero','Newest first'):L('Más antiguas primero','Oldest first');
   order.textContent=order.title=label;order.setAttribute('aria-label',label);
   entries.replaceChildren();
   const titles=new Map(s.books.map(b=>[capsuleKey(b),b.title]));
   const list=(s.diary||[]).filter(x=>{
    const key=x.scene?.key||x.memoryKey;
    if(kind.value==='capsules'&&!key)return false;
    return diaryMatches(key?{...x,text:x.text+' '+titles.get(key)}:x,kind.value==='capsules'?'':kind.value,date.value,search.value.trim());
   });
   if(recent)list.reverse();
   let day='';
   for(const x of list.slice(0,limit)){
    if(day!==x.at.slice(0,10)){
     day=x.at.slice(0,10);
     el(entries,'h3','',new Date(day+'T12:00:00').toLocaleDateString(L('es-AR','en-US'),{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
    }
    const a=el(entries,'article'),meta=el(a,'div','cd-meta');
    el(meta,'time','',x.at.slice(11,16)).dateTime=x.at;
    el(meta,'b','',L(...diaryKinds[x.kind]));
    el(a,'p','',x.text);el(a,'small','','— '+x.name);
    const key=x.scene?.key||x.memoryKey;
    if(key)button(a,L('Ver cápsula · ','View capsule · ')+titles.get(key),null,()=>p.openCapsules(key)).classList.add('ct-link');
   }
   more.hidden=list.length<=limit;
   if(!list.length)el(entries,'p','cd-empty',s.diary?.length?L('No hay coincidencias. Probá con otra fecha o palabra.','No matches. Try a different date or word.'):L('Las próximas palabras de tu escriba se guardarán acá, incluso con las estadísticas en pausa.','Your writer’s next comments will appear here, even with statistics paused.'));
  }
  search.oninput=kind.onchange=date.onchange=()=>draw();draw();
  const manage=el(r,'details','cd-manage');el(manage,'summary','',L('Privacidad y borrado','Privacy and deletion'));
  el(manage,'p','',L('Las frases, firmas y fechas locales se guardan en data.json en la carpeta del plugin. Las copias externas o sincronizadas pueden conservarlas. No se incluyen notas, rutas ni pulsaciones.','Comments, signatures and local dates are stored in data.json in the plugin folder. External or synced backups may retain them. No notes, paths or keystrokes are included.'));
  el(manage,'p','',L('Las cápsulas guardan referencias a la apariencia, el mobiliario y los lomos del estante. Al borrar el diario se eliminan también todas las cápsulas.','Capsules store appearance, furniture and book spine references. Clearing the diary also removes all capsules.'));
  const warn=el(manage,'div');warn.hidden=true;
  const clear=button(manage,L('Borrar diario','Clear diary'),null,()=>{clear.hidden=true;warn.hidden=false;cancel.focus();});
  clear.classList.add('mod-warning');clear.disabled=!s.diary?.length;
  el(warn,'p','',L('¿Borrar todas las cápsulas y comentarios, incluso los ocultos por filtros? Es irreversible. Tu carrera y estadísticas se conservan.','Delete all capsules and comments, including filtered ones? This is permanent. Career and statistics are kept.'));
  const cancel=button(warn,L('Cancelar','Cancel'),null,()=>{warn.hidden=true;clear.hidden=false;clear.focus();});
  const confirm=button(warn,L('Sí, borrar todo el diario','Yes, clear the entire diary'),null,async()=>{
   if(p.closed||p.blocked||p.resetting||p.state!==s)return;
   p.settle();s.diary=[];p.hideLine();warn.hidden=true;clear.hidden=false;clear.disabled=true;draw();
   await p.persist(true);
   if(p.failed||p.blocked)new Notice(L('No se pudo verificar el borrado.','Could not verify deletion.'),0);
  });confirm.classList.add('mod-warning');
 }
}

// Rivalry is opt-in. A local calendar watermark consumes an absence once.
const rivalVoices=[['Metódica','Methodical'],['Soñadora','Dreamy'],['Audaz','Bold']];
const rivalStudios=['fireside','potions','abbey','orbit'];
const rivalAppearances=[['waves','copperHair'],['wolf','ravenHair'],['short','hazelHair'],['braids','wineHair'],['curls','honeyHair'],['lob','naturalHair']];
const rivalMoods=[['Primer día','First day'],['Bloqueo','Writer’s block'],['Borrador','Drafting'],['Buen ritmo','Steady pace'],['Inspiración','Inspired']];
const rivalGoals=[500,1000,1500,2500,4000,6000,8500,12000];
const rivalGoal=r=>rivalGoals[Math.min(r.books.length,rivalGoals.length-1)];
const rivalTotal=r=>r.published+r.words;
function rivalTitle(r){
 const i=r.books.length,entry=literaryTitles[(r.seed+i)%literaryTitles.length];
 return local(...entry.pair)+(i>=literaryTitles.length?' · '+(1+Math.floor(i/literaryTitles.length)):'');
}
function newRival(settings,day=questDay(),seed=Math.floor(Math.random()*1000000)){
 const r={...settings,enabled:true,day,seed,turn:0,mood:0,last:0,own:0,published:0,words:0,books:[],letters:[]};
 r.title=rivalTitle(r);return r;
}
function readRival(r){
 const bad=()=>{throw Error('Rivalidad inválida');};
 if(!r||!valid(r.name,32)||!valid(r.title,150)||typeof r.enabled!=='boolean'||!['F','M'].includes(r.gender)||
 !rivalStudios.includes(r.style)||![200,450,800].includes(r.pace)||![1,3,7].includes(r.cap)||
 !['day','seed','turn','mood','last','own','published','words','voice','look'].every(k=>natural(r[k]))||
 !rivalVoices[r.voice]||!rivalAppearances[r.look]||!rivalMoods[r.mood]||r.day>2900000||r.seed>=1000000||
 !Array.isArray(r.books)||!Array.isArray(r.letters)||r.words>=rivalGoal(r))bad();
 let sum=0,day=-1;
 const books=r.books.map((b,i)=>{
  if(!b||!valid(b.title,150)||!natural(b.day)||b.day<day||b.day>r.day||b.goal!==rivalGoals[Math.min(i,rivalGoals.length-1)])bad();
  day=b.day;sum+=b.goal;return {title:b.title,goal:b.goal,day,seed:seedFor(i)};
 });
 if(sum!==r.published)bad();
 day=-1;
 const letters=r.letters.map(x=>{
  if(!x||!natural(x.day)||x.day<=day||x.day>r.day||!['from','to','text','reply'].every(k=>valid(x[k],500)))bad();
  day=x.day;return {day,from:x.from,to:x.to,text:x.text,reply:x.reply};
 });
 return {...r,books,letters};
}
function progressRival(s,today=questDay()){
 const old=s.rival;
 if(!old?.enabled||today<=old.day)return false;
 const r={...old,day:today},days=Math.min(today-old.day,r.cap);
 for(let d=today-days+1;d<=today;d++){
  const n=++r.turn;
  let v=(r.seed+Math.imul(n,2654435761))>>>0;
  v=Math.imul(v^(v>>>16),2246822507)>>>0;
  const roll=(v^(v>>>13))>>>0;
  const [low,mid,high]=[[7,25,88],[16,41,76],[13,31,69]][r.voice];
  const k=roll%100;
  r.mood=k<low&&r.mood!==1?1:k<mid?2:k<high?3:4;
  r.last=Math.round(r.pace*[0,0,.55,1,1.55][r.mood]*(.85+(roll%31)/100));
  r.words+=r.last;
  while(r.words>=rivalGoal(r)){
   const goal=rivalGoal(r);
   r.words-=goal;r.published+=goal;
   r.books=[...r.books,{title:r.title,goal,day:d,seed:seedFor(r.books.length)}];
   r.title=rivalTitle(r);
  }
 }
 s.rival=r;
 if(r.books.length>old.books.length)rememberLine(s,'rival');
 return true;
}
function rivalScene(r){
 const gear=wardrobe(null).gear;
 [gear.hair,gear.dye]=rivalAppearances[r.look];gear.gender=r.gender;
 const [, ...ids]=looks[r.style];
 const room=ids.find(id=>items.get(id).slot==='room');
 const order=['decor','tool','desk','chair','outfit','plant','light','room','eyes','pet','wall','sill','floor','bg','ink'];
 ids.sort((a,b)=>order.indexOf(items.get(a).slot)-order.indexOf(items.get(b).slot));
 const unlocked=Math.min(ids.length,Math.floor(Math.sqrt(r.published/500)*1.4));
 for(const key of ids.slice(0,unlocked))gear[items.get(key).slot]=key;
 if(gear.room===room)gear.bookcase=roomShelf[room];
 const rank=ranks.reduce((i,row,k)=>r.published>=row[4]?k:i,0);
 let next=0;
 if(unlocked<ids.length){
  next=r.published;
  for(let i=r.books.length;Math.floor(Math.sqrt(next/500)*1.4)<=unlocked;i++)next+=rivalGoals[Math.min(i,rivalGoals.length-1)];
 }
 return {gear,rank,unlocked,next};
}
const rivalReplies=[
 [['Dejo una frase a medias. Así sé por dónde seguir mañana.','I leave a sentence unfinished so I know where to start tomorrow.'],['A veces empiezo por el sonido de una palabra. El resto llega después.','Sometimes I start with the sound of a word. The rest comes later.'],['Escribo el final primero. Después averiguo cómo llegué ahí.','I write the ending first. Then I work out how I got there.']],
 [['Leo en voz alta y marco dónde me quedo sin aire.','I read aloud and mark where I run out of breath.'],['Dejo dormir las páginas una noche. A la mañana suenan distinto.','I let the pages sleep overnight. They sound different in the morning.'],['Pruebo a quitar la primera página entera. A veces la historia empieza en la segunda.','I try cutting the whole first page. Sometimes the story starts on page two.']],
 [['Hoy voy a ordenar mis apuntes. Te dejo el lugar junto a la ventana.','I’m sorting my notes today. The window seat is yours.'],['Voy a dar una vuelta. Tal vez vuelva con el nombre que me falta.','I’m going for a walk. I might come back with the name I need.'],['Hoy cambio de escenario. Quiero ver qué pasa si todo ocurre en un tren.','I’m changing the setting today. What if it all happens on a train?']]
];
const rivalFollowups=[
 [['Hoy hice un esquema con tres escenas. La segunda sigue vacía.','I sketched three scenes today. The second one is still blank.'],['Empiezo con una imagen. Esta vez fue una casa llena de arena.','I start with an image. This time it was a house full of sand.'],['Hoy abrí con una discusión. Aún no sé quién tiene razón.','Today I opened with an argument. I still don’t know who is right.']],
 [['Reviso una cosa por vez. Hoy les toca a los diálogos.','One thing at a time. Today it’s dialogue.'],['Busco la frase que todavía me sorprende y vuelvo a empezar desde ahí.','I look for the line that still surprises me and start again there.'],['Cambio el punto de vista y veo qué secretos se escapan.','I switch viewpoints and see which secrets slip out.']],
 [['Quiero poner en orden las fechas de la historia.','I want to sort out the timeline.'],['Voy a dibujar el lugar donde transcurre el último capítulo.','I’ll draw the setting of the last chapter.'],['Quiero llevar a mi protagonista al lugar que más teme.','I want to take my protagonist to the place they fear most.']]
];
const rivalNotes=[
 ['¿Cómo empezás una página nueva?','How do you start a new page?'],
 ['¿Qué hacés al revisar un borrador?','How do you revise a draft?'],
 ['¿Qué planes tenés para hoy?','What are your plans today?']
];
function sendRivalLetter(s,i,now=new Date()){
 const r=s.rival,day=dayOf(civil(now));
 if(!r?.enabled||day!==r.day||r.letters.at(-1)?.day>=day||!Number.isInteger(i)||!rivalNotes[i])return false;
 const text=local(...rivalNotes[i]),last=r.letters.slice().reverse().find(x=>x.text===text);
 const first=local(...rivalReplies[i][r.voice]);
 const x={day,from:s.name,to:r.name,text,reply:last?.reply===first?local(...rivalFollowups[i][r.voice]):first};
 s.rival={...r,letters:[...r.letters,x]};
 rememberLine(s,'rival',now,x.text);return true;
}
class Rivalry extends CamenaModal{
 constructor(p){super(p.app);this.plugin=p;this.tab=0;}
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
 onOpen(){this.modalEl.classList.add('cr-window');this.contentEl.classList.add('cr-view');this.build();}
 build(){
  const p=this.plugin,s=p.state,L=local,root=this.contentEl;
  if(progressRival(s))p.persist();
  const r=s.rival;
  root.replaceChildren();root.scrollTop=0;
  const head=el(root,'header','cr-head');el(head,'h2','',L('Rivalidad literaria','Literary rivalry'));
  el(head,'small','',r&&!r.enabled?L('En pausa','Paused'):L('Simulación local','Local simulation'));
  const nav=el(root,'nav','cr-tabs');nav.setAttribute('aria-label',L('Rivalidad','Rivalry'));
  if(r)[L('Estudio','Studio'),L('Biblioteca','Library'),L('Cartas','Letters'),L('Preferencias','Preferences')].forEach((title,i)=>{
   const b=button(nav,title,null,()=>{this.tab=i;this.build();root.querySelector('.cr-tabs [aria-pressed=true]').focus();});
   b.setAttribute('aria-pressed',String(i===this.tab));
  });
  const scene=(parent,x)=>{
   const {gear}=rivalScene(x),canvas=el(parent,'div','camena-scene');
   paint(canvas,gear,x.books);
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',L('Estudio de ','Studio of ')+x.name);
  };
  if(!r||this.tab===3){
   const initial=r||{name:'Ariel',style:'fireside',voice:0,look:0,gender:'F',pace:450,cap:3};
   const grid=el(root,'div','cr-grid'),side=el(grid,'div'),preview=el(side,'div');
   el(side,'p','cr-hint',L('Tu rival empieza desde cero. Publicar le permite mejorar su estudio. La comparación solo incluye palabras escritas durante la rivalidad activa. No hay premios ni penalizaciones.','Your rival starts from scratch. Publishing improves their studio. The comparison only counts words written during active rivalry. No rewards or penalties.'));
   const form=el(grid,'form','cr-form');
   const name=el(el(form,'label','',L('Nombre','Name')),'input');name.maxLength=32;name.required=true;name.value=initial.name;
   const choose=(label,rows,val)=>{
    const field=el(el(form,'label','',label),'select');
    for(const [key,title] of rows)el(field,'option','',title).value=key;
    field.value=String(val);return field;
   };
   const gender=choose(L('Género','Gender'),[['F',L('Femenino','Female')],['M',L('Masculino','Male')]],initial.gender);
   const look=choose(L('Peinado y color','Hair and color'),rivalAppearances.map(([h,d],i)=>[i,trUI(items.get(h).label)+' · '+trUI(items.get(d).label)]),initial.look);
   const style=choose(L('Estudio al que aspira','Studio goal'),rivalStudios.map(id=>[id,trUI(looks[id][0])]),initial.style);
   const voice=choose(L('Personalidad','Personality'),rivalVoices.map((v,i)=>[i,L(...v)]),initial.voice);
   const pace=choose(L('Ritmo de referencia','Target pace'),[200,450,800].map(n=>[n,n+L(' palabras/día',' words/day')]),initial.pace);
   const cap=choose(L('Avance máximo por ausencia','Maximum catch-up'),[1,3,7].map(n=>[n,n+L(n===1?' día':' días',n===1?' day':' days')]),initial.cap);
   const values=()=>({name:name.value.trim(),gender:gender.value,look:+look.value,style:style.value,voice:+voice.value,pace:+pace.value,cap:+cap.value});
   const update=()=>{preview.replaceChildren();scene(preview,{books:[],published:0,...r,...values()});};
   form.onchange=update;update();
   const save=el(form,'button','mod-cta',r?L('Guardar preferencias','Save preferences'):L('Iniciar rivalidad','Start rivalry'));save.type='submit';
   form.onsubmit=e=>{
    e.preventDefault();if(!values().name){name.focus();return;}
    progressRival(s);s.rival=r?{...s.rival,...values()}:newRival(values());
    p.persist();this.tab=0;this.build();
   };
   if(r)button(form,r.enabled?L('Pausar rivalidad','Pause rivalry'):L('Reanudar rivalidad','Resume rivalry'),null,()=>{
    progressRival(s);s.rival={...s.rival,enabled:!r.enabled,day:Math.max(questDay(),s.rival.day)};
    p.persist();this.tab=0;this.build();
   });
   return;
  }
  if(this.tab===0){
   const grid=el(root,'div','cr-grid'),left=el(grid,'div'),right=el(grid,'div','cr-project');
   const {rank,next}=rivalScene(r);
   scene(left,r);
   el(left,'h3','',r.name+' · '+rankName(rank,r.gender));
   el(left,'p','cr-hint',L(...rivalVoices[r.voice])+' · '+trUI(looks[r.style][0]));
   el(right,'small','',L('MANUSCRITO','MANUSCRIPT'));
   el(right,'h3','',r.title);
   el(right,'strong','',fmt(r.words)+' / '+fmt(rivalGoal(r))+L(' palabras',' words'));
   const meter=el(right,'progress');meter.max=rivalGoal(r);meter.value=r.words;meter.setAttribute('aria-label',r.title);
   el(right,'p','',fmt(r.books.length)+L(' obras · ',' books · ')+fmt(r.published)+L(' palabras publicadas',' published words'));
   if(next)el(right,'small','',L('Próxima mejora al publicar ','Next upgrade at ')+fmt(next)+L(' palabras en total.',' total published words.'));
   const box=el(root,'section','cr-box');
   el(box,'h3','',L('Desde el inicio de la rivalidad','Since rivalry began'));
   const max=Math.max(1,r.own,rivalTotal(r));
   statBar(box,s.name+L(' · vos',' · you'),r.own,max,fmt(r.own));
   statBar(box,r.name,rivalTotal(r),max,fmt(rivalTotal(r)));
   el(box,'p','cr-hint',L('Palabras durante períodos activos. Tu progreso y tus monedas no dependen del resultado.','Words during active periods. The result never affects your progress or coins.'));
   el(root,'p','cr-hint',r.enabled?(r.turn?L('Última jornada','Last day')+' · '+L(...rivalMoods[r.mood])+' · +'+fmt(r.last)+L(' palabras',' words'):L('La primera jornada se completa mañana.','The first day finishes tomorrow.'))+' · '+L('Máximo por ausencia','Catch-up limit')+' '+r.cap+L(r.cap===1?' día':' días',r.cap===1?' day':' days'):L('La comparación está en pausa. Podés reanudarla en Preferencias.','Paused. Resume in Preferences.'));
  }else if(this.tab===1){
   const grid=el(root,'div','cr-books');
   if(!r.books.length)el(root,'p','cr-hint',L('La primera obra aparecerá acá cuando se publique.','The first book will appear here once published.'));
   const load=button(root,L('Mostrar más','Show more'),null,()=>draw());
   let i=r.books.length;
   function draw(){
    const stop=Math.max(0,i-12);
    while(i>stop){
     const b=r.books[--i],card=el(grid,'article');
     jacket(card,b,i);el(card,'strong','',b.title);el(card,'small','',fmt(b.goal)+L(' palabras',' words'));
     el(card,'small','',dateLabel(b.day,{day:'numeric',month:'short',year:'numeric'}));
    }
    load.hidden=!i;
   }
   draw();
  }else{
   el(root,'p','cr-hint',L('Una carta por día entre personajes. Se responde en este equipo. Las preguntas de tu escriba quedan en el diario.','One letter a day between characters. Replies are local. Your writer’s questions appear in the diary.'));
   if(r.enabled&&questDay()===r.day&&r.letters.at(-1)?.day!==r.day){
    const buttons=el(root,'div','cr-prompts');
    rivalNotes.forEach((q,i)=>button(buttons,L(...q),null,()=>{if(sendRivalLetter(s,i)){p.persist();this.build();}}));
   }
   for(const x of r.letters.slice().reverse()){
    const letter=el(root,'article','cr-letter');
    el(letter,'small','',dateLabel(x.day,{day:'numeric',month:'long',year:'numeric'}));
    el(letter,'p','',x.from+' · '+x.text);el(letter,'p','',x.to+' · '+x.reply);
   }
  }
 }
}

// Writing sessions use numeric credits only. The running clock lives in memory.
const sprintModes={
 words:['Palabras','Words'],time:['Tiempo','Time'],both:['Palabras con plazo','Timed words'],
 free:['Libre','Free'],pomo:['Pomodoro','Pomodoro']
};
const sprintTimed=x=>['time','both','pomo'].includes(x.mode);
const sprintTarget=x=>x.mode==='words'||x.mode==='both';
const sprintLimit=x=>(x.breaking?x.rest:x.minutes)*60000;
function readSprint(x){
 const range=(n,max)=>natural(n)&&n>=1&&n<=max;
 if(!x||typeof x.mode!=='string'||!Object.hasOwn(sprintModes,x.mode)||!range(x.target,9999999)||!range(x.minutes,720)||
 !range(x.rest,120)||!range(x.rounds,24)||!range(x.round,x.rounds)||
 !['words','elapsed','active','phase','breaks','peak'].every(k=>natural(x[k]))||x.active>x.elapsed||x.peak>5||
 typeof x.breaking!=='boolean'||!['','manual','goal','timeout'].includes(x.done)||
 (x.mode!=='pomo'&&(x.round!==1||x.breaking||x.breaks))||(x.breaking&&x.round>=x.rounds)||
 (sprintTimed(x)&&(x.phase>sprintLimit(x)||(!x.done&&x.phase===sprintLimit(x))))||
 (x.mode==='pomo'?x.elapsed!==(x.round-1)*x.minutes*60000+(x.breaking?x.minutes*60000:x.phase):x.elapsed!==x.phase))throw Error('Sesión inválida');
 const {mode,target,minutes,rest,rounds,round,words,elapsed,active,phase,breaks,peak,breaking,done}=x;
 return {mode,target,minutes,rest,rounds,round,words,elapsed,active,phase,breaks,peak,breaking,done};
}
function newSprint(mode,options={}){
 return readSprint({mode,target:500,minutes:25,rest:5,rounds:4,...options,round:1,words:0,elapsed:0,active:0,phase:0,breaks:0,peak:0,breaking:false,done:''});
}
function nextSprintPhase(x){
 if(x.breaking){x.breaking=false;x.phase=0;x.round++;return;}
 if(x.mode==='pomo'&&x.round<x.rounds){x.breaking=true;x.phase=0;return;}
 x.done=x.mode==='both'?'timeout':'goal';
}
function stepSprint(x,ms,active){
 while(ms>0&&!x.done){
  const step=sprintTimed(x)?Math.min(ms,sprintLimit(x)-x.phase):ms;
  if(x.breaking)x.breaks+=step;
  else{x.elapsed+=step;x.active+=Math.min(active,step);}
  active=Math.max(0,active-step);x.phase+=step;ms-=step;
  if(sprintTimed(x)&&x.phase===sprintLimit(x))nextSprintPhase(x);
 }
}
function sprintReadout(x){
 const L=local,clock=sprintTimed(x)?flowClock(Math.ceil((sprintLimit(x)-x.phase)/1000)*1000):flowClock(x.elapsed);
 if(x.done)return L('Ver informe','View report')+' · '+fmt(x.words)+L(' palabras',' words');
 const words=fmt(x.words)+(sprintTarget(x)?' / '+fmt(x.target):'')+L(' pal.',' words');
 return x.mode==='pomo'?(x.breaking?L('Descanso','Break'):L('Bloque','Block'))+' '+x.round+'/'+x.rounds+' · '+clock:words+' · '+clock;
}
function sprintRatio(x){
 if(sprintTarget(x))return x.words/x.target;
 if(x.mode==='free')return null;
 return x.elapsed/(x.minutes*60000*(x.mode==='pomo'?x.rounds:1));
}
class WritingSession extends CamenaModal{
 constructor(p){super(p.app);this.plugin=p;this.mode='words';}
 onClose(){this.returnFocus();this.contentEl.replaceChildren();}
 onOpen(){this.modalEl.classList.add('cw-window');this.contentEl.classList.add('cw-view');this.build();}
 build(){
  const p=this.plugin,x=p.state.sprint,L=local,r=this.contentEl;
  r.replaceChildren();r.scrollTop=0;this.update=null;
  const head=el(r,'header','cw-head');
  el(head,'small','','CAMENA  /  '+L('ESCRITURA','WRITING'));
  el(head,'h2','',x?.done?L('Informe de sesión','Session report'):L('Sesión de escritura','Writing session'));
  if(!x||this.configuring){
   if(this.configuring)head.querySelector('h2').textContent=L('Sesión de escritura','Writing session');
   const nav=el(r,'div','cw-modes');
   const form=el(r,'form','cw-form'),description=el(form,'p','cw-note');
   const number=(key,title,value,max)=>{
    const wrap=el(form,'label','',title),input=el(wrap,'input');
    input.type='number';input.name=key;input.required=true;input.value=value;input.min='1';input.step='1';input.max=max;
    return input;
   };
   const target=number('target',L('Meta de palabras','Word goal'),500,9999999);
   const minutes=number('minutes',L('Minutos de escritura','Writing minutes'),25,720);
   const rest=number('rest',L('Descanso en minutos','Break in minutes'),5,120);
   const rounds=number('rounds',L('Bloques de escritura','Writing blocks'),4,24);
   if(x)for(const input of [target,minutes,rest,rounds])input.value=x[input.name];
   const plan=el(form,'div','cw-plan');
   const summary=()=>{
    if(this.mode==='pomo')plan.textContent=fmt(+minutes.value*+rounds.value)+L(' min de escritura · ',' min writing · ')+fmt(+rest.value*Math.max(0,+rounds.value-1))+L(' min de descanso',' min of breaks');
    else plan.textContent=L('La meta de tu obra no cambia.','Your manuscript goal stays the same.');
   };
   form.oninput=summary;
   function show(input,on){input.disabled=input.parentElement.hidden=!on;}
   const choose=mode=>{
    this.mode=mode;const v={mode};
    for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    show(target,sprintTarget(v));show(minutes,sprintTimed(v));show(rest,mode==='pomo');show(rounds,mode==='pomo');
    description.textContent=({
     words:L('Escribí a tu ritmo hasta alcanzar la meta.','Write at your own pace until you reach your goal.'),
     time:L('El temporizador sigue mientras pensás. Podés pausarlo cuando quieras.','The timer keeps running while you think. Pause it whenever you like.'),
     both:L('La sesión termina al alcanzar la meta o cuando se agota el tiempo.','Finish at the word goal or when time runs out.'),
     free:L('Usá el cronómetro sin plazo ni meta. Finalizá cuando quieras.','Use the stopwatch without a deadline or target. Finish whenever you like.'),
     pomo:L('Alterná escritura y descanso automáticamente. El último bloque termina sin descanso.','Alternate writing and breaks automatically. No break follows the final block.')
    })[mode];summary();
   };
   for(const [key,pair] of Object.entries(sprintModes))button(nav,L(...pair),null,()=>choose(key)).dataset.mode=key;
   choose(this.mode);
   const start=el(form,'button','mod-cta',L('Iniciar sesión','Start session'));start.type='submit';
   if(x)button(form,L('Volver al informe','Back to report'),null,()=>{this.configuring=false;this.build();});
   el(r,'p','cw-note',L('Se guarda solo la sesión actual o el último informe, incluso con el historial en pausa. Podés borrarlo al terminar.','Only the current session or latest report is saved, even with history paused. You can clear it when finished.'));
   form.onsubmit=e=>{
    e.preventDefault();if(p.closed||p.resetting||p.state.sprint!==x||x&&!x.done)return;
    p.flushWords();const opts={};
    for(const input of [target,minutes,rest,rounds])if(!input.disabled)opts[input.name]=+input.value;
    p.state.sprint=newSprint(this.mode,opts);p.runSprint();p.persist();this.close();
   };
   return;
  }
  const status=el(r,'section','cw-status'),label=el(status,'span'),main=el(status,'strong');
  const bar=el(status,'progress');bar.max=1;bar.setAttribute('aria-label',L('Progreso de sesión','Session progress'));
  const caption=el(status,'small');
  const detail=el(r,'dl','cw-detail');
  const row=title=>{const box=el(detail,'div');el(box,'dt','',title);return el(box,'dd');};
  const count=row(x.done?L('Tiempo sin actividad','Inactive time'):L('Palabras','Words')),time=row(L('Duración de escritura','Writing duration')),active=row(L('Tiempo activo','Active time')),speed=row(L('Palabras por minuto','Words per minute')),peak=row(L('Inspiración máxima','Peak inspiration'));
  const breaks=x.mode==='pomo'?row(L('Descansos','Breaks')):null;
  const actions=el(r,'div','cw-actions');
  const action=(title,fn)=>button(actions,title,null,fn);
  if(x.done){
   const clear=()=>{delete p.state.sprint;p.renderSprint();p.persist(true);};
   action(L('Borrar informe','Clear report'),()=>{clear();this.close();});
   action(L('Nueva sesión','New session'),()=>{this.mode=x.mode;this.configuring=true;this.build();}).classList.add('mod-cta');
  }else{
   action(p.sprintClock?L('Pausar','Pause'):L('Reanudar','Resume'),()=>{
    p.flushWords();if(p.sprintClock)p.pauseSprint();else p.runSprint();p.persist();this.build();
   }).classList.add('mod-cta');
   if(x.breaking)action(L('Saltar descanso','Skip break'),()=>{
    p.flushWords();p.syncSprint();if(x.breaking&&!x.done)nextSprintPhase(x);p.renderSprint();p.persist();this.build();
   });
   action(L('Finalizar','Finish'),()=>{
    p.flushWords();p.pauseSprint();if(!x.done)x.done='manual';p.renderSprint();p.persist();this.build();
   });
  }
  el(r,'p','cw-note',L('La velocidad usa los minutos de escritura, incluidas las pausas para pensar. Las pausas manuales y los descansos quedan fuera. Las palabras que escribas en ellos siguen contando para tu obra.','Speed includes thinking time but excludes manual pauses and breaks. Words written during either still count toward your manuscript.'));
  const phase=x.breaking,done=x.done,running=!!p.sprintClock;
  this.update=()=>{
   if(x!==p.state.sprint||!r.isConnected)return;
   if(phase!==x.breaking||done!==x.done||running!==!!p.sprintClock){this.build();return;}
   const ratio=sprintRatio(x);
   label.textContent=L(...sprintModes[x.mode])+' · '+(x.done?x.done==='goal'?L('Objetivo cumplido','Goal reached'):x.done==='timeout'?L('Tiempo agotado','Time ran out'):L('Finalizada','Finished'):!running?L('En pausa','Paused'):x.breaking?L('Descanso','Break'):L('En curso','Running'));
   main.textContent=x.done?fmt(x.words)+L(' palabras',' words'):sprintReadout(x);
   bar.hidden=ratio===null;bar.value=Math.min(1,ratio||0);
   caption.textContent=(ratio===null?L('Cronómetro libre','Stopwatch'):decimal.format(100*ratio)+' %'+(sprintTarget(x)?L(' de ',' of ')+fmt(x.target)+L(' palabras',' words'):''))+(x.mode==='pomo'?' · '+L('Bloque ','Block ')+x.round+' / '+x.rounds:'');
   count.textContent=x.done?flowClock(x.elapsed-x.active):fmt(x.words);time.textContent=flowClock(x.elapsed);active.textContent=flowClock(x.active);
   peak.textContent=x.words||x.active?flowName(x.peak):'—';speed.textContent=pace(x.words,x.elapsed);
   if(breaks)breaks.textContent=flowClock(x.breaks);
  };
  this.update();
 }
}

const focusDefaults={enabled:false,counter:'auto',opacity:85};
function readFocusMode(value){
 if(!value||typeof value.enabled!=='boolean'||!['auto','project','off'].includes(value.counter)||
    !Number.isInteger(value.opacity)||value.opacity<25||value.opacity>100)throw Error('Modo concentración inválido');
 return {enabled:value.enabled,counter:value.counter,opacity:value.opacity};
}
const concentrating=s=>!!s.focusMode?.enabled;
const panelMini=s=>s.mini&&!concentrating(s);
function focusText(s,running){
 const mode=s.focusMode;
 if(!mode?.enabled||mode.counter==='off')return '';
 const x=s.sprint;
 if(mode.counter==='auto'&&x&&!x.done){
  const prefix=running?'':local('Pausa · ','Paused · ');
  const extra=x.mode==='pomo'&&!x.breaking?' · '+fmt(x.words)+local(' pal.',' words'):'';
  return prefix+sprintReadout(x)+extra;
 }
 return fmt(s.words)+' / '+fmt(s.goal)+local(' palabras',' words');
}
class Options extends CamenaModal {
  constructor(plugin) {super(plugin.app); this.plugin=plugin;}
  onOpen() {
    const p=this.plugin, s=p.state, root=this.contentEl;
    root.replaceChildren();
    el(root,'h2','',trUI('Camena · Proyecto y ajustes'));
    const form=el(root,'form','camena-form');
    function field(label,value,max,type='text',options) {
      const wrap=el(form,'label','',label);
      const input=el(wrap,options?'select':'input');
      if(options) for(const [key,title] of Object.entries(options)) el(input,'option','',trUI(title)).value=key;
      else { input.type=type; input.required=true;
        if(type==='number'){input.min='1';input.max=String(max);input.step='1';}
        else input.maxLength=max;
      }
      input.value=String(value);
      return input;
    }
    const name=field(trUI('Nombre del personaje'),s.name,32);
    const title=field(trUI('Título de la obra'),s.title,90);
    const goal=field(trUI('Meta de palabras'),s.goal,9999999,'number');
    title.disabled=goal.disabled=s.words===s.goal;
    const preview=el(form,'div','cmn-reward');
    goal.oninput=()=>{preview.textContent=goal.disabled?trUI('Obra terminada · Elegí otra en Proyectos'):goal.validity.valid?trUI('Al publicar · ')+previewReward(+goal.value,s.shortWords):'';};
    goal.oninput();
    const corner=field(trUI('Esquina'),s.corner,0,'',corners);
    const size=field(trUI('Tamaño del panel'),s.size,0,'',sizes);
    const lang=field(language==='es'?'Idioma / Language':'Language / Idioma',s.language,0,'',{es:'Español',en:'English'});
    const palette=el(form,'div','cd-palette'),color=el(el(palette,'label','',local('Color de navegación','Navigation color')),'input');
    color.type='color';color.value=s.accent||'#73c9ba';
    let picked=s.accent;
    const sample=el(palette,'span','cd-preview',local('Opción activa','Active option'));
    color.oninput=()=>{picked=color.value;applyAccent(root,{accent:picked});};
    button(palette,local('Predeterminado','Default'),null,()=>{picked=undefined;color.value='#73c9ba';applyAccent(root,{});});
    el(palette,'small','',local('El tono se ajusta al fondo para mantener el contraste.','The shade adapts to the background for contrast.'));
    const pref=s.focusMode||focusDefaults;
    const quiet=el(form,'fieldset','c17-options');
    el(quiet,'legend','',local('Modo concentración','Focus mode'));
    const enable=el(el(quiet,'label','',local('Activar modo concentración','Enable focus mode')),'input');
    enable.type='checkbox';enable.checked=pref.enabled;
    const counter=el(el(quiet,'label','',local('Contador','Counter')),'select');
    for(const [id,label] of [['auto',local('Sesión activa u obra','Active session or project')],['project',local('Siempre la obra','Always project')],['off',local('Solo la escena','Scene only')]])el(counter,'option','',label).value=id;
    counter.value=pref.counter;
    const opacityLabel=el(quiet,'label','',local('Opacidad','Opacity'));
    const opacity=el(opacityLabel,'input');opacity.type='range';opacity.min='25';opacity.max='100';opacity.step='1';opacity.value=String(pref.opacity);
    const amount=el(opacityLabel,'span');
    opacity.oninput=()=>{amount.textContent=opacity.value+' %';opacity.setAttribute('aria-valuetext',amount.textContent);};
    opacity.oninput();
    el(quiet,'p','setting-item-description',local('Acercá el puntero, tocá la escena o usá Enfocar el panel para ver los controles. Los avisos y festejos quedan en silencio.','Hover, tap the scene or use Focus panel to reveal controls. Notices and celebrations stay silent.'));
    const contrast=el(el(form,'label','',trUI('Alta legibilidad')),'input');
    contrast.type='checkbox';contrast.checked=s.contrast;
    const motion=el(el(form,'label','',trUI('Animaciones')),'input');
    motion.type='checkbox';motion.checked=s.motion;motion.classList.add('cmn-motion-master');
    const effects=el(form,'details','cmn-effects');
    el(effects,'summary','',local('Personalizar animaciones','Customize animations'));
    const toggles=Object.entries(motionGroups).map(([key,names])=>{
      const input=el(el(effects,'label','',local(...names)),'input');
      input.type='checkbox';input.dataset.effect=key;input.checked=!s.pausedEffects?.includes(key);
      return input;
    });
    const syncEffects=()=>toggles.forEach(input=>input.disabled=!motion.checked);
    motion.onchange=syncEffects;syncEffects();
    el(effects,'small','',local('Se respeta la preferencia de movimiento reducido del sistema.','System reduced motion takes priority.'));
    const popup=el(el(form,'label','',trUI('Mostrar un aviso breve al desbloquear logros')),'input');
    popup.type='checkbox';popup.checked=s.achievementPopup;
    const rankPrefs=[['muteRanks',local('Aviso breve al ascender','Brief promotion notice')],['stillRanks',local('Animación de ascenso','Promotion animation')]].map(([key,label])=>{
      const input=el(el(form,'label','',label),'input');
      input.type='checkbox';input.checked=!s.record[key];input.dataset.rankOption=key;return input;
    });
    const progress=el(el(form,'label','',local('Mostrar el progreso de carrera bajo el título','Show career progress under the title')),'input');
    progress.type='checkbox';progress.checked=!!s.record.showProgress;progress.className='cmn-progress-option';
    const transfer=el(el(form,'label','',trUI('Pasar palabras excedentes al próximo proyecto')),'input');
    transfer.type='checkbox';transfer.checked=s.transfer;
    el(form,'p','setting-item-description',trUI('Al desactivar, cada nueva obra empieza en cero tras una publicación. Las palabras ya pendientes se reservan hasta reactivar y empezar otra obra.')+(s.carry?trUI(' Pendientes: ')+fmt(s.carry)+'.':''));
    el(form,'p','setting-item-description',trUI('El nombre y el título se guardan en data.json dentro de tu bóveda. Si lo sincronizás, también compartís esos datos.'));
    const error=el(form,'div','camena-error');error.setAttribute('role','alert');
    const actions=el(form,'div','camena-actions');
    button(actions,trUI('Proyectos'),null,()=>p.open(true));
    const save=el(actions,'button','mod-cta',trUI('Guardar'));
    save.type='submit';
    resetControl(root,p);
    form.onsubmit=e=>{
      e.preventDefault();
      if(!name.value.trim() || !title.value.trim()){error.textContent=trUI('Completá el nombre y el título.');return;}
      if(+goal.value<s.words){error.textContent=trUI('La meta debe ser al menos ')+fmt(s.words)+'.';return;}
      p.settle();
      const finish=s.words<s.goal&&+goal.value===s.words;
      Object.assign(s,{name:name.value.trim(),title:title.value.trim(),goal:+goal.value,
        achievementPopup:popup.checked,language:lang.value,contrast:contrast.checked,corner:corner.value,size:size.value,motion:motion.checked,transfer:transfer.checked,mini:s.mini});
      if(s.focusMode||enable.checked||counter.value!==focusDefaults.counter||+opacity.value!==focusDefaults.opacity)
       p.setFocusMode({enabled:enable.checked,counter:counter.value,opacity:+opacity.value});
      if(picked)s.accent=picked;else delete s.accent;
      const paused=toggles.filter(input=>!input.checked).map(input=>input.dataset.effect);
      if(paused.length)s.pausedEffects=paused;else delete s.pausedEffects;
      s.record={...s.record};
      for(const input of rankPrefs){
        const k=input.dataset.rankOption;
        if(input.checked)delete s.record[k];else s.record[k]=true;
      }
      if(progress.checked)s.record.showProgress=true;else delete s.record.showProgress;
      setLanguage(s.language);p.dismissWelcome();
      if(finish)p.publish();
      p.draw();p.persist();this.close();
    };
  }
  onClose(){this.returnFocus();this.contentEl.replaceChildren();}
}
class Settings extends PluginSettingTab {
  display(){
    this.containerEl.replaceChildren();
    button(this.containerEl,trUI('Editar proyecto y apariencia'),null,()=>this.plugin.open());
    resetControl(this.containerEl,this.plugin);
  }
  constructor(app,p){super(app,p);this.plugin=p;}
}

// Obsidian may reload the module before its asynchronous unload write finishes.
// Share only the pending promise, scoped to this vault, across module instances.
const lastCamenaWrite=Symbol.for('camena.obsidian.pendingUnload');
module.exports=class Camena extends Plugin {
  async onload(){
    this.queue=Promise.resolve();
    this.until=0;this.savedAt=this.now();
    try {
      this.dir=this.manifest.dir;
      if(!this.dir)throw Error('Directorio desconocido');
      if(this.app.vault[lastCamenaWrite])await this.app.vault[lastCamenaWrite];
      if(this.closed)return;
      this.io=this.app.vault.adapter;
      this.base=await this.readMain();
      const raw=this.base===null?null:JSON.parse(this.base);
      if(!raw&&(this.base!==null||await this.hasSavedCopies()))throw Error('Guardado ausente o dañado');
      if(this.closed)return;
      this.firstRun=raw==null;
      this.state=restore(raw);setLanguage(this.state.language);
      this.units=10000+this.state.retiredUnits+this.state.books.reduce((sum,b)=>sum+b.units,0);
      if(raw && raw.version<32){
        await backupPrevious(this,raw);
        if(this.closed)return;
        await this.commit(this.state,true);
        if(this.blocked)return;
        const rank=standing(this.state);
        const refund=raw.owned?.includes('beret')?260:0;
        const summary=this.state.coins-(raw.coins||0)-refund>0?' · '+rank.title+' · '+rank.count+local(' logros históricos',' lifetime achievements')+' · +'+fmt(this.state.coins-(raw.coins||0)-refund)+trUI(' monedas'):'';
        new Notice(trUI('Camena · Progreso de la v')+priorVersion(raw.version)+trUI(' importado. Respaldo verificado.')+summary+(refund?local(' · Boina retirada · +260 monedas',' · Beret retired · +260 coins'):''),8500);
      }
    }catch{
      if(this.closed)return;
      this.closed=true;
      let status='';
      try{
        const path=this.dir+'/data-recovery.json';
        if(this.io&&await this.io.exists(path)){
          const copy=JSON.parse(await this.io.read(path));
          if(!copy)throw Error('Empty');
          restore(copy);
          status=local(' Se verificó el formato de data-recovery.json.',' The format of data-recovery.json was verified.');
        }
      }catch{
        status=local(' No se pudo validar data-recovery.json. Usá otra copia.',' Could not validate data-recovery.json. Use a different backup.');
      }
      new Notice(trUI('Camena se detuvo para proteger la partida. Revisá data.json, los permisos y la versión. Con Obsidian cerrado, guardá una copia de la carpeta y recuperá data-recovery.json o el respaldo de migración si corresponde.')+status,0);
      return;
    }
    if(this.closed)return;
    this.ready=true;
    this.addCommand({id:'retry-save',name:trUI('Reintentar guardado'),callback:async()=>{
      if(this.retryLocal){this.retryLocal=this.blocked=false;return this.conflict();}
      if(this.blocked)return new Notice(trUI('Camena · Resolvé el conflicto con Obsidian cerrado.'));
      await this.persist();
      if(!this.failed&&!this.blocked)new Notice(trUI('Camena · Guardado verificado.'));
    }});
    this.addSettingTab(new Settings(this.app,this));
    this.addCommand({id:'challenges',name:local('Abrir desafíos','Open challenges'),callback:()=>this.openQuests()});
    this.addCommand({id:'writing-session',name:local('Sesión de escritura','Writing session'),callback:()=>this.openSprint()});
    this.addCommand({id:'rivalry',name:local('Abrir rivalidad','Open rivalry'),callback:()=>this.openRivalry()});
    this.addCommand({id:'time-capsules',name:local('Abrir cápsulas del tiempo','Open time capsules'),callback:()=>this.openCapsules()});
    this.addCommand({id:'diary',name:local('Abrir diario','Open diary'),callback:()=>this.openDiary()});
    this.addCommand({id:'statistics',name:local('Abrir estadísticas','Open statistics'),callback:()=>this.openStats()});
    this.addCommand({id:'achievements',name:trUI('Abrir logros'),callback:()=>this.openAwards('awards')});
    this.addCommand({id:'library',name:trUI('Abrir biblioteca'),callback:()=>this.open(true,true)});
    this.addCommand({id:'store',name:trUI('Abrir tienda'),callback:()=>this.shop()});
    this.addCommand({id:'inventory',name:trUI('Abrir inventario'),callback:()=>this.shop(true)});
    this.addCommand({id:'project',name:trUI('Editar proyecto y apariencia'),callback:()=>this.open()});
    this.addCommand({id:'choose',name:trUI('Elegir obra'),callback:()=>this.open(true)});
    this.addCommand({id:'toggle-concentration',name:local('Alternar modo concentración','Toggle focus mode'),callback:()=>this.toggleFocusMode()});
    this.addCommand({id:'focus',name:trUI('Enfocar el panel'),callback:()=>{
      if(!this.closed&&this.root&&!this.root.hidden)(concentrating(this.state)?this.focusButton:this.collapse).focus();
    }});
    this.addCommand({id:'progress',name:trUI('Anunciar progreso'),callback:()=>{
      if(this.closed)return;
      const s=this.state;
      const message=standing(s).title+' · '+s.title+' · '+fmt(s.words)+' / '+fmt(s.goal)+trUI(' palabras')+' · '+percentText(s.words,s.goal)+' · '+fmt(s.coins)+trUI(' monedas');
      if(this.reader)this.reader.replaceChildren(message);
      new Notice(message);
    }});
    this.addCommand({id:'collapse',name:trUI('Minimizar o expandir el panel'),callback:()=>this.toggle()});
    // During an IME session only its net numeric change is kept. The view key
    // is weak so closing an editor cannot keep the editor or its note alive.
    let compositions=new WeakMap(),prefixes=new WeakMap();
    this.clearInput=()=>{compositions=new WeakMap();prefixes=new WeakMap();};
    const finish=view=>{
      const n=compositions.get(view)||0;
      compositions.delete(view);
      if(n>0&&!this.closed){this.settle();this.credit(n);}
    };
    if(EditorView.domEventObservers)this.registerEditorExtension(EditorView.domEventObservers({
      compositionstart:(_event,view)=>{prefixes.delete(view);this.flushWords();compositions.set(view,0);},
      compositionend:(_event,view)=>{queueMicrotask(()=>finish(view));},
      blur:(_event,view)=>{prefixes.delete(view);finish(view);this.flushWords();}
    }));
    this.registerEditorExtension(EditorView.updateListener.of(update=>{
      const editor=update.view;
      if(!editor.hasFocus||(!update.docChanged&&update.selectionSet))prefixes.delete(editor);
      if(this.resetting||this.closed || !update.docChanged || !editor.hasFocus)return;
      const ws=this.app.workspace,dom=editor.dom;
      const view=ws.getActiveViewOfType(MarkdownView);
      // During a pop-out focus change Obsidian can report the previous leaf.
      // Only accept the editor actually focused in the foreground document.
      if(!view?.containerEl.contains(dom)){
        const owner=dom?.ownerDocument;
        if(!owner?.hasFocus()||!dom.contains(owner.activeElement)||
          !ws.getLeavesOfType?.('markdown').some(leaf=>leaf.view.containerEl.contains(dom)))return;
      }
      if(dom?.ownerDocument&&this.root?.ownerDocument!==dom.ownerDocument)this.follow(dom.ownerDocument);
      let delta=0,active=false;
      for(const tr of update.transactions){
        const composing=compositions.has(editor)&&tr.isUserEvent('input.type.compose');
        const change=measure(tr,composing,prefixes.get(editor));
        if(change.nextPrefix>=0)prefixes.set(editor,change.nextPrefix);
        else prefixes.delete(editor);
        active ||= change.active;
        if(composing)compositions.set(editor,compositions.get(editor)+change.delta);
        else if(change.defer){
          this.buffered=(this.buffered||0)+change.delta;
          clearTimeout(this.boundaryTimer);
          this.boundaryTimer=setTimeout(()=>this.flushWords(),650);
        }else{
          delta+=this.takeWords()+change.delta;
        }
      }
      if(active)this.advance(delta);
      else if(delta>0)this.credit(delta);
    }));
    const ws=this.app.workspace;
    this.registerEvent(ws.on('active-leaf-change',()=>{this.flushWords();this.visible();}));
    this.registerEvent(ws.on('file-open',()=>this.visible()));
    this.registerEvent(ws.on('window-close',(workspaceWindow,win)=>{
      if(this.closed||!this.root)return;
      const owner=this.root.ownerDocument.defaultView;
      // Closing an unrelated pop-out must not move the panel out of the active editor.
      if(owner&&!owner.closed&&owner!==win&&owner!==workspaceWindow&&owner.document?.hasFocus?.())return;
      const active=ws.getActiveViewOfType(MarkdownView)?.containerEl.ownerDocument;
      this.follow(active?.defaultView&&!active.defaultView.closed&&active.defaultView!==win&&active.defaultView!==workspaceWindow?active:document);
    }));
    this.registerEvent(ws.on('css-change',()=>{if(this.closed)return;applyAccent(this.root,this.state);if(this.dialog?.contentEl?.isConnected)applyAccent(this.dialog.contentEl,this.state);}));
    ws.onLayoutReady(()=>{if(!this.closed){this.mount();this.draw();}});
  }
  takeWords(){
    clearTimeout(this.boundaryTimer);
    const n=Math.max(0,this.buffered||0);
    this.buffered=0;
    return n;
  }
  flushWords(){
    const n=this.takeWords();
    if(n&&!this.closed){this.settle();this.credit(n);}
  }
  openQuests(){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();this.settle();
    if(renewQuests(this.state))this.persist();
    this.dialog=new Challenges(this);this.dialog.open();
  }
  questBadge(){
    if(!this.questButton)return;
    const n=this.state.quests?.pending||0;
    this.questButton.classList.toggle('has-news',n>0);
    this.questButton.title=local('Desafíos','Challenges')+(n?local(' · Cobrar ',' · Collect ')+fmt(n):'');
    this.questButton.setAttribute('aria-label',this.questButton.title);
  }
  hideLine(){
    clearTimeout(this.lineTimer);
    if(this.line){this.line.hidden=true;this.line.textContent='';this.line.title='';this.line.removeAttribute('aria-label');}
  }
  say(kind,exact,date=new Date()){
    const x=rememberLine(this.state,kind,date,exact);
    this.dirty=true;
    if(!this.line||concentrating(this.state))return x;
    this.hideLine();this.line.hidden=false;this.line.textContent=x.text;
    this.line.title=x.text;this.line.setAttribute('aria-label',x.text+local(' · Abrir diario',' · Open diary'));
    this.lineTimer=setTimeout(()=>this.hideLine(),12000);return x;
  }
  openSprint(){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();this.settle();
    this.dialog=new WritingSession(this);this.dialog.open();
  }
  runSprint(){
    const x=this.state.sprint;
    if(!x||x.done||this.sprintClock||this.closed||this.resetting)return;
    this.sprintAt=this.now();this.sprintWall=Date.now();this.sprintUntil=0;
    this.sprintClock=setInterval(()=>{
      if(this.closed||this.resetting)return;
      this.syncSprint();this.renderSprint();
      if(this.dirty&&this.now()-this.savedAt>=30000)this.persist();
    },500);
    this.renderSprint();
  }
  stopSprintClock(){
    clearInterval(this.sprintClock);this.sprintClock=null;this.sprintUntil=0;
  }
  pauseSprint(){
    this.syncSprint();this.stopSprintClock();this.renderSprint();
  }
  syncSprint(now=this.now()){
    const x=this.state.sprint;
    if(!x||!this.sprintClock)return;
    const wall=Date.now(),dt=now-this.sprintAt,phase=x.breaking;
    if(dt<0||dt>20000||wall-this.sprintWall>20000){
      this.stopSprintClock();
    }else{
      stepSprint(x,dt,Math.max(0,this.sprintUntil-this.sprintAt));
      if(x.done)this.stopSprintClock();
    }
    this.sprintAt=now;this.sprintWall=wall;
    if(!phase&&this.sprintUntil>now&&this.flow)x.peak=Math.max(x.peak,this.flow.level);
    if(dt)this.dirty=true;
    if(phase!==x.breaking||!this.sprintClock){
      this.sprintUntil=0;this.renderSprint();
      if(!this.closed&&!this.resetting&&!this.pending)this.pending=setTimeout(()=>this.persist(),50);
    }
  }
  renderSprint(){
    const x=this.state.sprint,L=local;
    if(this.sprintButton){
      const b=this.sprintButton;
      b.title=L('Sesión de escritura','Writing session');b.setAttribute('aria-label',b.title);
      b.classList.toggle('cw-on',!!x);
      this.sprintHud.hidden=!x;
      if(x){
        const message=(!this.sprintClock&&!x.done?L('Pausa · ','Paused · '):'')+sprintReadout(x);
        if(this.sprintHud.textContent!==message)this.sprintHud.textContent=message;
        this.sprintHud.title=message;this.sprintHud.setAttribute('aria-label',message);
      }
    }
    this.renderFocusCounter();
    if(this.dialog instanceof WritingSession)this.dialog.update?.();
  }
  openRivalry(){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();
    this.dialog=new Rivalry(this);this.dialog.open();
  }
  checkMemories(now=new Date()){
    const today=diaryDay(now);
    if(this.memoryDay===today)return false;
    this.memoryDay=today;
    const due=dueMemory(this.state,now);
    if(!due)return false;
    this.say('memory',due.text,now).memoryKey=due.key;
    return true;
  }
  openCapsules(key){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();this.settle();
    if(this.checkMemories())this.persist();
    this.dialog=new TimeCapsules(this,key);this.dialog.open();
  }
  openDiary(){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();this.settle();
    if(this.checkMemories())this.persist();
    this.dialog=new Diary(this);this.dialog.open();
  }
  openStats(){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();
    this.dialog=new Statistics(this);this.dialog.open();
  }
  syncReaders(){
    if(readership(this.state)){this.draw();this.persist();}
  }
  openAwards(tab='summary'){
    if(this.closed||this.resetting)return;
    this.flushWords();this.dialog?.close();this.hideAward();
    this.syncReaders();this.dialog=new Achievements(this,tab);this.dialog.open();
  }
  async resetAll(approval){
    if(approval!==resetWord()||!this.ready||this.closed||this.blocked||this.resetting)return 'cancel';
    this.resetting=true;this.pauseSprint();
    const fresh=restore();
    let result='failed';
    clearTimeout(this.pending);this.pending=null;
    clearInterval(this.timer);this.timer=null;
    this.settle();this.endFlow();this.until=0;
    this.flushWords();this.clearInput();
    this.dirty=true;
    clearTimeout(this.pending);this.pending=null;
    this.dialog?.close();
    await this.enqueue(async()=>{
      if(this.blocked||this.closed)return;
      const io=this.io,dir=this.dir;
      const {files}=await io.list(dir);
      // Only Camena-generated names directly inside the plugin directory.
      const backups=files.filter(path=>path.startsWith(dir+'/')&&
        /^data-(?:v\d+(?:\.\d+)+(?:-\d+(?:\.\d+)*)*\.backup|local-\d+)\.json$/.test(path.slice(dir.length+1)));
      if(await this.readMain()!==this.base)return this.conflict();
      await this.commit(fresh);
      if(this.blocked)return;
      this.hideLine();this.titleHistory?.clear();this.state=fresh;this.units=10000;this.savedAt=this.now();this.dirty=false;
      this.firstRun=true;this.welcomeShown=true;this.incomeKey=null;
      this.cancelProgress();this.hideAward();this.endPromotion();clearTimeout(this.celebration);clearTimeout(this.proudTimer);
      setLanguage(fresh.language);
      result='partial';
      try{
        await this.verifiedCopy('data-recovery.json',this.base);
        for(const path of backups){
          if(await this.readMain()!==this.base)return this.conflict();
          await io.remove(path);
          if(await io.exists(path))throw Error('Backup remains');
        }
        result='ok';
      }finally{
        if(this.root&&!this.closed){this.root.remove();this.mount();this.draw();}
      }
    });
    this.resetting=false;
    if(result==='failed'&&!this.closed){this.root?.classList.remove('cmn-writing');this.draw();}
    return result;
  }
  resetAwards(){
    if(this.closed)return this.queue;
    this.flushWords();this.hideAward();
    const s=this.state;
    const receipts=s.achievements.protectedPrizes;
    s.achievements={...emptyRun(),...(receipts?{protectedPrizes:receipts}:{}),ever:s.achievements.ever,priorBooks:s.books.length,restarted:true};
    this.indicate();return this.persist();
  }
  hideAward(){
    clearTimeout(this.awardTimer);
    if(this.toast)this.toast.hidden=true;
  }
  endPromotion(){
    clearTimeout(this.rankTimer);
    if(this.rankToast)this.rankToast.hidden=true;
    this.root?.classList.remove('cmn-promoted');
  }
  promote(rank){
    const s=this.state;
    this.endPromotion();this.hideAward();this.say('rank');
    if(concentrating(s))return;
    if(!s.record.muteRanks){
      this.rankToast.replaceChildren();rankSeal(this.rankToast,rank.index);
      const copy=el(this.rankToast,'div');
      el(copy,'small','',local('ASCENSO · NIVEL ','PROMOTED · LEVEL ')+(rank.index+1));
      el(copy,'strong','',rank.title);
      el(copy,'span','',giftName(gifts[rank.index]));
      this.rankToast.hidden=false;
    }
    if(s.motion&&!s.mini&&!s.record.stillRanks){
      this.root.classList.add('cmn-promoted');
      this.root.dataset.prestige=rank.index>=9?'high':'regular';
    }
    this.rankTimer=setTimeout(()=>this.endPromotion(),4100);
  }
  showRank(){
    if(!this.careerLabel)return;
    const s=this.state,rank=standing(s);
    if(this.lastRank!==undefined&&rank.index>this.lastRank)this.promote(rank);
    else if(rank.index<this.lastRank||s.record.muteRanks&&!this.rankToast.hidden)this.endPromotion();
    this.lastRank=rank.index;
    if(s.record.stillRanks||!s.motion||s.mini)this.root.classList.remove('cmn-promoted');
    this.careerLabel.replaceChildren();
    rankSeal(this.careerLabel,rank.index);el(this.careerLabel,'span','',rank.title);
    const description=s.name+' · '+rank.title+' · '+rank.count+local(' logros históricos',' lifetime achievements');
    if(s.record.showProgress&&rank.index+1<ranks.length){
      const next=ranks[rank.index+1];
      meter(this.careerLabel,local('Carrera','Career'),Math.min(rank.count/next[0],rank.words/next[4]),1);
    }
    this.careerLabel.title=description+' · '+promotionText(s,rank);
    this.careerLabel.setAttribute('aria-label',local('Trayectoria','Journey')+' · '+this.careerLabel.title);this.person.title=description;
    this.person.setAttribute('aria-label',description);
    this.root.setAttribute('aria-label','Camena · '+description);
  }
  indicate(){
    if(!this.trophy)return;
    this.showRank();
    const s=this.state,ids=s.achievements.unread,n=ids.length;
    this.trophy.classList.toggle('has-news',n>0);
    const label=trUI('Logros')+(n?' · '+local('Sin revisar: ','Unread: ')+n:'');
    this.trophy.title=label;this.trophy.setAttribute('aria-label',label);
    if(!concentrating(s)&&this.rankToast?.hidden&&n>this.seenCount&&s.achievementPopup&&!this.dialog?.contentEl?.isConnected){
      const first=awards.find(x=>x.id===ids[this.seenCount]),extra=n-this.seenCount-1;
      const bonus=prizeTotal(s.achievements.ever.slice(this.knownAwards));
      this.toast.textContent='✦ '+awardName(first)+(extra?'  +'+extra:'')+(bonus?' · +'+fmt(bonus)+trUI(' monedas'):'');
      this.toast.hidden=false;
      clearTimeout(this.awardTimer);this.awardTimer=setTimeout(()=>this.hideAward(),3200);
    }
    this.seenCount=n;this.knownAwards=s.achievements.ever.length;
    if(!s.achievementPopup)this.hideAward();
  }
  shop(owned=false){if(this.closed||this.resetting)return;
    this.flushWords();
    this.dialog?.close();this.settle();this.dialog=new Shop(this,owned);this.dialog.open();
  }
  open(fresh=false,history=false){if(this.closed||this.resetting)return;
    this.flushWords();
    this.dialog?.close();
    if(history)this.syncReaders();
    this.dialog=history?new Library(this):fresh?new Projects(this):new Options(this);
    this.dialog.open();
  }
  mount(){
    const r=this.root=el(document.body,'aside','camena-panel');
    r.setAttribute('aria-label','Camena');
    this.reader=el(r,'span','cmn-reader');
    this.reader.setAttribute('role','status');
    this.reader.setAttribute('aria-atomic','true');
    const head=el(r,'div','camena-head');
    const identity=el(head,'div','cmn-identity');
    this.person=el(identity,'strong');
    this.balance=el(head,'span','cmn-balance');
    this.compact=el(head,'span','camena-compact');
    this.chartButton=button(head,local('Estadísticas','Statistics'),'bar-chart-3',()=>this.openStats());
    this.chartButton.classList.add('cmn-chart-button');
    this.trophy=button(head,trUI('Logros'),'trophy',()=>this.openAwards());
    this.trophy.classList.add('cmn-trophy');
    const rankLine=el(r,'div','cq-rank-line');
    this.careerLabel=button(rankLine,'',null,()=>this.openAwards('path'));this.careerLabel.classList.add('cmn-panel-rank');
    this.sprintButton=button(rankLine,local('Sesión de escritura','Writing session'),'timer',()=>this.openSprint());
    this.sprintButton.classList.add('cq-open','cw-open');
    this.rivalButton=button(rankLine,local('Rivalidad','Rivalry'),'users',()=>this.openRivalry());
    this.rivalButton.classList.add('cq-open','cr-open');
    this.diaryButton=button(rankLine,local('Diario','Diary'),'notebook-pen',()=>this.openDiary());
    this.diaryButton.classList.add('cq-open','cd-open');
    this.questButton=button(rankLine,local('Desafíos','Challenges'),'target',()=>this.openQuests());
    this.questButton.classList.add('cq-open');
    this.rankToast=el(r,'div','cmn-promotion');this.rankToast.hidden=true;
    this.rankToast.setAttribute('role','status');this.rankToast.setAttribute('aria-atomic','true');
    this.toast=el(r,'div','cmn-toast');this.toast.hidden=true;this.toast.setAttribute('role','status');
    this.focusButton=button(head,'','maximize',()=>this.toggleFocusMode());
    this.focusButton.classList.add('c17-toggle');
    this.focusSession=button(head,'','timer',()=>this.openSprint());
    this.focusSession.classList.add('c17-control','c17-session');
    this.focusSettings=button(head,'','settings',()=>this.open());
    this.focusSettings.classList.add('c17-control');
    this.collapse=button(head,trUI('Minimizar'),'minus',()=>this.toggle());
    const body=el(r,'div','camena-body');
    this.canvas=el(body,'div','camena-scene');
    this.focusCounter=el(body,'div','c17-counter');
    r.addEventListener('pointerenter',()=>r.classList.add('c17-pointed'));
    r.addEventListener('pointerleave',()=>r.classList.remove('c17-pointed'));
    this.canvas.addEventListener('pointerdown',e=>{
      if(concentrating(this.state)&&e.pointerType!=='mouse')this.focusButton.focus({preventScroll:true});
    });
    const glints=el(body,'div','cmn-rank-glints');glints.setAttribute('aria-hidden','true');
    for(let j=0;j<15;j++){
      const star=el(glints,'i','',j%3?'✦':'✧');
      star.style.left=(4+j*37%90)+'%';star.style.top=(15+j*23%71)+'%';
      star.style.setProperty('--lag',j*63+'ms');
    }
    if(this.firstRun){
      this.intro=el(body,'div','cmn-welcome');
      el(this.intro,'strong','',trUI('¿Me hacés compañía?'));
      el(this.intro,'p','',trUI('Cada palabra que escribís me ayuda a terminar mi obra.'));
      button(this.intro,trUI('Elegir nombre y obra'),null,()=>this.open(true)).classList.add('mod-cta');
      button(this.intro,trUI('Usar valores iniciales'),null,()=>{this.dismissWelcome();this.persist();});
    }
    this.titleEl=el(body,'strong','camena-title');
    this.total=el(body,'div','camena-total');
    this.percent=el(body,'div','camena-percent');
    this.bar=el(body,'progress','camena-progress');
    this.bar.setAttribute('aria-label',trUI('Progreso de la obra'));
    this.income=el(body,'div','cmn-income');
    this.sprintHud=button(body,'',null,()=>this.openSprint());this.sprintHud.classList.add('cw-hud');this.sprintHud.hidden=true;
    this.line=button(body,'',null,()=>this.openDiary());this.line.classList.add('cd-line');this.line.hidden=true;
    const foot=el(body,'div','camena-foot');
    this.project=button(foot,trUI('Editar proyecto'),null,()=>this.open(true));
    this.history=button(foot,trUI('Biblioteca'),null,()=>this.open(true,true));
    this.store=button(foot,trUI('Tienda'),null,()=>this.shop());
    this.settingsButton=button(foot,trUI('Ajustes'),'settings',()=>this.open());
    this.backButton=button(r,trUI('Volver al editor'),null,()=>this.app.workspace.getActiveViewOfType(MarkdownView)?.editor.focus());
    this.backButton.classList.add('cmn-back-editor');
    r.addEventListener('mousedown',e=>e.preventDefault());
  }
  dismissWelcome(){
    if(!this.firstRun)return;
    this.firstRun=false;this.intro?.remove();this.intro=null;
  }
  follow(doc){
    if(!this.root||!doc?.body||doc.defaultView?.closed)return;
    if(this.root.ownerDocument!==doc){
      this.cancelProgress();doc.body.appendChild(this.root);this.refresh();
    }
    this.root.hidden=false;
  }
  visible(){
    if(!this.root)return;
    const view=this.app.workspace.getActiveViewOfType(MarkdownView);
    if(!view){this.root.hidden=true;return;}
    this.follow(view.containerEl.ownerDocument||document);
    if(this.firstRun&&!this.welcomeShown){
      this.welcomeShown=true;
      if(this.intro&&!this.state.diary)rememberLine(this.state,'hello',new Date(),Array.from(this.intro.querySelectorAll('strong,p'),x=>x.textContent).join(' '));
      this.persist();
    }
  }
  setFocusMode(value){
    this.state.focusMode=readFocusMode(value);
    if(!value.enabled)return;
    this.hideLine();this.hideAward();this.endPromotion();
    clearTimeout(this.celebration);clearTimeout(this.proudTimer);
    this.root?.classList.remove('cmn-proud','cmn-celebrate');
  }
  toggleFocusMode(){
    if(this.closed||this.resetting||this.blocked)return;
    const pref=this.state.focusMode||focusDefaults;
    this.setFocusMode({...pref,enabled:!pref.enabled});
    this.draw();this.persist();
  }
  renderFocusCounter(){
    if(!this.focusCounter)return;
    const text=focusText(this.state,!!this.sprintClock);
    if(this.focusCounter.textContent!==text)this.focusCounter.textContent=text;
    this.focusCounter.hidden=!text;
  }
  toggle(){
    if(this.closed||this.resetting)return;
    if(concentrating(this.state))this.setFocusMode({...this.state.focusMode,enabled:false});
    else this.state.mini=!this.state.mini;
    this.draw();this.persist();
  }
  draw(){
    if(!this.root)return;
    const s=this.state,r=this.root;
    r.lang=language;applyAccent(r,s);this.renderSprint();
    const quiet=concentrating(s);
    r.classList.toggle('c17-active',quiet);
    if(this.focusButton){
      r.style.setProperty('--c17-opacity',String((s.focusMode||focusDefaults).opacity/100));
      setIcon(this.focusButton,quiet?'minimize':'maximize');
      this.focusButton.setAttribute('aria-pressed',String(quiet));
      for(const [b,label] of [[this.focusButton,quiet?local('Salir del modo concentración','Exit focus mode'):local('Modo concentración','Focus mode')],[this.focusSession,local('Sesión de escritura','Writing session')],[this.focusSettings,trUI('Ajustes')]]){
       b.title=label;b.setAttribute('aria-label',label);
      }
    }
    if(this.rivalButton){this.rivalButton.title=local('Rivalidad','Rivalry');this.rivalButton.setAttribute('aria-label',this.rivalButton.title);}
    if(this.diaryButton){this.diaryButton.title=local('Diario','Diary');this.diaryButton.setAttribute('aria-label',this.diaryButton.title);}
    this.indicate();
    r.classList.toggle('cmn-contrast',s.contrast);
    this.incomeKey=null;
    if(!panelMini(s)&&(this.lastGear!==s.gear||this.lastBooks!==s.books||this.lastGifts!==s.record.gifts)){
      paint(this.canvas,displayGear(s),s.books,null,true);
      this.lastGear=s.gear;this.lastBooks=s.books;this.lastGifts=s.record.gifts;
    }
    for(const [b,key] of [[this.history,'Biblioteca'],[this.store,'Tienda'],[this.backButton,'Volver al editor'],[this.settingsButton,'Ajustes']]){
      b.title=trUI(key);b.setAttribute('aria-label',b.title);
      if(b!==this.settingsButton)b.textContent=b.title;
    }
    this.questBadge();
    this.chartButton.title=local('Estadísticas','Statistics');
    this.chartButton.setAttribute('aria-label',this.chartButton.title);
    this.bar.setAttribute('aria-label',trUI('Progreso de la obra'));
    this.collapse.setAttribute('aria-expanded',String(!s.mini));
    this.updateFlowLabel();
    this.canvas.setAttribute('role','img');
    this.canvas.setAttribute('aria-label',trUI(items.get(s.gear.gender).label)+' · '+s.name+' · '+(s.record.gifts?.tool?giftName(gifts.find(g=>g?.[0]===s.record.gifts.tool)):trUI(items.get(s.gear.tool).label)));
    r.dataset.corner=s.corner;r.dataset.size=s.size;
    r.classList.toggle('is-mini',panelMini(s));
    motionClasses(r,s);
    this.person.textContent=s.name;
    this.titleEl.textContent=s.title;this.titleEl.title=s.title;
    this.collapse.title=s.mini?trUI('Expandir'):trUI('Minimizar');
    this.collapse.setAttribute('aria-label',this.collapse.title);
    setIcon(this.collapse,s.mini?'plus':'minus');
    this.visible();this.refresh();
  }
  refresh(){
    if(!this.root)return;
    const {words,goal}=this.state, done=words===goal;
    this.renderFocusCounter();
    if(!panelMini(this.state))this.root.classList.toggle('cmn-done',done);
    const progress=fmt(words)+' / '+fmt(goal);
    if(this.state.mini)this.compact.textContent=done&&this.state.transfer&&this.state.carry?'100 % · +'+fmt(this.state.carry):progress;
    if(this.state.mini)this.compact.title=done&&this.state.transfer?trUI('Palabras pendientes para la próxima obra'):this.state.title;
    if(panelMini(this.state)){this.renderIncome();return;}
    this.total.textContent=progress;
    const percentage=percentText(words,goal);
    this.bar.setAttribute('aria-valuetext',progress+trUI(' palabras')+' · '+percentage);
    this.percent.textContent=percentage+(done?trUI(' · ¡Obra terminada!'):'');
    this.bar.max=goal;this.bar.value=words;
    if(done)this.percent.textContent='100 % · '+(this.state.legacy?trUI('Importar obra'):trUI('¡Publicada!'))+(this.state.transfer&&this.state.carry?' · '+fmt(this.state.carry)+(this.state.carry===1?local(' pendiente',' pending'):trUI(' pendientes')):'');
    this.renderIncome();
    const action=this.state.legacy?trUI('Importar obra'):done?trUI('Nueva obra'):trUI('Proyectos');
    if(this.project.title!==action){this.project.textContent=this.project.title=action;this.project.setAttribute('aria-label',action);}
  }
  updateFlowLabel(){
    const f=this.flow;
    if(!this.root?.dataset)return;
    this.root.dataset.inspiration=String(f?.level||0);
    const label=local('Sesión','Session')+' · '+(f?flowName(f.level):local('Sin sesión activa','No active session'));
    this.canvas.title=label;
    this.canvas.setAttribute('aria-description',label);
  }
  closeLog(){
    const h=this.state.history,f=this.flow;
    if(!f?.log)return;
    if(h.enabled){
      h.sessions=[...(h.sessions||[]),flowRow(f)];
      this.dirty=true;
    }
    f.log=null;
  }
  endFlow(){
    clearInterval(this.flowTimer);this.flowTimer=null;
    this.closeLog();this.flow=null;this.updateFlowLabel();
  }
  syncFlow(t){
    const f=this.flow;
    if(!f)return;
    const wall=Date.now(),previous=f.level;
    // A watchdog discontinuity can indicate sleep, including on platforms
    // whose monotonic clock stops during suspend. Never fill an unseen gap.
    if(wall-f.wall>20000||t-f.cursor>20000){
      this.endFlow();return;
    }
    f.wall=wall;
    if(moveFlow(f,t)){this.endFlow();return;}
    if(f.level>previous){
      if(f.level>=2&&!f.commented){f.commented=true;this.say('flow');}
      if(questProgress(this.state,f,0,f.level)){this.questBadge();this.say('quest');}
      this.dirty=true;
    }
    if(previous!==f.level){
      this.updateFlowLabel();
      if(f.log)this.dirty=true;
    }
  }
  activity(t){
    if(!this.flow){
      this.flow=newFlow(t);
      this.flowTimer=setInterval(()=>{
        if(this.closed||this.resetting||this.until)return;
        this.syncFlow(this.now());
        if(this.dirty)this.persist();
      },5000);
      this.updateFlowLabel();
    }
    const f=this.flow;
    f.input=t;f.drop=t+flowGrace;f.wall=Date.now();
    if(this.state.history.enabled&&!f.log)beginLog(f,civil(new Date()));
  }
  now(){return Math.floor(performance.now());}
  // Integrate only the union of active intervals, capped even after a delayed timer.
  settle(now=this.now()){
    this.syncFlow(now);this.syncSprint(now);
    if(this.until===0)return;
    const ms=Math.max(0,Math.min(now,this.until)-this.last);
    if(ms){
      // Only transfer whole coins. Keep progress toward the next one as integer ticks.
      const earned=this.state.ticks+ms*this.units;
      this.state.coins+=Math.floor(earned/TICKS);
      this.state.ticks=earned%TICKS;
      this.last+=ms;
      this.dirty=true;
    }
    if(now>=this.until)this.until=0;
  }
  tick(){
    if(this.closed||!this.timer)return;
    this.settle();this.renderIncome();
    if(!this.until){
      clearInterval(this.timer);this.timer=null;
      this.root?.classList.remove('cmn-writing');
      this.root?.classList.add('cmn-idle');
      this.persist();
    }else if(this.dirty && this.now()-this.savedAt>=5000)this.persist();
  }
  renderIncome(){
    if(!this.root)return;
    const s=this.state;
    if(this.state.mini&&!(this.dialog instanceof Shop&&this.dialog.balance))return;
    const last=this.incomeKey;
    if(last&&last.coins===s.coins&&last.units===this.units&&last.active===!!this.until&&last.count===s.books.length)return;
    this.incomeKey={coins:s.coins,units:this.units,active:!!this.until,count:s.books.length};
    this.balance.textContent=fmt(s.coins);
    this.balance.setAttribute('aria-label',fmt(s.coins)+trUI(' monedas'));
    this.balance.title=trUI('Monedas · ')+fmt(s.coins);
    this.income.textContent=(this.until?trUI('Escribiendo'):trUI('En pausa'))+' · '+rateText(this.units)+(this.units===10000?trUI(' moneda/s'):trUI(' monedas/s'));
    this.income.title=trUI('Tasa mientras escribís. Se pausa tras 3 segundos de inactividad.');
    this.history.title=trUI('Biblioteca · ')+fmt(s.books.length)+trUI(' obras');
    if(this.dialog instanceof Shop)this.dialog.sync();
  }
  removeBook(book,revoke=false){
    const s=this.state,index=s.books.indexOf(book);
    if(this.closed||index<0)return;
    this.settle();
    const erased=forgetScene(s,capsuleKey(book));if(erased)this.hideLine();
    s.books=s.books.filter((_,i)=>i!==index);
    const a=s.achievements;
    if(index<a.priorBooks)track(s,{priorBooks:a.priorBooks-1});
    else if(revoke)track(s,{current:Math.max(0,a.current-book.units)});
    if(revoke)this.units-=book.units;
    else s.retiredUnits+=book.units;
    s.removed++;
    this.draw();return this.persist(erased);
  }
  publish(imported=false){
    const s=this.state;
    const publishedAt=new Date();
    const units=reward(s.goal,s.shortWords);
    s.record={...s.record,words:s.record.words+s.goal};
    s.shortWords=(s.shortWords+s.goal)%500;
    s.books=[...s.books,{title:s.title,goal:s.goal,launch:standing(s).index,seed:seedFor(s.books.length+s.removed),units,date:imported?null:publishedAt.toISOString()}];
    this.units+=units;
    const a=s.achievements,current=a.current+units;
    track(s,{press:a.press+s.goal,library:a.library+Number(s.goal>=500),
      length:Math.max(a.length,s.goal),current,royalty:Math.max(current,a.royalty)});
    s.legacy=false;
    if(!imported)this.say('book',publicationLine(s),publishedAt).scene=captureScene(s);
    if(this.root&&!concentrating(s)&&!(s.record.stillRanks&&standing(s).index>this.lastRank)){
      this.root.classList.add('cmn-celebrate');
      clearTimeout(this.celebration);
      this.celebration=setTimeout(()=>this.root?.classList.remove('cmn-celebrate'),1600);
    }
  }
  importLegacy(){
    if(!this.state.legacy)return;
    this.settle();this.publish(true);this.draw();this.persist();
  }
  selectProject(title,goal){
    const s=this.state;
    if(s.legacy || (!s.transfer&&s.words<s.goal&&goal<s.words) || !valid(title,90) || !natural(goal) || !goal || goal>9999999)return;
    this.settle();
    const available=s.words===s.goal?(s.transfer?s.carry:0):s.words;
    Object.assign(s,{title,goal,words:Math.min(goal,available),carry:s.transfer?Math.max(0,available-goal)+(s.words<s.goal?s.carry:0):s.carry,mini:false});
    if(s.words===goal)this.publish();
    this.draw();this.persist();
  }
  advance(delta){
    this.dismissWelcome();
    const now=this.now();
    this.settle(now);
    this.activity(now);
    if(this.sprintClock&&!this.state.sprint.breaking)this.sprintUntil=now+3000;
    this.last=now;this.until=now+3000;
    if(!this.timer)this.timer=setInterval(()=>this.tick(),150);
    if(this.root&&!this.root.classList.contains('cmn-writing')){
      this.root.classList.remove('cmn-idle');
      this.root.classList.add('cmn-writing');
    }
    this.credit(delta);
  }
  scheduleProgress(){
    const win=this.root?.ownerDocument?.defaultView;
    if(!win?.requestAnimationFrame||win.document.hidden){this.refresh();return;}
    if(this.frameWindow===win)return;
    this.cancelProgress();
    this.frameWindow=win;
    this.frame=win.requestAnimationFrame(()=>{
      this.frameWindow=null;
      if(!this.closed)this.refresh();
    });
  }
  cancelProgress(){
    if(this.frameWindow){
      this.frameWindow.cancelAnimationFrame(this.frame);
      this.frameWindow=null;
    }
  }
  credit(delta){
    const s=this.state;
    const before=s.achievements.unread;
    const bonus=delta>0&&questProgress(s,this.flow,delta,this.flow?.level||0);
    if(delta>0){
      if(this.sprintClock){
        this.syncSprint();
        const x=s.sprint;
        if(this.sprintClock&&!x.breaking){
          x.words+=delta;x.peak=Math.max(x.peak,this.flow?.level||0);
          if(sprintTarget(x)&&x.words>=x.target){x.done='goal';this.stopSprintClock();}
          this.renderSprint();
        }
      }
      if(s.rival?.enabled){progressRival(s);s.rival={...s.rival,own:s.rival.own+delta};}
      const today=diaryDay(new Date());
      if(this.readerDay!==today){this.readerDay=today;readership(s);}
      this.checkMemories();
      const last=s.diary?.at(-1);
      if(!s.diary)this.say('hello');
      else if(last&&last.at.slice(0,10)<diaryDay(new Date()))this.say('back');
    }
    if(bonus){this.questBadge();this.say('quest');}
    if(delta>0&&s.history.enabled){
      recordHistory(s,delta,civil(new Date()));
      if(this.flow?.log)this.flow.log.stageWords[this.flow.level]+=delta;
    }
    if(delta>0)track(s,{ink:s.achievements.ink+delta});
    const gained=Math.min(delta,s.goal-s.words);
    s.words+=gained;if(s.transfer)s.carry+=delta-gained;
    const completed=gained>0 && s.words===s.goal;
    if(completed){this.publish();this.draw();}
    else if(delta)this.scheduleProgress();
    else this.renderIncome();
    if(!completed&&before!==s.achievements.unread)this.indicate();
    if(bonus||completed||before!==s.achievements.unread)this.persist();
    else if(delta && !this.pending)this.pending=setTimeout(()=>this.persist(),650);
  }
  async hasSavedCopies(){
    if(await this.io.exists(this.dir+'/data-recovery.json'))return true;
    // Only list our own directory when the main save is absent. Never open notes.
    if(!this.io.list)return false;
    const {files}=await this.io.list(this.dir);
    return files.some(path=>/^data-(?:v[0-9.-]+\.backup|local-\d+)\.json$/.test(path.split('/').pop()));
  }
  async readMain(){
    const path=this.dir+'/data.json';
    return (await this.io.exists(path))?await this.io.read(path):null;
  }
  async verifiedCopy(file,contents){
    const path=this.dir+'/'+file;
    await this.io.write(path,contents);
    if(await this.io.read(path)!==contents)throw Error('Copia incompleta');
  }
  async conflict(){
    if(this.blocked)return;
    this.settle();this.flushWords();this.endFlow();
    this.stopSprintClock();this.blocked=this.closed=true;this.cancelProgress();this.hideAward();this.endPromotion();
    clearInterval(this.timer);clearTimeout(this.pending);
    clearTimeout(this.proudTimer);this.dialog?.close();this.root?.remove();
    const file='data-local-'+Date.now()+'.json';
    try{
      if(await this.io.exists(this.dir+'/'+file))throw Error('Ya existe');
      await this.verifiedCopy(file,JSON.stringify(restore(this.state),null,2));
      new Notice(trUI('Camena en pausa. data.json cambió o no se pudo verificar. Tu partida local quedó en ')+file+trUI('. Cerrá Obsidian y elegí una sola partida según la guía.'),0);
    }catch{
      new Notice(trUI('Camena en pausa. No se pudo guardar la copia local. Revisá permisos y espacio antes de cerrar y usá el comando Reintentar guardado.'),0);
      this.retryLocal=true;
    }
  }
  async commit(snapshot,migration=false,erase=false){
    if(this.blocked)return;
    const data=restore(snapshot);
    if(await this.readMain()!==this.base)return this.conflict();
    // Keep a complete checkpoint across interrupted writes. Migration has its own exact backup.
    if(!migration){
      // After our first verified write the exact serialized state is already safe to reuse.
      const checkpoint=this.verifiedBase?this.base:JSON.stringify(this.base===null?data:restore(JSON.parse(this.base)),null,2);
      await this.verifiedCopy('data-recovery.json',checkpoint);
      if(await this.readMain()!==this.base)return this.conflict();
    }
    await this.saveData(data);
    const saved=await this.readMain();
    if(saved!==JSON.stringify(data,null,2)){
      let actual;
      try{actual=JSON.parse(saved);}catch{return this.conflict();}
      if(JSON.stringify(actual)!==JSON.stringify(data))return this.conflict();
    }
    this.base=saved;this.verifiedBase=true;
    if(migration||erase)await this.verifiedCopy('data-recovery.json',saved);
    this.failed=false;
  }
  onExternalSettingsChange(){
    if(!this.ready||this.closed)return;
    this.enqueue(async()=>{
      if(!this.blocked&&await this.readMain()!==this.base)await this.conflict();
    });
  }
  enqueue(task){
    this.queue=this.queue.then(task).catch(()=>{
      if(!this.failed)new Notice(trUI('Camena no pudo verificar el guardado. Revisá permisos y espacio. Usá el comando Reintentar guardado antes de cerrar.'),0);
      this.failed=true;
    });
    return this.queue;
  }
  persist(erase=false){
    if(this.resetting||this.blocked)return this.queue;
    clearTimeout(this.pending);this.pending=null;
    this.settle();this.savedAt=this.now();this.dirty=false;
    // Books are immutable. Publishing and removing always replace the array.
    const snapshot={...this.state,history:{...this.state.history,hours:{...this.state.history.hours}},gear:{...this.state.gear},owned:[...this.state.owned]};
    if(snapshot.sprint)snapshot.sprint={...snapshot.sprint};
    if(this.flow?.log&&snapshot.history.enabled)snapshot.history.sessions=[...(snapshot.history.sessions||[]),flowRow(this.flow)];
    return this.enqueue(()=>this.commit(snapshot,false,erase));
  }
  onunload(){
    this.hideLine();this.resetDialog?.close();
    if(!this.ready||this.blocked){this.closed=true;return this.queue;}
    this.flushWords();this.pauseSprint();
    this.closed=true;this.cancelProgress();this.hideAward();
    clearTimeout(this.celebration);
    clearInterval(this.timer);
    this.settle();this.endFlow();
    clearTimeout(this.proudTimer);this.dialog?.close();this.root?.remove();
    const vault=this.app.vault;
    const pending=this.pending||this.failed||this.dirty?this.persist():this.queue;
    vault[lastCamenaWrite]=pending;
    pending.finally(()=>{if(vault[lastCamenaWrite]===pending)delete vault[lastCamenaWrite];});
    return pending;
  }
};
