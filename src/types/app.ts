import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Aufnahmeantrag {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anrede?: LookupValue;
    titel?: string;
    vorname?: string;
    nachname?: string;
    geburtsname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    geburtsort?: string;
    staatsangehoerigkeit?: string;
    beruf?: string;
    strasse?: string;
    hausnummer?: string;
    adresszusatz?: string;
    plz?: string;
    ort?: string;
    ortsteil?: string;
    telefon_privat?: string;
    telefon_mobil?: string;
    email?: string;
    abteilungen?: LookupValue[];
    mitgliedsart?: LookupValue;
    eintrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    fruehere_mitgliedschaften?: string;
    beitragszahlung?: LookupValue;
    kontoinhaber?: string;
    iban?: string;
    bic?: string;
    bankname?: string;
    sepa_mandat?: boolean;
    erziehungsberechtigter_vorname?: string;
    erziehungsberechtigter_nachname?: string;
    erziehungsberechtigter_telefon?: string;
    spielerpass_vorhanden?: boolean;
    passnummer?: string;
    aerztliche_bedenken?: string;
    notfallkontakt_vorname?: string;
    notfallkontakt_nachname?: string;
    notfallkontakt_telefon?: string;
    kleidergroesse?: LookupValue;
    einverstaendnis_fotos?: boolean;
    einverstaendnis_datenschutz?: boolean;
    einverstaendnis_satzung?: boolean;
    herkunft?: string;
    bemerkungen?: string;
    unterschrift?: string;
  };
}

export const APP_IDS = {
  AUFNAHMEANTRAG: '6b1a89f4dfe43251fdc428ab',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'aufnahmeantrag': {
    anrede: [{ key: "frau", get label() { return lookupLabel('aufnahmeantrag', 'anrede', "frau") ?? "Frau"; } }, { key: "herr", get label() { return lookupLabel('aufnahmeantrag', 'anrede', "herr") ?? "Herr"; } }, { key: "divers", get label() { return lookupLabel('aufnahmeantrag', 'anrede', "divers") ?? "Divers"; } }],
    abteilungen: [{ key: "fussball", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "fussball") ?? "Fußball"; } }, { key: "handball", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "handball") ?? "Handball"; } }, { key: "leichtathletik", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "leichtathletik") ?? "Leichtathletik"; } }, { key: "turnen", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "turnen") ?? "Turnen"; } }, { key: "tischtennis", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "tischtennis") ?? "Tischtennis"; } }, { key: "badminton", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "badminton") ?? "Badminton"; } }, { key: "schwimmen", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "schwimmen") ?? "Schwimmen"; } }, { key: "volleyball", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "volleyball") ?? "Volleyball"; } }, { key: "basketball", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "basketball") ?? "Basketball"; } }, { key: "judo", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "judo") ?? "Judo"; } }, { key: "karate", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "karate") ?? "Karate"; } }, { key: "yoga", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "yoga") ?? "Yoga"; } }, { key: "seniorensport", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "seniorensport") ?? "Seniorensport"; } }, { key: "kinderturnen", get label() { return lookupLabel('aufnahmeantrag', 'abteilungen', "kinderturnen") ?? "Kinderturnen"; } }],
    mitgliedsart: [{ key: "erwachsener", get label() { return lookupLabel('aufnahmeantrag', 'mitgliedsart', "erwachsener") ?? "Erwachsener"; } }, { key: "jugendlicher", get label() { return lookupLabel('aufnahmeantrag', 'mitgliedsart', "jugendlicher") ?? "Jugendlicher"; } }, { key: "familie", get label() { return lookupLabel('aufnahmeantrag', 'mitgliedsart', "familie") ?? "Familie"; } }, { key: "foerdermitglied", get label() { return lookupLabel('aufnahmeantrag', 'mitgliedsart', "foerdermitglied") ?? "Fördermitglied"; } }, { key: "ehrenmitglied_auf_antrag", get label() { return lookupLabel('aufnahmeantrag', 'mitgliedsart', "ehrenmitglied_auf_antrag") ?? "Ehrenmitglied auf Antrag"; } }],
    beitragszahlung: [{ key: "jaehrlich", get label() { return lookupLabel('aufnahmeantrag', 'beitragszahlung', "jaehrlich") ?? "Jährlich"; } }, { key: "halbjaehrlich", get label() { return lookupLabel('aufnahmeantrag', 'beitragszahlung', "halbjaehrlich") ?? "Halbjährlich"; } }],
    kleidergroesse: [{ key: "gr_116", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "gr_116") ?? "116"; } }, { key: "gr_128", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "gr_128") ?? "128"; } }, { key: "gr_140", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "gr_140") ?? "140"; } }, { key: "gr_152", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "gr_152") ?? "152"; } }, { key: "gr_164", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "gr_164") ?? "164"; } }, { key: "xs", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "xs") ?? "XS"; } }, { key: "s", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "s") ?? "S"; } }, { key: "m", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "m") ?? "M"; } }, { key: "l", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "l") ?? "L"; } }, { key: "xl", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "xl") ?? "XL"; } }, { key: "xxl", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "xxl") ?? "XXL"; } }, { key: "xxxl", get label() { return lookupLabel('aufnahmeantrag', 'kleidergroesse', "xxxl") ?? "3XL"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'aufnahmeantrag': {
    'anrede': 'lookup/radio',
    'titel': 'string/text',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsname': 'string/text',
    'geburtsdatum': 'date/date',
    'geburtsort': 'string/text',
    'staatsangehoerigkeit': 'string/text',
    'beruf': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'adresszusatz': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'ortsteil': 'string/text',
    'telefon_privat': 'string/tel',
    'telefon_mobil': 'string/tel',
    'email': 'string/email',
    'abteilungen': 'multiplelookup/checkbox',
    'mitgliedsart': 'lookup/radio',
    'eintrittsdatum': 'date/date',
    'fruehere_mitgliedschaften': 'string/textarea',
    'beitragszahlung': 'lookup/radio',
    'kontoinhaber': 'string/text',
    'iban': 'string/text',
    'bic': 'string/text',
    'bankname': 'string/text',
    'sepa_mandat': 'bool',
    'erziehungsberechtigter_vorname': 'string/text',
    'erziehungsberechtigter_nachname': 'string/text',
    'erziehungsberechtigter_telefon': 'string/tel',
    'spielerpass_vorhanden': 'bool',
    'passnummer': 'string/text',
    'aerztliche_bedenken': 'string/textarea',
    'notfallkontakt_vorname': 'string/text',
    'notfallkontakt_nachname': 'string/text',
    'notfallkontakt_telefon': 'string/tel',
    'kleidergroesse': 'lookup/select',
    'einverstaendnis_fotos': 'bool',
    'einverstaendnis_datenschutz': 'bool',
    'einverstaendnis_satzung': 'bool',
    'herkunft': 'string/text',
    'bemerkungen': 'string/textarea',
    'unterschrift': 'file',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAufnahmeantrag = StripLookup<Aufnahmeantrag['fields']>;