/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'aufnahmeantrag';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "aufnahmeantrag": "titel" | "vorname" | "nachname" | "geburtsname" | "geburtsort" | "staatsangehoerigkeit" | "beruf" | "strasse" | "hausnummer" | "adresszusatz" | "plz" | "ort" | "ortsteil" | "telefon_privat" | "telefon_mobil" | "email" | "fruehere_mitgliedschaften" | "kontoinhaber" | "iban" | "bic" | "bankname" | "erziehungsberechtigter_vorname" | "erziehungsberechtigter_nachname" | "erziehungsberechtigter_telefon" | "passnummer" | "aerztliche_bedenken" | "notfallkontakt_vorname" | "notfallkontakt_nachname" | "notfallkontakt_telefon" | "herkunft" | "bemerkungen";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "aufnahmeantrag": never;
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "aufnahmeantrag": {
    "key": "aufnahmeantrag",
    "appId": "6b1a89f4dfe43251fdc428ab",
    "label": "Aufnahmeantrag",
    "pascal": "Aufnahmeantrag",
    "single": "AufnahmeantragEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "aufnahmeantrag": {
    "anrede": {
      "key": "anrede",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Anrede",
      "writable": true,
      "options": [
        "frau",
        "herr",
        "divers"
      ]
    },
    "titel": {
      "key": "titel",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Titel",
      "writable": true,
      "maxLength": 4000
    },
    "vorname": {
      "key": "vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "nachname": {
      "key": "nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "geburtsname": {
      "key": "geburtsname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Geburtsname",
      "writable": true,
      "maxLength": 4000
    },
    "geburtsdatum": {
      "key": "geburtsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Geburtsdatum",
      "writable": true,
      "autoComplete": "bday"
    },
    "geburtsort": {
      "key": "geburtsort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Geburtsort",
      "writable": true,
      "maxLength": 4000
    },
    "staatsangehoerigkeit": {
      "key": "staatsangehoerigkeit",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Staatsangehörigkeit",
      "writable": true,
      "maxLength": 4000
    },
    "beruf": {
      "key": "beruf",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Beruf",
      "writable": true,
      "maxLength": 4000
    },
    "strasse": {
      "key": "strasse",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Straße",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-line1"
    },
    "hausnummer": {
      "key": "hausnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Hausnummer",
      "writable": true,
      "maxLength": 4000
    },
    "adresszusatz": {
      "key": "adresszusatz",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Adresszusatz",
      "writable": true,
      "maxLength": 4000
    },
    "plz": {
      "key": "plz",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "PLZ",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "postal-code"
    },
    "ort": {
      "key": "ort",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Ort",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "ortsteil": {
      "key": "ortsteil",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Ortsteil",
      "writable": true,
      "maxLength": 4000
    },
    "telefon_privat": {
      "key": "telefon_privat",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon privat",
      "writable": true,
      "autoComplete": "tel"
    },
    "telefon_mobil": {
      "key": "telefon_mobil",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon mobil",
      "writable": true,
      "autoComplete": "tel"
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": true,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "abteilungen": {
      "key": "abteilungen",
      "fulltype": "multiplelookup/checkbox",
      "kind": "multilookup",
      "required": true,
      "label": "Gewünschte Abteilungen",
      "writable": true,
      "options": [
        "fussball",
        "handball",
        "leichtathletik",
        "turnen",
        "tischtennis",
        "badminton",
        "schwimmen",
        "volleyball",
        "basketball",
        "judo",
        "karate",
        "yoga",
        "seniorensport",
        "kinderturnen"
      ]
    },
    "mitgliedsart": {
      "key": "mitgliedsart",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Mitgliedsart",
      "writable": true,
      "options": [
        "erwachsener",
        "jugendlicher",
        "familie",
        "foerdermitglied",
        "ehrenmitglied_auf_antrag"
      ]
    },
    "eintrittsdatum": {
      "key": "eintrittsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Eintrittsdatum",
      "writable": true
    },
    "fruehere_mitgliedschaften": {
      "key": "fruehere_mitgliedschaften",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Frühere Vereinsmitgliedschaften",
      "writable": true
    },
    "beitragszahlung": {
      "key": "beitragszahlung",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Beitragszahlung",
      "writable": true,
      "options": [
        "jaehrlich",
        "halbjaehrlich"
      ]
    },
    "kontoinhaber": {
      "key": "kontoinhaber",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Kontoinhaber",
      "writable": true,
      "maxLength": 4000
    },
    "iban": {
      "key": "iban",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "IBAN",
      "writable": true,
      "maxLength": 4000
    },
    "bic": {
      "key": "bic",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "BIC",
      "writable": true,
      "maxLength": 4000
    },
    "bankname": {
      "key": "bankname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Bankname",
      "writable": true,
      "maxLength": 4000
    },
    "sepa_mandat": {
      "key": "sepa_mandat",
      "fulltype": "bool",
      "kind": "bool",
      "required": true,
      "label": "Ich ermächtige den Verein Grün-Weiß Süd, Zahlungen von meinem Konto mittels Lastschrift einzuziehen, und weise mein Kreditinstitut an, die Lastschriften einzulösen",
      "writable": true
    },
    "erziehungsberechtigter_vorname": {
      "key": "erziehungsberechtigter_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Vorname des Erziehungsberechtigten",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "erziehungsberechtigter_nachname": {
      "key": "erziehungsberechtigter_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Nachname des Erziehungsberechtigten",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "erziehungsberechtigter_telefon": {
      "key": "erziehungsberechtigter_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon des Erziehungsberechtigten",
      "writable": true,
      "autoComplete": "tel"
    },
    "spielerpass_vorhanden": {
      "key": "spielerpass_vorhanden",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Spielerpass vorhanden",
      "writable": true
    },
    "passnummer": {
      "key": "passnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Passnummer",
      "writable": true,
      "maxLength": 4000
    },
    "aerztliche_bedenken": {
      "key": "aerztliche_bedenken",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Ärztliche Bedenken",
      "writable": true
    },
    "notfallkontakt_vorname": {
      "key": "notfallkontakt_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Notfallkontakt Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "notfallkontakt_nachname": {
      "key": "notfallkontakt_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Notfallkontakt Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "notfallkontakt_telefon": {
      "key": "notfallkontakt_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Notfallkontakt Telefon",
      "writable": true,
      "autoComplete": "tel"
    },
    "kleidergroesse": {
      "key": "kleidergroesse",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Kleidergröße",
      "writable": true,
      "options": [
        "gr_116",
        "gr_128",
        "gr_140",
        "gr_152",
        "gr_164",
        "xs",
        "s",
        "m",
        "l",
        "xl",
        "xxl",
        "xxxl"
      ]
    },
    "einverstaendnis_fotos": {
      "key": "einverstaendnis_fotos",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Ich bin damit einverstanden, dass Fotos von mir auf der Webseite des Vereins veröffentlicht werden",
      "writable": true
    },
    "einverstaendnis_datenschutz": {
      "key": "einverstaendnis_datenschutz",
      "fulltype": "bool",
      "kind": "bool",
      "required": true,
      "label": "Ich bin mit der Verarbeitung meiner Daten gemäß Datenschutzerklärung einverstanden",
      "writable": true
    },
    "einverstaendnis_satzung": {
      "key": "einverstaendnis_satzung",
      "fulltype": "bool",
      "kind": "bool",
      "required": true,
      "label": "Ich erkenne die Satzung des Vereins an",
      "writable": true
    },
    "herkunft": {
      "key": "herkunft",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Wie haben Sie von uns erfahren?",
      "writable": true,
      "maxLength": 4000
    },
    "bemerkungen": {
      "key": "bemerkungen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    },
    "unterschrift": {
      "key": "unterschrift",
      "fulltype": "file",
      "kind": "file",
      "required": true,
      "label": "Unterschrift mit dem Finger",
      "writable": false
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "aufnahmeantrag": [
    {
      "kind": "choice",
      "field": "anrede",
      "count": 3
    },
    {
      "kind": "choice",
      "field": "mitgliedsart",
      "count": 5
    },
    {
      "kind": "choice",
      "field": "beitragszahlung",
      "count": 2
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "aufnahmeantrag": [
    "vorname",
    "nachname"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
