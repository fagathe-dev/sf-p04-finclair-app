// =============================================================================
// GlossaryModal — Glossaire contextuel dans une fenêtre native <dialog> (RF-03.1)
// -----------------------------------------------------------------------------
// Tout déclencheur [data-glossary="<slug>"] (<button class="fc-glossary-trigger">,
// ou lien) ouvre la fenêtre (délégation, un seul écouteur) : définition courte,
// exemple chiffré, lien vers la fiche (data-glossary-url, ou href d'un lien).
// Un lien cliqué avec Ctrl / Cmd / Maj s'ouvre normalement.
// Le focus revient au déclencheur à la fermeture ; Échap ferme nativement.
// =============================================================================

interface GlossaryEntry {
  slug: string;
  term: string;
  definition: string;
  example: string;
  url: string;
}

const PLACEHOLDER = 'slug-placeholder';
const cache = new Map<string, Promise<GlossaryEntry>>();

let trigger: HTMLElement | null = null;
let listening = false;

const fetchEntry = (apiUrl: string, slug: string): Promise<GlossaryEntry> => {
  const cached = cache.get(slug);
  if (cached) return cached;

  const request = fetch(apiUrl.replace(PLACEHOLDER, encodeURIComponent(slug)), { headers: { Accept: 'application/json' } }).then(
    (response) => (response.ok ? (response.json() as Promise<GlossaryEntry>) : Promise.reject(new Error(`HTTP ${response.status}`))),
  );
  request.catch(() => cache.delete(slug));
  cache.set(slug, request);
  return request;
};

const fill = (dialog: HTMLDialogElement, entry: Partial<GlossaryEntry>, fallbackUrl: string): void => {
  const title = dialog.querySelector<HTMLElement>('[data-glossary-title]');
  const definition = dialog.querySelector<HTMLElement>('[data-glossary-definition]');
  const exampleBox = dialog.querySelector<HTMLElement>('[data-glossary-example-box]');
  const example = dialog.querySelector<HTMLElement>('[data-glossary-example]');
  const link = dialog.querySelector<HTMLAnchorElement>('[data-glossary-link]');

  if (title) title.textContent = entry.term ?? 'Glossaire';
  if (definition) definition.textContent = entry.definition ?? '';
  if (example) example.textContent = entry.example ?? '';
  if (exampleBox) exampleBox.hidden = !entry.example;
  if (link) link.href = entry.url ?? fallbackUrl;
};

const open = async (dialog: HTMLDialogElement, element: HTMLElement): Promise<void> => {
  const slug = element.dataset.glossary ?? '';
  const href = element.dataset.glossaryUrl ?? element.getAttribute('href') ?? `/glossaire/${slug}/`;
  trigger = element;

  fill(dialog, { term: element.textContent.trim() || 'Glossaire', definition: 'Chargement de la définition…' }, href);
  if (!dialog.open) {
    dialog.showModal();
    dialog.dispatchEvent(new CustomEvent('ds:open', { bubbles: true }));
  }

  try {
    fill(dialog, await fetchEntry(dialog.dataset.apiUrl ?? '', slug), href);
  } catch {
    fill(dialog, { term: 'Définition indisponible', definition: 'La définition n\'a pas pu être chargée. Consultez la fiche complète du glossaire.' }, href);
  }
};

const close = (dialog: HTMLDialogElement): void => {
  if (dialog.open) {
    dialog.close();
    dialog.dispatchEvent(new CustomEvent('ds:close', { bubbles: true }));
  }
};

export const initGlossaryModal = (): void => {
  const dialog = document.querySelector<HTMLDialogElement>('[data-glossary-dialog]');
  if (!dialog || listening) return;
  listening = true;

  document.addEventListener('click', (event) => {
    const mouse = event as MouseEvent;
    const element = (event.target as Element | null)?.closest<HTMLElement>('[data-glossary]');
    if (!element || mouse.ctrlKey || mouse.metaKey || mouse.shiftKey || mouse.button !== 0) return;

    event.preventDefault();
    void open(dialog, element);
  });

  dialog.addEventListener('click', (event) => {
    // Clic sur le fond (hors du contenu) ou sur un bouton de fermeture
    if (event.target === dialog || (event.target as Element).closest('[data-glossary-close]')) close(dialog);
  });

  dialog.addEventListener('close', () => {
    trigger?.focus();
    trigger = null;
  });
};
