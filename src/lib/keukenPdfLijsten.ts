// Vaste Midsland-keukenlijsten, overgenomen uit de vier pdf's (NL leidend, EN aangevuld waar NL meer zegt, ES nagekeken).
// Bron voor de releaseactie (scripts/genereer-keukenlijsten-sql.ts) en voor de brontests. Wijzig alleen samen met een nieuwe import.
export type Tekst = { nl: string; en: string; es: string };
export type PdfTaak = Tekst & { sub?: Tekst[]; ster?: boolean; uitleg?: Tekst };
export type PdfKop = { kop: Tekst; taken: PdfTaak[] };
export type PdfLijst = { sleutel: 'open' | 'tussen' | 'sluit-warm' | 'sluit-koud'; fase: 'open' | 'tussen' | 'sluit'; kant: 'warm' | 'koud' | null; koppen: PdfKop[] };

const t = (nl: string, en: string, es: string): Tekst => ({ nl, en, es });
const taak = (nl: string, en: string, es: string, extra: Partial<PdfTaak> = {}): PdfTaak => ({ nl, en, es, ...extra });

const legePot = [
  t('Lege pot? → eerst door de vaatwasser, dan vullen', 'Empty jar? → run through dishwasher first, then fill', '¿Bote vacío? → primero al lavavajillas, luego rellenar'),
  t('Voorraad zelf maken? → noteren op het MEP-bord', 'Make it ourselves? → note on the MEP board', '¿Lo preparamos nosotros? → anotar en la pizarra de MEP'),
  t('Voorraad bestellen? → noteren op het bestelbord', 'Need to order? → note on the order board', '¿Hay que pedirlo? → anotar en la pizarra de pedidos'),
];

const voorJeStopt: PdfKop = {
  kop: t('Voor je stopt', 'Before you stop', 'Antes de terminar'),
  taken: [
    taak("Vraag aan collega's bediening ÉN keuken of er nog iets gedaan moet worden.", 'Ask front-of-house AND kitchen colleagues if anything else needs doing.', 'Pregunta a los compañeros de sala Y de cocina si queda algo por hacer.', { ster: true }),
    taak('Geef vóór het stoppen aan bij Jorian of Josefien dat je klaar bent.', "Tell Jorian or Josefien you're done before you leave.", 'Antes de irte, avisa a Jorian o Josefien de que has terminado.', { ster: true }),
    taak('Uitklokken, daarna omkleden.', 'Clock out, then change.', 'Fichar la salida y después cambiarte.', { ster: true }),
  ],
};

const spoelkeukenSluit: PdfKop = {
  kop: t('Spoelkeuken', 'Wash-up', 'Zona de lavado'),
  taken: [
    taak('Al het afwas en bestek erdoor', 'All dishes and cutlery through', 'Pasar toda la vajilla y los cubiertos'),
    taak('Alle planken + wandschappen leeg, opgeruimd en schoon — alles op de vaste plek — niets blijft staan', 'All shelves + wall shelves empty, tidy and clean — everything in its fixed spot — nothing left lying around', 'Todas las baldas + estantes de pared vacíos, ordenados y limpios — todo en su sitio fijo — no se deja nada'),
    taak('Vaatwasser schoonmaken — binnen- en buitenkant — volg het schoonmaakprogramma', 'Clean dishwasher — inside and outside — follow the cleaning program', 'Limpiar el lavavajillas — por dentro y por fuera — sigue el programa de limpieza'),
    taak('Bordenlikker schoonmaken', 'Clean plate scraper', 'Limpiar el rascador de platos'),
    taak('Korvenhouder schoonmaken', 'Clean rack holder', 'Limpiar el soporte de cestas'),
  ],
};

