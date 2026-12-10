// Auto-generated. Per-entity form-enhancements config for "Aufnahmeantrag".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["anrede", "titel"], "cols": "2fr 1fr"}, {"row": ["vorname", "nachname"], "cols": "1fr 1fr"}, "geburtsname", {"row": ["geburtsdatum", "geburtsort"], "cols": "1fr 1fr"}, {"row": ["staatsangehoerigkeit", "beruf"], "cols": "1fr 1fr"}, {"row": ["strasse", "hausnummer"], "cols": "2fr 1fr"}, "adresszusatz", {"row": ["plz", "ort"], "cols": "1fr 2fr"}, "ortsteil", {"row": ["telefon_privat", "telefon_mobil"], "cols": "1fr 1fr"}, "email", "mitgliedsart", "abteilungen", "eintrittsdatum", "beitragszahlung", "kontoinhaber", {"row": ["iban", "bic"], "cols": "2fr 1fr"}, "bankname", "sepa_mandat", {"row": ["erziehungsberechtigter_vorname", "erziehungsberechtigter_nachname"], "cols": "1fr 1fr"}, "erziehungsberechtigter_telefon", {"row": ["notfallkontakt_vorname", "notfallkontakt_nachname"], "cols": "1fr 1fr"}, "notfallkontakt_telefon", {"row": ["spielerpass_vorhanden", "passnummer"], "cols": "1fr 1fr"}, "kleidergroesse", "einverstaendnis_datenschutz", "einverstaendnis_satzung", "einverstaendnis_fotos", "herkunft", "fruehere_mitgliedschaften", "aerztliche_bedenken", "bemerkungen"],
  defaults: {
    'eintrittsdatum': { kind: 'today' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
