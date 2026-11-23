// =============================================================================
// ContactFormUI — Formulaire de contact adaptatif (RF-05, RG-12)
// -----------------------------------------------------------------------------
// - n'affiche que les champs du motif choisi (data-contact-fields, fourni par le serveur) ;
// - validation côté client identique aux règles serveur (e-mail, https, 20-3000 caractères,
//   consentement) — le serveur reste la référence ;
// - brouillon conservé dans le localStorage (core-ts), effacé après l'envoi.
// =============================================================================

import { StorageService } from 'core-ts';

const DRAFT_KEY = 'finclair.contact-draft';
const MESSAGE_MIN = 20;
const MESSAGE_MAX = 3000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldMap = Record<string, string[]>;

const fieldOf = (form: HTMLFormElement, name: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null =>
  form.querySelector(`[name$="[${CSS.escape(name)}]"]`);

const rowOf = (form: HTMLFormElement, name: string): HTMLElement | null => form.querySelector(`[data-contact-field="${CSS.escape(name)}"]`);

export const initContactForm = (): void => {
  const form = document.querySelector<HTMLFormElement>('form[data-contact-form]');
  if (!form) return;

  const fieldsBySubject = JSON.parse(form.dataset.contactFields ?? '{}') as FieldMap;
  const optional = [...new Set(Object.values(fieldsBySubject).flat())];
  const subject = form.querySelector<HTMLSelectElement>('[data-contact-subject]');
  const message = form.querySelector<HTMLTextAreaElement>('[data-contact-message]');
  const counter = form.querySelector<HTMLElement>('[data-contact-counter]');
  const storage = new StorageService('local');

  // --- Champs conditionnels selon le motif
  const toggleFields = (): void => {
    const visible = fieldsBySubject[subject?.value ?? ''] ?? [];
    optional.forEach((name) => {
      const row = rowOf(form, name);
      if (row) row.hidden = !visible.includes(name);
    });
  };

  // --- Compteur de caractères du message
  const updateCounter = (): void => {
    if (!message || !counter) return;
    const length = message.value.trim().length;
    counter.textContent = `${length} / ${MESSAGE_MAX} caractères${length > 0 && length < MESSAGE_MIN ? ` (minimum ${MESSAGE_MIN})` : ''}`;
  };

  // --- Brouillon local
  const draftable = (): Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> =>
    [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input[name], select[name], textarea[name]')].filter(
      (element) => !/(_token|fax_number|consent)\]$/.test(element.name) && element.type !== 'hidden',
    );

  if (form.dataset.contactSent === '1') {
    storage.remove(DRAFT_KEY);
  } else {
    const draft = storage.get(DRAFT_KEY) as Record<string, string> | null;
    if (draft) {
      draftable().forEach((element) => {
        if (!element.value && typeof draft[element.name] === 'string') element.value = draft[element.name] as string;
      });
    }
  }

  let timer = 0;
  form.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const values: Record<string, string> = {};
      draftable().forEach((element) => (values[element.name] = element.value));
      storage.set(DRAFT_KEY, values);
    }, 400);
    updateCounter();
  });

  subject?.addEventListener('change', toggleFields);
  toggleFields();
  updateCounter();

  // --- Validation côté client
  form.addEventListener('submit', (event) => {
    const errors = validate(form, fieldsBySubject[subject?.value ?? ''] ?? []);
    form.querySelectorAll('.is-invalid').forEach((element) => { element.classList.remove('is-invalid'); });
    form.querySelectorAll('[data-client-error]').forEach((element) => { element.remove(); });

    if (errors.length === 0) return;

    event.preventDefault();
    errors.forEach(({ name, message: text }) => {
      const field = fieldOf(form, name);
      if (!field) return;
      field.classList.add('is-invalid');
      field.setAttribute('aria-invalid', 'true');
      const feedback = document.createElement('div');
      feedback.className = 'invalid-feedback d-block';
      feedback.dataset.clientError = '';
      feedback.id = `${field.id}-client-error`;
      feedback.textContent = text;
      field.setAttribute('aria-describedby', feedback.id);
      (field.closest('.form-check') ?? field).after(feedback);
    });
    fieldOf(form, errors[0]?.name ?? '')?.focus();
  });
};

const validate = (form: HTMLFormElement, specific: string[]): Array<{ name: string; message: string }> => {
  const errors: Array<{ name: string; message: string }> = [];
  const value = (name: string): string => (fieldOf(form, name)?.value ?? '').trim();
  const required = (name: string, text: string): void => {
    if (value(name) === '') errors.push({ name, message: text });
  };

  required('subject', 'Choisissez le motif de votre demande.');
  required('fullName', 'Indiquez vos nom et prénom.');
  if (!EMAIL_PATTERN.test(value('email'))) errors.push({ name: 'email', message: 'Cette adresse e-mail n\'est pas valide.' });

  if (specific.includes('company')) required('company', 'Indiquez votre société ou marque.');
  if (specific.includes('website') && !/^https:\/\/[^\s.]+\.[^\s]+$/.test(value('website'))) {
    errors.push({ name: 'website', message: 'L\'URL doit commencer par https://.' });
  }
  if (specific.includes('partnershipType')) required('partnershipType', 'Choisissez le type de partenariat.');
  if (specific.includes('pageUrl')) required('pageUrl', 'Indiquez l\'URL du simulateur ou du guide concerné.');

  const length = value('message').length;
  if (length < MESSAGE_MIN || length > MESSAGE_MAX) {
    errors.push({ name: 'message', message: `Votre message doit contenir entre ${MESSAGE_MIN} et ${MESSAGE_MAX} caractères.` });
  }

  const consent = fieldOf(form, 'consent') as HTMLInputElement | null;
  if (consent && !consent.checked) errors.push({ name: 'consent', message: 'Vous devez accepter le traitement de vos données.' });

  return errors;
};