const algemeenSamen: PdfKop = {
  kop: t('Algemeen / Samen', 'General / Together', 'General / Juntos'),
  taken: [
    taak('Vloer schrobben gehele keuken — ook ónder de spoelkeuken en ónder de vaatwasser — gebruik de juiste vloerreiniger', 'Scrub the entire kitchen floor — also under the wash-up and under the dishwasher — use the correct floor cleaner', 'Fregar el suelo de toda la cocina — también debajo de la zona de lavado y debajo del lavavajillas — usa el limpiador de suelos correcto'),
    taak('Vloerputten door de vaatwasser', 'Run floor drains through dishwasher', 'Pasar las rejillas del suelo por el lavavajillas'),
    taak('Krukje door de vaatwasser', 'Run the step stool through dishwasher', 'Pasar el taburete por el lavavajillas'),
    taak('Afval weggooien', 'Take out the rubbish', 'Sacar la basura'),
    taak('Afvalbakken schoonmaken — binnen- en buitenkant', 'Clean bins — inside and outside', 'Limpiar los cubos de basura — por dentro y por fuera'),
    taak('Koelcel netjes — alles op de vaste plek', 'Walk-in tidy — everything in its fixed spot', 'Cámara frigorífica ordenada — todo en su sitio fijo'),
    taak('Zeep + Tork-rollen / dispensers bijvullen', 'Refill soap + Tork rolls / dispensers', 'Reponer jabón + rollos Tork / dispensadores'),
    taak('Vliegenlamp aanzetten', 'Switch on insect lamp', 'Encender la lámpara antiinsectos'),
    taak('Lampen uit koelcel + vriescel', 'Lights off in walk-in + freezer', 'Apagar las luces de la cámara frigorífica + cámara de congelación'),
  ],
};

