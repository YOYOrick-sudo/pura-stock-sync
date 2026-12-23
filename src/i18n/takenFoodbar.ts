// Vertalingen voor de Foodbar-stromen Taken (keuken/bediening) en Overdracht.
// Sleutel = de bestaande Nederlandse tekst, zodat West (altijd NL) exact gelijk blijft.
import { format } from 'date-fns';
import { enGB, es as esLocale } from 'date-fns/locale';

type Vertaling = { en: string; es: string };

export const FOODBAR_TEKSTEN: Record<string, Vertaling> = {
  'Taken keuken': { en: 'Kitchen tasks', es: 'Tareas de cocina' },
  'Taken bediening': { en: 'Front of house tasks', es: 'Tareas de sala' },
  'Openstaande taken keuken': { en: 'Open kitchen tasks', es: 'Tareas de cocina pendientes' },
  'Openstaande taken bediening': { en: 'Open front of house tasks', es: 'Tareas de sala pendientes' },
  'Takenlijsten beheren': { en: 'Manage task lists', es: 'Gestionar listas de tareas' },
  'Lijst bewerken': { en: 'Edit list', es: 'Editar lista' },
  'Keuken': { en: 'Kitchen', es: 'Cocina' },
  'Bediening': { en: 'Front of house', es: 'Sala' },
  'Vandaag': { en: 'Today', es: 'Hoy' },
  'Morgen': { en: 'Tomorrow', es: 'Mañana' },
  'Gisteren — 1 dag overtijd': { en: 'Yesterday — 1 day overdue', es: 'Ayer — 1 día de retraso' },
  '{{n}} dagen overtijd': { en: '{{n}} days overdue', es: '{{n}} días de retraso' },
  'alleen lezen': { en: 'read only', es: 'solo lectura' },
  'Vorige dag': { en: 'Previous day', es: 'Día anterior' },
  'Volgende dag': { en: 'Next day', es: 'Día siguiente' },
  'Terug naar vandaag': { en: 'Back to today', es: 'Volver a hoy' },
  'Openen': { en: 'Open', es: 'Apertura' },
  'Tussen': { en: 'Midday', es: 'Mediodía' },
  'Borrel': { en: 'Drinks', es: 'Copas' },
  'Sluiten': { en: 'Close', es: 'Cierre' },
  'Periodiek': { en: 'Periodic', es: 'Periódicas' },
  'Admin': { en: 'Admin', es: 'Admin' },
  'Taken': { en: 'Tasks', es: 'Tareas' },
  'Takenlijst van deze iPad instellen': { en: 'Set this iPad’s task list', es: 'Configurar la lista de este iPad' },
  'Deze iPad: {{x}}': { en: 'This iPad: {{x}}', es: 'Este iPad: {{x}}' },
  'Deze iPad instellen': { en: 'Set up this iPad', es: 'Configurar este iPad' },
  'Deze iPad toont voortaan alleen {{x}}': { en: 'This iPad now only shows {{x}}', es: 'Este iPad ahora solo muestra {{x}}' },
  'Nieuwe Periodieke Taak': { en: 'New periodic task', es: 'Nueva tarea periódica' },
  'Titel *': { en: 'Title *', es: 'Título *' },
  'Bijv. Voorraad tellen': { en: 'E.g. Count stock', es: 'P. ej. Contar existencias' },
  'Vervaldatum *': { en: 'Due date *', es: 'Fecha límite *' },
  'Minder opties': { en: 'Fewer options', es: 'Menos opciones' },
  'Meer opties': { en: 'More options', es: 'Más opciones' },
  'Prioriteit': { en: 'Priority', es: 'Prioridad' },
  'Hoog': { en: 'High', es: 'Alta' },
  'Normaal': { en: 'Normal', es: 'Normal' },
  'Laag': { en: 'Low', es: 'Baja' },
  'Categorie': { en: 'Category', es: 'Categoría' },
  'Geschatte tijd': { en: 'Estimated time', es: 'Tiempo estimado' },
  'Selecteer...': { en: 'Select...', es: 'Seleccionar...' },
  'Medewerker': { en: 'Team member', es: 'Empleado' },
  'Selecteer medewerker...': { en: 'Select team member...', es: 'Seleccionar empleado...' },
  'Zoek medewerker...': { en: 'Search team member...', es: 'Buscar empleado...' },
  'Geen medewerkers gevonden': { en: 'No team members found', es: 'No se encontraron empleados' },
  'Voeg "{{x}}" toe': { en: 'Add "{{x}}"', es: 'Añadir "{{x}}"' },
  'Annuleren': { en: 'Cancel', es: 'Cancelar' },
  'Toevoegen': { en: 'Add', es: 'Añadir' },
  'Geen taken': { en: 'No tasks', es: 'Sin tareas' },
  'Alle taken voltooid!': { en: 'All tasks completed!', es: '¡Todas las tareas completadas!' },
  'Verwijder': { en: 'Delete', es: 'Eliminar' },
  'Verwijder taak': { en: 'Delete task', es: 'Eliminar tarea' },
  'Titel is verplicht': { en: 'Title is required', es: 'El título es obligatorio' },
  'Titel mag maximaal 200 tekens zijn': { en: 'Title can be at most 200 characters', es: 'El título admite como máximo 200 caracteres' },
  'Kon taak niet aanmaken': { en: 'Could not create task', es: 'No se pudo crear la tarea' },
  'Taak aangemaakt!': { en: 'Task created!', es: '¡Tarea creada!' },
  'Fout bij verwijderen taak': { en: 'Could not delete task', es: 'No se pudo eliminar la tarea' },
  'Taak verwijderd': { en: 'Task deleted', es: 'Tarea eliminada' },
  'Kon taak niet bijwerken': { en: 'Could not update task', es: 'No se pudo actualizar la tarea' },
  'Kon medewerker niet aanmaken': { en: 'Could not add team member', es: 'No se pudo añadir el empleado' },
  '{{x}} toegevoegd!': { en: '{{x}} added!', es: '¡{{x}} añadido!' },
  '{{n}} taken': { en: '{{n}} tasks', es: '{{n}} tareas' },
  '{{n}} onderdelen': { en: '{{n}} sections', es: '{{n}} secciones' },
  '{{n}} taak': { en: '{{n}} task', es: '{{n}} tarea' },
  '{{n}} onderdeel': { en: '{{n}} section', es: '{{n}} sección' },
  'Kies een lijst om te bewerken — taken en onderdelen per lijst apart.': { en: 'Choose a list to edit — tasks and sections per list.', es: 'Elige una lista para editar — tareas y secciones por lista.' },
  'Geen actieve lijsten gevonden voor {{x}}.': { en: 'No active lists found for {{x}}.', es: 'No hay listas activas para {{x}}.' },
  'Eigen extra taken': { en: 'Own extra tasks', es: 'Tareas extra propias' },
  'Verplaatsen kan alleen binnen dezelfde categorie.': { en: 'You can only move a task within the same category.', es: 'Solo se puede mover una tarea dentro de la misma categoría.' },
  '{{n}} categorieën': { en: '{{n}} categories', es: '{{n}} categorías' },
  '{{n}} categorie': { en: '{{n}} category', es: '{{n}} categoría' },
  'Verslepen': { en: 'Drag', es: 'Arrastrar' },
  'Engelse taaknaam (optioneel)': { en: 'English task name (optional)', es: 'Nombre en inglés (opcional)' },
  'Verwijderen': { en: 'Delete', es: 'Eliminar' },
  'Herhaling': { en: 'Repeat', es: 'Repetición' },
  'Dagelijks': { en: 'Daily', es: 'Diaria' },
  'Wekelijks': { en: 'Weekly', es: 'Semanal' },
  'Terug': { en: 'Back', es: 'Atrás' },
  'Lijst beheren': { en: 'Manage list', es: 'Gestionar lista' },
  'Geen taken in deze lijst. Voeg er één toe via de knoppen hieronder.': { en: 'No tasks in this list. Add one with the buttons below.', es: 'No hay tareas en esta lista. Añade una con los botones de abajo.' },
  'Nog geen taken in deze categorie.': { en: 'No tasks in this category yet.', es: 'Aún no hay tareas en esta categoría.' },
  'Aanmaken': { en: 'Create', es: 'Crear' },
  'Nieuwe lijst': { en: 'New list', es: 'Nueva lista' },
  'Ontbrekende vertalingen aanvullen': { en: 'Fill in missing translations', es: 'Completar traducciones' },
  'Ontbrekende Engelse vertalingen aanvullen': { en: 'Fill in missing English translations', es: 'Completar traducciones al inglés' },
  'Categorie omhoog': { en: 'Move category up', es: 'Subir categoría' },
  'Categorie omlaag': { en: 'Move category down', es: 'Bajar categoría' },
  'Hernoem': { en: 'Rename', es: 'Renombrar' },
  'Verwijder categorie': { en: 'Delete category', es: 'Eliminar categoría' },
  'Nieuwe taak...': { en: 'New task...', es: 'Nueva tarea...' },
  'Naam categorie...': { en: 'Category name...', es: 'Nombre de categoría...' },
  'Bijv. Zomer Sluitlijst': { en: 'E.g. Summer closing list', es: 'P. ej. Lista de cierre de verano' },
  'Opslaan mislukt': { en: 'Saving failed', es: 'No se pudo guardar' },
  'Alle taken hebben al een vertaling': { en: 'All tasks already have a translation', es: 'Todas las tareas ya tienen traducción' },
  'Vertalen lukte niet, probeer het zo opnieuw': { en: 'Translating failed, try again shortly', es: 'No se pudo traducir, inténtalo de nuevo' },
  'Verwijderen mislukt': { en: 'Deleting failed', es: 'No se pudo eliminar' },
  'Vul een taaknaam in': { en: 'Enter a task name', es: 'Introduce un nombre de tarea' },
  'Toevoegen mislukt': { en: 'Adding failed', es: 'No se pudo añadir' },
  'Naam is verplicht': { en: 'Name is required', es: 'El nombre es obligatorio' },
  'Naam bestaat al': { en: 'Name already exists', es: 'El nombre ya existe' },
  'Aanmaken mislukt': { en: 'Creating failed', es: 'No se pudo crear' },
  'Categorie bestaat al': { en: 'Category already exists', es: 'La categoría ya existe' },
  '{{n}} taak vertaald': { en: '{{n}} task translated', es: '{{n}} tarea traducida' },
  '{{n}} taken vertaald': { en: '{{n}} tasks translated', es: '{{n}} tareas traducidas' },
  'Lijst "{{x}}" actief': { en: 'List "{{x}}" active', es: 'Lista "{{x}}" activa' },
  'Admin panel geopend': { en: 'Admin panel opened', es: 'Panel de admin abierto' },
  'Onjuist wachtwoord': { en: 'Incorrect password', es: 'Contraseña incorrecta' },
  'Voer wachtwoord in': { en: 'Enter password', es: 'Introduce la contraseña' },
  'Admin Toegang': { en: 'Admin access', es: 'Acceso de admin' },
  'Voer het wachtwoord in om toegang te krijgen.': { en: 'Enter the password to get access.', es: 'Introduce la contraseña para acceder.' },
  'Bevestigen': { en: 'Confirm', es: 'Confirmar' },
  'Beheren': { en: 'Manage', es: 'Gestionar' },
  'Taak in {{x}}': { en: 'Task in {{x}}', es: 'Tarea en {{x}}' },
  'Nieuwe categorie': { en: 'New category', es: 'Nueva categoría' },
  // Vaste groepen in de bediening. De afdelings- en sorteersleutel blijven Nederlands.
  'Deel 1': { en: 'Part 1', es: 'Parte 1' },
  'Deel 2': { en: 'Part 2', es: 'Parte 2' },
  'Deel 3': { en: 'Part 3', es: 'Parte 3' },
  'Deel 1 - Bar Prep Check': { en: 'Part 1 - Bar prep check', es: 'Parte 1 - Revisar la preparación de la barra' },
  'Deel 2 - Bijvullen': { en: 'Part 2 - Restocking', es: 'Parte 2 - Reposición' },
  'Gezelligheid': { en: 'Atmosphere', es: 'Ambiente' },
  'Hygiëne': { en: 'Hygiene', es: 'Higiene' },
  'HYGIENE': { en: 'HYGIENE', es: 'HIGIENE' },
  'Binnen': { en: 'Inside', es: 'Interior' },
  'BINNEN': { en: 'INSIDE', es: 'INTERIOR' },
  'Terras': { en: 'Terrace', es: 'Terraza' },
  'TERRAS': { en: 'TERRACE', es: 'TERRAZA' },
  'BIJVULLEN (FIFO)': { en: 'RESTOCK (FIFO)', es: 'REPONER (FIFO)' },
  'LAATSTE LOODJES': { en: 'FINAL TASKS', es: 'ÚLTIMAS TAREAS' },
  'Overdracht': { en: 'Handover', es: 'Relevo' },
  'Algemeen': { en: 'General', es: 'General' },
  // Overdracht
  'Overdracht keuken': { en: 'Kitchen handover', es: 'Relevo de cocina' },
  'Overdracht bediening': { en: 'Front of house handover', es: 'Relevo de sala' },
  'Voor de volgende dienst': { en: 'For the next shift', es: 'Para el próximo turno' },
  'Kon overdracht niet opslaan': { en: 'Could not save handover', es: 'No se pudo guardar el relevo' },
  'Overdracht wissen': { en: 'Clear handover', es: 'Borrar relevo' },
  'Laatst bijgewerkt: {{x}}': { en: 'Last updated: {{x}}', es: 'Última actualización: {{x}}' },
  'Opslaan…': { en: 'Saving…', es: 'Guardando…' },
  'Opgeslagen': { en: 'Saved', es: 'Guardado' },
  'Noteer hier belangrijke informatie voor de volgende shift:\n• Speciale afspraken of afhalingen\n• Bijzonderheden van vandaag\n• Aandachtspunten voor straks': {
    en: 'Note important information for the next shift:\n• Special arrangements or pick-ups\n• Notable things today\n• Points of attention for later',
    es: 'Anota aquí la información importante para el próximo turno:\n• Acuerdos especiales o recogidas\n• Novedades de hoy\n• Puntos de atención para después',
  },
};