export const KEUKEN_PDF_LIJSTEN: PdfLijst[] = [
  { sleutel: 'open', fase: 'open', kant: null, koppen: [
    { kop: t('Algemeen aanzetten', 'General — switch on', 'General — encender'), taken: [
      taak('Lampen aan, volle stand', 'Lights on, full setting', 'Luces encendidas, a plena potencia'),
      taak('Afzuiging aan — beide op standje 2', 'Extraction on — both at setting 2', 'Extracción encendida — ambas en posición 2'),
      taak('Vaatwasser aan', 'Dishwasher on', 'Lavavajillas encendido'),
      taak('Sopje maken', 'Make up cleaning water', 'Preparar agua jabonosa'),
      taak('Afvalbakje op werkbank warme kant', 'Bin on hot-side workbench', 'Cubo de basura pequeño en la mesa de trabajo del lado caliente'),
    ] },
    { kop: t('Koelwerkbank & pas openen', 'Open fridge unit & pass', 'Abrir mesa fría y pase'), taken: [
      taak('Warme kant — deksels van bakjes koelwerkbank', 'Hot side — lids off cold drawer containers', 'Lado caliente — quitar las tapas de las cubetas de la mesa fría'),
      taak('Pas — deksel van toppings', 'Pass — lid off toppings', 'Pase — quitar la tapa de los toppings'),
      taak('Pas — deksels van bakjes ontbijt items', 'Pass — lids off breakfast containers', 'Pase — quitar las tapas de las cubetas del desayuno'),
      taak('Pas — ontbijt bakjes klaarzetten', 'Pass — set out breakfast containers', 'Pase — preparar las cubetas del desayuno'),
      taak('Koude kant — deksels van bakjes koelwerkbank', 'Cold side — lids off cold drawer containers', 'Lado frío — quitar las tapas de las cubetas de la mesa fría'),
      taak('Koude kant — deksels van bakjes opzetkoeling', 'Cold side — lids off topping fridge containers', 'Lado frío — quitar las tapas de las cubetas de la vitrina de toppings', { sub: [t('Tauge: deksel laat je erop', 'Bean sprouts: keep the lid on', 'Brotes de soja: deja la tapa puesta')] }),
    ] },
    { kop: t('Mise en place water & brood', 'Mise en place — water & bread', 'Mise en place — agua y pan'), taken: [
      taak('Water voor tangen en lepels', 'Water for tongs and spoons', 'Agua para pinzas y cucharas'),
      taak('Water voor spring rolls', 'Water for spring rolls', 'Agua para los spring rolls'),
      taak('Brood checken + afbakken', 'Check bread + bake off', 'Revisar el pan + hornearlo'),
      taak('Sausflessen uit koelcel halen', 'Take sauce bottles out of walk-in', 'Sacar los biberones de salsa de la cámara frigorífica'),
      taak('Brood uit koelcel halen', 'Take bread out of walk-in', 'Sacar el pan de la cámara frigorífica'),
      taak('Manchego en olijven uit koelcel halen', 'Take manchego and olives out of walk-in', 'Sacar el manchego y las aceitunas de la cámara frigorífica'),
    ] },
    { kop: t('Bain-marie & stoomapparaat', 'Bain-marie & steamer', 'Baño maría y vaporera'), taken: [
      taak('Bain-marie: leeg laten lopen → schoonmaken → hervullen → aanzetten — 80° — temperatuur niet aanpassen!', 'Bain-marie: drain → clean → refill → switch on — 80° — do not change the temperature!', 'Baño maría: vaciar → limpiar → volver a llenar → encender — 80° — ¡no cambies la temperatura!'),
      taak('Stoomapparaat: leeg laten lopen → schoonmaken → vullen → aanzetten', 'Steamer: drain → clean → fill → switch on', 'Vaporera: vaciar → limpiar → llenar → encender'),
    ] },
    { kop: t('Apparatuur aanzetten — vanaf 09:30', 'Equipment on — from 09:30', 'Encender equipos — a partir de las 09:30'), taken: [
      taak('Tosti-ijzer aan', 'Toasted-sandwich press on', 'Sandwichera encendida'),
      taak('Bakplaat aan rechter zijde — 200°', 'Right-side griddle on — 200°', 'Plancha del lado derecho encendida — 200°'),
      taak('Kleine Rational oven aan — 185° / 30%', 'Small Rational oven on — 185° / 30%', 'Horno Rational pequeño encendido — 185° / 30%'),
      taak('Frituur aan — warme EN koude kant — 175°', 'Fryer on — hot AND cold side — 175°', 'Freidora encendida — lado caliente Y lado frío — 175°'),
    ] },
    { kop: t('Zoet op de bar — klaar vóór 10:00', 'Sweets on the bar — ready before 10:00', 'Dulces en la barra — listos antes de las 10:00'), taken: [
      taak('Potten verschonen + door de vaatwasser', 'Refresh jars + run through dishwasher', 'Cambiar los botes + pasarlos por el lavavajillas'),
      taak('Oude pastel kort "oppiepen" — 200° — 4 minuten', 'Briefly warm up the old pastéis — 200° — 4 minutes', 'Recalentar brevemente los pastéis de ayer — 200° — 4 minutos'),
      taak('Nieuwe pastel afbakken — 200° — 12 minuten', 'Bake new pastéis — 200° — 12 minutes', 'Hornear pastéis nuevos — 200° — 12 minutos'),
      taak('Kwaliteitscheck doen! — de bar is onze presentatie — moet er perfect uitzien', 'Quality check! — the bar is our presentation — it has to look perfect', '¡Control de calidad! — la barra es nuestra carta de presentación — tiene que estar perfecta'),
      taak('Zoet bijvullen op de taartplateaus — FIFO — oud vóór nieuw', 'Refill sweets on the cake stands — FIFO — old before new', 'Reponer los dulces en los expositores de tartas — FIFO — lo viejo antes que lo nuevo', { uitleg: t(
        'Kokosmakroon · Witte-choco kokosmakroon · Madeleine · Pastel de nata · Chocotruffel · Boterkoek · Wortel-kaneel-vanille muffin · Special (indien tijd)',
        'Coconut macaroon · White-choc coconut macaroon · Madeleine · Pastel de nata · Chocolate truffle · Butter cake · Carrot-cinnamon-vanilla muffin · Special (if time)',
        'Macaron de coco · Macaron de coco con chocolate blanco · Madeleine · Pastel de nata · Trufa de chocolate · Boterkoek (bizcocho de mantequilla) · Muffin de zanahoria, canela y vainilla · Especial (si hay tiempo)') }),
    ] },
    { kop: t('Doorlopend tijdens de ochtend', 'Throughout the morning', 'Durante toda la mañana'), taken: [
      taak('Afwas bijhouden', 'Keep up with the dishes', 'Mantener la vajilla al día'),
      taak('MEPPEN', 'MEPPEN (prepping)', 'MEPPEN (preparar la mise en place)'),
      taak('Bestellingen direct opbergen — FIFO + pakbon checken — vraag bediening om hulp', 'Put deliveries away straight away — FIFO + check packing slip — ask front-of-house for help', 'Guardar los pedidos enseguida — FIFO + revisar el albarán — pide ayuda a sala'),
    ] },
  ] },
  { sleutel: 'tussen', fase: 'tussen', kant: null, koppen: [
    { kop: t('Aanvullen — in één ronde', 'Refill — in one round', 'Reponer — en una sola ronda'), taken: [
      taak('Lunchlades aanvullen + afsluiten', 'Refill + close lunch drawers', 'Reponer + cerrar los cajones del almuerzo'),
      taak('Lunch-toppings bijvullen + afsluiten:', 'Refill + close lunch toppings:', 'Reponer + cerrar los toppings del almuerzo:', { sub: legePot }),
      taak('Sausflessen aanvullen:', 'Refill sauce bottles:', 'Reponer los biberones de salsa:', { sub: [
        t("Alle mayo's in aravanbak", 'All mayos in the aravan tray', 'Todas las mayonesas en la bandeja aravan'),
        t('Dessertsausflessen', 'Dessert sauce bottles', 'Biberones de salsa de postre'),
        t('Soja', 'Soy sauce', 'Soja'),
        t('Tahini', 'Tahini', 'Tahini'),
      ] }),
      taak('Mayonaise aanvullen + 1 op reserve (1/6e aravan in koelcel)', 'Refill mayonnaise + keep 1 spare (1/6 aravan in walk-in)', 'Reponer la mayonesa + 1 de reserva (1/6 aravan en la cámara frigorífica)'),
      taak('Take-away bijvullen:', 'Refill take-away:', 'Reponer take-away:', { sub: [
        t('Grote bakjes', 'Large containers', 'Envases grandes'),
        t('Kleine bakjes', 'Small containers', 'Envases pequeños'),
        t('Soepkom groot', 'Large soup cups', 'Vasos de sopa grandes'),
        t('Soepkom klein', 'Small soup cups', 'Vasos de sopa pequeños'),
        t('Saustipjes + deksel', 'Sauce cups + lids', 'Tarrinas de salsa + tapas'),
        t('Taartbakjes', 'Cake boxes', 'Cajas de tarta'),
        t('Snackzakjes', 'Snack bags', 'Bolsas de snacks'),
      ] }),
      taak('Bestellingen magazijn opruimen + uitpakken — FIFO aanvullen', 'Tidy + unpack stockroom deliveries — refill FIFO', 'Ordenar + desembalar los pedidos del almacén — reponer FIFO'),
      taak('Bestellingen vriezer uitpakken — FIFO aanvullen', 'Unpack freezer deliveries — refill FIFO', 'Desembalar los pedidos del congelador — reponer FIFO'),
      taak('Emballage sorteren — juiste krat op juiste rolcontainer — bij twijfel: vraag Jorian of Josefien', 'Sort empties — correct crate on correct dolly — if in doubt: ask Jorian or Josefien', 'Clasificar los envases retornables — cada caja en su carro correcto — si tienes dudas: pregunta a Jorian o Josefien'),
      taak('Karton plat maken en afvoeren in de juiste container', 'Flatten cardboard and put in the correct container', 'Aplanar el cartón y tirarlo en el contenedor correcto'),
    ] },
    { kop: t('Schoonmaken', 'Cleaning', 'Limpieza'), taken: [
      taak('Lunchlades schoonmaken', 'Clean lunch drawers', 'Limpiar los cajones del almuerzo'),
      taak('MEP-kant schoonmaken', 'Clean MEP side', 'Limpiar el lado de MEP'),
      taak('Apparatuur MEP-kant schoonmaken', 'Clean equipment on MEP side', 'Limpiar los equipos del lado de MEP'),
      taak('Vacumeerapparaat + lade schoonmaken', 'Clean vacuum sealer + drawer', 'Limpiar la envasadora al vacío + el cajón'),
      taak('Afvalbakken legen — MEP kant', 'Empty bins — MEP side', 'Vaciar los cubos de basura — lado de MEP'),
      taak('Schappen spoelkeuken leeg + opgeruimd — alles op de vaste plek, niets blijft staan', 'Wash-up shelves empty + tidy — everything in its fixed spot — nothing left lying around', 'Baldas de la zona de lavado vacías + ordenadas — todo en su sitio fijo, no se deja nada'),
      taak('Spoelkeuken straktrekken — schoon', 'Tighten up wash-up — clean', 'Dejar la zona de lavado impecable — limpia'),
    ] },
    voorJeStopt,
  ] },
  { sleutel: 'sluit-warm', fase: 'sluit', kant: 'warm', koppen: [
    { kop: t('Aanvullen — in één ronde', 'Refill — in one round', 'Reponer — en una sola ronda'), taken: [
      taak('Koellades aanvullen — items van de koude kant gebruiken — MEP noteren als het op is', 'Refill cold drawers — use items from cold side — note MEP if it runs out', 'Reponer los cajones refrigerados — usar productos del lado frío — anotar en MEP si se acaba'),
      taak('Opzetkoeling volledig aanvullen — items van de koude kant gebruiken — sauzen verkleinen, backup onderin koelwerkbank — géén vieze bakjes!', 'Fully refill topping fridge — use items from cold side — downsize sauces, backup at the bottom of the fridge unit — no dirty containers!', 'Reponer por completo la vitrina de toppings — usar productos del lado frío — pasar las salsas a cubetas más pequeñas, la reserva abajo en la mesa fría — ¡nada de cubetas sucias!'),
      taak('Toppings pas aanvullen:', 'Refill pass toppings:', 'Reponer los toppings del pase:', { sub: legePot }),
      taak('Aravanbak met sausflessen en mayo aanvullen', 'Refill aravan tray with sauce bottles and mayo', 'Reponer la bandeja aravan con biberones de salsa y mayonesa'),
    ] },
    { kop: t('Schoonmaken — pas & apparatuur', 'Cleaning — pass & equipment', 'Limpieza — pase y equipos'), taken: [
      taak('Pas schoonmaken:', 'Clean pass:', 'Limpiar el pase:', { sub: [
        t('Bovenkant', 'Top', 'Parte de arriba'),
        t('Onderkant', 'Bottom', 'Parte de abajo'),
        t('Voorkant', 'Front', 'Parte delantera'),
      ] }),
      taak('Bain-marie schoonmaken + vullen met water en scheut azijn — niet te veel azijn!', 'Clean bain-marie + fill with water and a splash of vinegar — not too much vinegar!', 'Limpiar el baño maría + llenarlo con agua y un chorrito de vinagre — ¡no demasiado vinagre!'),
      taak('Magnetron schoonmaken', 'Clean microwave', 'Limpiar el microondas'),
      taak('Tosti-ijzer schoonmaken met borstel', 'Clean toasted-sandwich press with brush', 'Limpiar la sandwichera con cepillo'),
      taak('Oven — voorkant, handvat en zijkant', 'Oven — front, handle and side', 'Horno — parte delantera, asa y lateral'),
      taak('Bonnenprinter + bonnenrek + voorkant brug afnemen', 'Wipe receipt printer + ticket rail + front of bridge', 'Pasar un paño a la impresora de comandas + el soporte de comandas + el frontal del puente'),
      taak('Kookeiland — voorkant en zijkant', 'Cooking island — front and side', 'Isla de cocción — parte delantera y lateral'),
      taak('Nis warme kant', 'Hot-side niche', 'Hueco del lado caliente'),
      taak('Opzetkoeling schoon en leeg — elke zondag', 'Topping fridge clean and empty — every Sunday', 'Vitrina de toppings limpia y vacía — cada domingo'),
      taak('Frituur controleren en verschonen bij donkere olie — niet wachten tot de open dienst het doet', "Check fryer + change oil if dark — don't wait for the open shift to do it", 'Revisar la freidora y cambiar el aceite si está oscuro — no esperes a que lo haga el turno de apertura'),
    ] },
    { kop: t('Afval & afsluiten', 'Bins & closing', 'Basura y cierre'), taken: [
      taak('Afvalbak schoonmaken en afspoelen', 'Clean and rinse the bin', 'Limpiar y enjuagar el cubo de basura'),
      taak('Binnenkant afvallade schoonmaken', 'Clean inside of bin drawer', 'Limpiar el interior del cajón de basura'),
      taak('Alle items uit bain-marie in grijze bak voor de volgende ochtend', 'All bain-marie items in grey tray for tomorrow morning', 'Todos los productos del baño maría en la bandeja gris para la mañana siguiente'),
      taak('ALS LAATSTE: bovenkant kookeiland + alle werkbanken afnemen met multireiniger — desinfectie', 'LAST STEP: wipe top of cooking island + all workbenches with multi-cleaner — disinfection', 'LO ÚLTIMO: limpiar la parte superior de la isla de cocción + todas las mesas de trabajo con limpiador multiusos — desinfección'),
    ] },
    spoelkeukenSluit,
    algemeenSamen,
    voorJeStopt,
  ] },
  { sleutel: 'sluit-koud', fase: 'sluit', kant: 'koud', koppen: [
    { kop: t('Aanvullen — in één ronde', 'Refill — in one round', 'Reponer — en una sola ronda'), taken: [
      taak('FIFO: items uit opzetkoeling + koellades naar warme kant — daar blijven ze langer goed — koude kant vul je daarna aan vanuit de koelcel', 'FIFO: items from topping fridge + cold drawers go to hot side — they keep longer there — then refill the cold side from the walk-in', 'FIFO: los productos de la vitrina de toppings + cajones refrigerados pasan al lado caliente — allí se conservan más tiempo — después repones el lado frío desde la cámara frigorífica'),
      taak('Opzetkoeling aanvullen vanuit koelcel — sauzen verkleinen, backup onderin koelwerkbank — géén vieze bakjes!', 'Refill topping fridge from walk-in — downsize sauces, backup at the bottom of the fridge unit — no dirty containers!', 'Reponer la vitrina de toppings desde la cámara frigorífica — pasar las salsas a cubetas más pequeñas, la reserva abajo en la mesa fría — ¡nada de cubetas sucias!'),
      taak('Koellades aanvullen vanuit koelcel — MEP noteren als het op is!', 'Refill cold drawers from walk-in — note MEP if it runs out!', 'Reponer los cajones refrigerados desde la cámara frigorífica — ¡anotar en MEP si se acaba!'),
      taak('Vriezer: ingrediënten voor morgen alvast eruit — edamame, wakame etc.', 'Freezer: take out ingredients for tomorrow — edamame, wakame etc.', 'Congelador: sacar ya los ingredientes para mañana — edamame, wakame, etc.'),
      taak('Toppings desserts aanvullen:', 'Refill dessert toppings:', 'Reponer los toppings de postres:', { sub: legePot }),
      taak('Dessertkoeling check:', 'Dessert fridge check:', 'Revisión de la nevera de postres:', { sub: [
        t('Sausflessen aanvullen', 'Refill sauce bottles', 'Reponer los biberones de salsa'),
        t('Tiramisu en malabi aanvullen, evt. verkleinen', 'Refill tiramisu and malabi, downsize if needed', 'Reponer el tiramisú y el malabi, pasar a recipiente más pequeño si hace falta'),
        t('Gebak / zoet uithalen', 'Take out cake / sweets', 'Sacar la repostería / los dulces'),
      ] }),
      taak('Sojaflessen aanvullen', 'Refill soy bottles', 'Reponer los biberones de soja'),
      taak('Tahini: nieuwe fles maken — niet aanvullen!', 'Tahini: make a fresh bottle — do not top up!', 'Tahini: preparar un biberón nuevo — ¡no rellenar el viejo!'),
      taak('MEP en bestellingen noteren — niet vergeten!', "Note MEP and orders — don't forget!", 'Anotar MEP y pedidos — ¡no lo olvides!'),
    ] },
    { kop: t('Schoonmaken', 'Cleaning', 'Limpieza'), taken: [
      taak('Oven op schoonmaakprogramma — daarna deuren open laten', 'Oven on cleaning program — leave doors open afterwards', 'Horno en programa de limpieza — después dejar las puertas abiertas'),
      taak('Spoelbak dessert schoonmaken', 'Clean dessert sink', 'Limpiar el fregadero de postres'),
      taak('Oven — voorkant, zijkant en deurhendel', 'Oven — front, side and door handle', 'Horno — parte delantera, lateral y tirador de la puerta'),
      taak('Horeko-scherm + printer afnemen met licht vochtige doek', 'Wipe Horeko screen + printer with a slightly damp cloth', 'Limpiar la pantalla Horeko + la impresora con un paño ligeramente húmedo'),
      taak('Frituur controleren, schoonmaken en hervullen', 'Check, clean and refill fryer', 'Revisar, limpiar y volver a llenar la freidora'),
    ] },
    { kop: t('Afval & afsluiten', 'Bins & closing', 'Basura y cierre'), taken: [
      taak('Afvalbakken schoonmaken', 'Clean bins', 'Limpiar los cubos de basura'),
      taak('Binnenkant afvallade schoonmaken', 'Clean inside of bin drawer', 'Limpiar el interior del cajón de basura'),
      taak('Altoshaam uit', 'Alto-Shaam off', 'Apagar el Alto-Shaam'),
      taak('Toppings toetjes pas vullen + afsluiten', 'Refill + close dessert toppings on pass', 'Reponer + cerrar los toppings de postres en el pase'),
    ] },
    spoelkeukenSluit,
    algemeenSamen,
    voorJeStopt,
  ] },
];