function vul(tekst: string, vars?: Record<string, string | number>): string {
  if (!vars) return tekst;
  return tekst.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? String(vars[k]) : `{{${k}}}`));
}

/** Vertaal een Nederlandse Foodbar-tekst naar de app-taal; onbekend of NL → origineel. */
export function vertaalFoodbar(nl: string, taal: string | undefined, vars?: Record<string, string | number>): string {
  const v = FOODBAR_TEKSTEN[nl];
  const doel = taal === 'en' || taal === 'es' ? (v?.[taal] ?? nl) : nl;
  return vul(doel, vars);
}

/** Dagkop voor een toekomstige datum, bv. "Maandag 23 dec" / "Monday 23 Dec" / "Lunes 23 dic". */
export function foodbarDagkop(datum: Date, taal: string | undefined): string | null {
  if (taal !== 'en' && taal !== 'es') return null;
  const s = format(datum, 'EEEE d MMM', { locale: taal === 'en' ? enGB : esLocale });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Korte datum in de header, bv. "fri 11 dec" / "vie 11 dic". */
export function foodbarKorteDatum(datum: Date, taal: string | undefined): string | null {
  if (taal !== 'en' && taal !== 'es') return null;
  return format(datum, 'EEE d MMM', { locale: taal === 'en' ? enGB : esLocale }).toLowerCase().replace(/\./g, '');
}

export function foodbarDatumTijd(datum: Date, taal: string | undefined): string {
  const loc = taal === 'en' ? 'en-GB' : taal === 'es' ? 'es-ES' : 'nl-NL';
  return datum.toLocaleString(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
}