export type PdfSjabloonRij = {
  bron_sleutel: string; ouder_sleutel: string | null; fase: 'open' | 'tussen' | 'sluit'; kant: 'warm' | 'koud' | null;
  kop: string; kop_en: string; kop_es: string; title: string; title_en: string; title_es: string;
  description: string | null; description_en: string | null; description_es: string | null;
  markering: 'ster' | null; sort_order: number;
};

/** Platte, deterministische sjabloonrijen: hoofdtaak sort_order in stappen van 10, subtaken direct erachter. */
export function keukenPdfRijen(): PdfSjabloonRij[] {
  const rijen: PdfSjabloonRij[] = [];
  for (const lijst of KEUKEN_PDF_LIJSTEN) {
    let n = 0;
    const basis = lijst.sleutel === 'sluit-koud' ? 5000 : 0;
    for (const k of lijst.koppen) for (const tk of k.taken) {
      n++;
      const sleutel = `mid-keuken-${lijst.sleutel}-${n}`;
      const sort = basis + n * 10;
      const gemeen = { fase: lijst.fase, kant: lijst.kant, kop: k.kop.nl, kop_en: k.kop.en, kop_es: k.kop.es };
      rijen.push({ ...gemeen, bron_sleutel: sleutel, ouder_sleutel: null, title: tk.nl, title_en: tk.en, title_es: tk.es,
        description: tk.uitleg?.nl ?? null, description_en: tk.uitleg?.en ?? null, description_es: tk.uitleg?.es ?? null,
        markering: tk.ster ? 'ster' : null, sort_order: sort });
      (tk.sub ?? []).forEach((s, i) => rijen.push({ ...gemeen, bron_sleutel: `${sleutel}-${i + 1}`, ouder_sleutel: sleutel,
        title: s.nl, title_en: s.en, title_es: s.es, description: null, description_en: null, description_es: null, markering: null, sort_order: sort + i + 1 }));
    }
  }
  return rijen;
}
