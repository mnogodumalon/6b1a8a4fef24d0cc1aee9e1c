/**
 * AufnahmeantragDialog — pre-generated create/edit dialog for Aufnahmeantrag.
 *
 * Props: open, onClose, onSubmit(fields) => Promise<void>, defaultValues?,
 * recordId? (pass when EDITING — enables the attachments section),
 * enablePhotoScan?, enablePhotoLocation?.
 *
 * defaultValues is SHAPE-TOLERANT and its prop type is the EXPORTED
 * AufnahmeantragDialogDefaults — NOT the entity field type: lookup fields accept
 * the bare KEY string (or LookupValue), applookup fields the bare record id
 * (or record URL); the dialog normalizes. Type prefill STATE with the export:
 *  ❌ useState<Partial<Aufnahmeantrag['fields']>>({ … })   // LookupValue fields reject string prefills (TS2322)
 *  ✓ useState<AufnahmeantragDialogDefaults | undefined>(undefined)
 */
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { Aufnahmeantrag, LookupValue, CreateAufnahmeantrag } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, uploadFile, getUserProfile } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ComputedContext } from '@/config/form-enhancements/types';
import { applyFieldOrder, flattenFieldOrder, applyDefaults, evalComputed, numberInputProps, clampNumberValue, classifyComputed, extractApplookupRefs, mergeApplookupRefs, resolveApplookupRef, dialogLabel, dropHidden } from '@/config/form-enhancements/types';
import { formEnhancements, computedDeps, computedApplookupRefs } from '@/config/form-enhancements/Aufnahmeantrag';
import { AttachmentsSection } from '@/components/AttachmentsSection';
import { requiredMessage } from '@/lib/journey/messages';
import { t, appLabel, fieldLabel, lookupLabel, localeTag, CURRENCY } from '@/i18n';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/DatePicker';
import { Checkbox } from '@/components/ui/checkbox';
import { IconAlertCircle, IconCamera, IconChevronDown, IconCircleCheck, IconClipboard, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromInput, extractPhotoMeta, reverseGeocode, dataUriToBlob } from '@/lib/ai';
import { lookupKey, lookupKeys } from '@/lib/formatters';

/** Widened prefill type for AufnahmeantragDialog.defaultValues — see file header. */
export type AufnahmeantragDialogDefaults = Omit<Aufnahmeantrag['fields'], 'anrede' | 'abteilungen' | 'mitgliedsart' | 'beitragszahlung' | 'kleidergroesse'> & {
    anrede?: LookupValue | string;
    abteilungen?: (LookupValue | string)[];
    mitgliedsart?: LookupValue | string;
    beitragszahlung?: LookupValue | string;
    kleidergroesse?: LookupValue | string;
  };

interface AufnahmeantragDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Aufnahmeantrag['fields']) => Promise<void>;
  /** SHAPE-TOLERANT: lookup fields accept the bare key (string) or the
   *  LookupValue object; applookup fields the bare record id or the full
   *  record URL — the dialog normalizes both. */
  defaultValues?: AufnahmeantragDialogDefaults;
  /** Record id when editing — enables the attachments section. Omit on create. */
  recordId?: string;
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

// defaultValues are SHAPE-TOLERANT: the dialog resolves bare lookup keys via
// its own options and bare record ids via the field's target app — consumers
// never carry the LookupValue/record-URL shape in their head.
const NORMALIZE_LOOKUPS: Record<string, readonly { key: string; label: string }[]> = {
  anrede: LOOKUP_OPTIONS['aufnahmeantrag']?.['anrede'] ?? [],
  abteilungen: LOOKUP_OPTIONS['aufnahmeantrag']?.['abteilungen'] ?? [],
  mitgliedsart: LOOKUP_OPTIONS['aufnahmeantrag']?.['mitgliedsart'] ?? [],
  beitragszahlung: LOOKUP_OPTIONS['aufnahmeantrag']?.['beitragszahlung'] ?? [],
  kleidergroesse: LOOKUP_OPTIONS['aufnahmeantrag']?.['kleidergroesse'] ?? [],
};
function normalizeDefaults(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const [k, opts] of Object.entries(NORMALIZE_LOOKUPS)) {
    const v = out[k];
    if (typeof v === 'string') out[k] = opts.find(o => o.key === v) ?? { key: v, label: v };
    else if (Array.isArray(v)) out[k] = v.map(x => (typeof x === 'string' ? opts.find(o => o.key === x) ?? { key: x, label: x } : x));
  }
  return out;
}

export function AufnahmeantragDialog({ open, onClose, onSubmit, defaultValues, recordId, enablePhotoScan = true, enablePhotoLocation = true }: AufnahmeantragDialogProps) {
  const [fields, setFields] = useState<Partial<Aufnahmeantrag['fields']>>({});
  const [saving, setSaving] = useState(false);
  const normalizedDefaults = useMemo<Record<string, unknown> | undefined>(
    () => (defaultValues ? normalizeDefaults(defaultValues as Record<string, unknown>) : undefined),
    [defaultValues],
  );
  // Dirty-tracking: in edit-mode the Speichern button is disabled until the
  // user actually changes something. JSON.stringify is good enough for our
  // fields (plain values + LookupValue objects + string arrays).
  const isDirty = useMemo(() => {
    if (!normalizedDefaults) return true;  // create-mode: always allow submit
    try {
      return JSON.stringify(fields) !== JSON.stringify(normalizedDefaults);
    } catch {
      return true;
    }
  }, [fields, normalizedDefaults]);
  // Fields the plan assigns to a tool (empty without a plan).
  const SYSTEM_ASSIGNED: string[] = [];
  const PLAN_CREATE_PRESETS: Partial<CreateAufnahmeantrag> = {};
  const [showErrors, setShowErrors] = useState(false);
  const REQUIRED_FIELDS = ['anrede', 'vorname', 'nachname', 'geburtsdatum', 'strasse', 'hausnummer', 'plz', 'ort', 'email', 'abteilungen', 'mitgliedsart', 'eintrittsdatum', 'beitragszahlung', 'kontoinhaber', 'iban', 'sepa_mandat', 'einverstaendnis_datenschutz', 'einverstaendnis_satzung', 'unterschrift'] as const;
  const missingRequired = REQUIRED_FIELDS.filter(k => {
    const v = (fields as Record<string, unknown>)[k];
    return v == null || v === '' || (Array.isArray(v) && v.length === 0);
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [aiText, setAiText] = useState('');

  // Computed-field plumbing. Pure no-op when formEnhancements.computed is {}.
  // The number renderer uses computedValues only as a fallback when the user
  // hasn't typed anything — clearing the input always restores the computation.
  // computedContext exposes applookup list props so { kind: 'applookup', ... }
  // operands can resolve to numeric fields on the target record.
  const computedContext = useMemo<ComputedContext>(() => ({
    lookupLists: {
    },
  }), []);
  const computedValues = useMemo<Record<string, number | null>>(() => {
    let out: Record<string, number | null> = {};
    const entries = Object.entries(formEnhancements.computed);
    for (let i = 0; i < 5; i++) {
      const merged: Record<string, unknown> = { ...(fields as Record<string, unknown>) };
      for (const [k, v] of Object.entries(out)) {
        if (v === null) continue;
        const cur = merged[k];
        if (cur === undefined || cur === null || cur === '') merged[k] = v;
      }
      const next: Record<string, number | null> = {};
      let changed = false;
      for (const [key, spec] of entries) {
        const v = evalComputed(spec, merged, computedContext);
        next[key] = v;
        if (v !== out[key]) changed = true;
      }
      out = next;
      if (!changed) break;
    }
    return out;
  }, [fields, computedContext]);

  useEffect(() => {
    if (open) {
      setFields(applyDefaults({ ...(recordId ? {} : normalizeDefaults(PLAN_CREATE_PRESETS)), ...(normalizedDefaults ?? {}) }, formEnhancements.defaults) as Partial<Aufnahmeantrag['fields']>);
      setPreview(null);
      setScanSuccess(false);
      setAiText('');
      setSubmitError(null);
    }
  }, [open, normalizedDefaults]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  // Submit errors surface IN the dialog (it is modal — a banner in the page
  // body would be hidden behind it). A consumer onSubmit that THROWS (the
  // documented "throw to prevent closing" validation pattern) lands here:
  // the dialog stays open, nothing is saved, the message is visible.
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (missingRequired.length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      // Fill empty number slots from computed values; user-typed values always win.
      // CRITICAL: only backend-mapped keys may be backfilled. Virtual computeds
      // (sub-agent invents `_netto`, `_bestellung_gesamtbetrag` etc. for the
      // "Berechnungen" display) have no backend counterpart — writing them
      // triggers a 422 from the Living-Apps API ("field does not exist").
      const merged = { ...fields };
      for (const [key, val] of Object.entries(computedValues)) {
        if (val === null) continue;
        if (!backendFieldSet.has(key)) continue;
        const cur = (merged as Record<string, unknown>)[key];
        if (cur === undefined || cur === null || cur === '') {
          (merged as Record<string, unknown>)[key] = val;
        }
      }
      const clean = cleanFieldsForApi(merged, 'aufnahmeantrag');
      await onSubmit(clean as Aufnahmeantrag['fields']);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error && err.message ? err.message : t('submit_error'));
    } finally {
      setSaving(false);
    }
  }

  async function handleAiExtract(file?: File) {
    if (!file && !aiText.trim()) return;
    setScanning(true);
    setScanSuccess(false);
    try {
      let uri: string | undefined;
      let gps: { latitude: number; longitude: number } | null = null;
      let geoAddr = '';
      const parts: string[] = [];
      if (file) {
        const [dataUri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
        uri = dataUri;
        if (file.type.startsWith('image/')) setPreview(uri);
        gps = enablePhotoLocation ? meta?.gps ?? null : null;
        if (gps) {
          geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
          parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
          if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
        }
        if (meta?.dateTime) {
          parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
        }
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "anrede": LookupValue | null, // Anrede (select one key: "frau" | "herr" | "divers") mapping: frau=Frau, herr=Herr, divers=Divers\n  "titel": string | null, // Titel\n  "vorname": string | null, // Vorname\n  "nachname": string | null, // Nachname\n  "geburtsname": string | null, // Geburtsname\n  "geburtsdatum": string | null, // YYYY-MM-DD\n  "geburtsort": string | null, // Geburtsort\n  "staatsangehoerigkeit": string | null, // Staatsangehörigkeit\n  "beruf": string | null, // Beruf\n  "strasse": string | null, // Straße\n  "hausnummer": string | null, // Hausnummer\n  "adresszusatz": string | null, // Adresszusatz\n  "plz": string | null, // PLZ\n  "ort": string | null, // Ort\n  "ortsteil": string | null, // Ortsteil\n  "telefon_privat": string | null, // Telefon privat\n  "telefon_mobil": string | null, // Telefon mobil\n  "email": string | null, // E-Mail\n  "abteilungen": LookupValue[] | null, // Gewünschte Abteilungen (select one or more keys: "fussball" | "handball" | "leichtathletik" | "turnen" | "tischtennis" | "badminton" | "schwimmen" | "volleyball" | "basketball" | "judo" | "karate" | "yoga" | "seniorensport" | "kinderturnen") mapping: fussball=Fußball, handball=Handball, leichtathletik=Leichtathletik, turnen=Turnen, tischtennis=Tischtennis, badminton=Badminton, schwimmen=Schwimmen, volleyball=Volleyball, basketball=Basketball, judo=Judo, karate=Karate, yoga=Yoga, seniorensport=Seniorensport, kinderturnen=Kinderturnen\n  "mitgliedsart": LookupValue | null, // Mitgliedsart (select one key: "erwachsener" | "jugendlicher" | "familie" | "foerdermitglied" | "ehrenmitglied_auf_antrag") mapping: erwachsener=Erwachsener, jugendlicher=Jugendlicher, familie=Familie, foerdermitglied=Fördermitglied, ehrenmitglied_auf_antrag=Ehrenmitglied auf Antrag\n  "eintrittsdatum": string | null, // YYYY-MM-DD\n  "fruehere_mitgliedschaften": string | null, // Frühere Vereinsmitgliedschaften\n  "beitragszahlung": LookupValue | null, // Beitragszahlung (select one key: "jaehrlich" | "halbjaehrlich") mapping: jaehrlich=Jährlich, halbjaehrlich=Halbjährlich\n  "kontoinhaber": string | null, // Kontoinhaber\n  "iban": string | null, // IBAN\n  "bic": string | null, // BIC\n  "bankname": string | null, // Bankname\n  "sepa_mandat": boolean | null, // Ich ermächtige den Verein Grün-Weiß Süd, Zahlungen von meinem Konto mittels Lastschrift einzuziehen, und weise mein Kreditinstitut an, die Lastschriften einzulösen\n  "erziehungsberechtigter_vorname": string | null, // Vorname des Erziehungsberechtigten\n  "erziehungsberechtigter_nachname": string | null, // Nachname des Erziehungsberechtigten\n  "erziehungsberechtigter_telefon": string | null, // Telefon des Erziehungsberechtigten\n  "spielerpass_vorhanden": boolean | null, // Spielerpass vorhanden\n  "passnummer": string | null, // Passnummer\n  "aerztliche_bedenken": string | null, // Ärztliche Bedenken\n  "notfallkontakt_vorname": string | null, // Notfallkontakt Vorname\n  "notfallkontakt_nachname": string | null, // Notfallkontakt Nachname\n  "notfallkontakt_telefon": string | null, // Notfallkontakt Telefon\n  "kleidergroesse": LookupValue | null, // Kleidergröße (select one key: "gr_116" | "gr_128" | "gr_140" | "gr_152" | "gr_164" | "xs" | "s" | "m" | "l" | "xl" | "xxl" | "xxxl") mapping: gr_116=116, gr_128=128, gr_140=140, gr_152=152, gr_164=164, xs=XS, s=S, m=M, l=L, xl=XL, xxl=XXL, xxxl=3XL\n  "einverstaendnis_fotos": boolean | null, // Ich bin damit einverstanden, dass Fotos von mir auf der Webseite des Vereins veröffentlicht werden\n  "einverstaendnis_datenschutz": boolean | null, // Ich bin mit der Verarbeitung meiner Daten gemäß Datenschutzerklärung einverstanden\n  "einverstaendnis_satzung": boolean | null, // Ich erkenne die Satzung des Vereins an\n  "herkunft": string | null, // Wie haben Sie von uns erfahren?\n  "bemerkungen": string | null, // Bemerkungen\n}`;
      const raw = await extractFromInput<Record<string, unknown>>(schema, {
        dataUri: uri,
        userText: aiText.trim() || undefined,
        photoContext,
        intent: DIALOG_INTENT,
      });
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        for (const [k, v] of Object.entries(raw)) {
          if (v != null) merged[k] = v;
        }
        return merged as Partial<Aufnahmeantrag['fields']>;
      });
      // Upload scanned file to file fields
      if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
        try {
          const blob = dataUriToBlob(uri!);
          const fileUrl = await uploadFile(blob, file.name);
          setFields(prev => ({ ...prev, unterschrift: fileUrl }));
        } catch (uploadErr) {
          console.error('File upload failed:', uploadErr);
        }
      }
      setAiText('');
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error(`${t('scan_error')}:`, err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleAiExtract(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handleAiExtract(file);
    }
  }, []);

  // EDIT is a record, not a prefill: openCreate(defaults) used to read „bearbeiten“
  // (acceptance 4, L-42) because the title keyed on defaultValues
  const DIALOG_INTENT = recordId
    ? (formEnhancements.title?.edit ?? t('edit_entity', { entity: appLabel('aufnahmeantrag') }))
    : (formEnhancements.title?.create ?? t('new_entity', { entity: appLabel('aufnahmeantrag') }));
  // the dialog's word for a field — the config may rename it (S-3)
  const labelFor = (k: string) => dialogLabel(formEnhancements, k, fieldLabel('aufnahmeantrag', k));

  const fieldBlocks: Record<string, React.ReactNode> = {
    'anrede': (
      <div key="anrede" className="space-y-1.5">
        <Label htmlFor="anrede">{labelFor('anrede')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'frau'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'frau' ? undefined : 'frau') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'frau'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'anrede', 'frau') ?? 'Frau'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'herr'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'herr' ? undefined : 'herr') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'herr'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'anrede', 'herr') ?? 'Herr'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'divers'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'divers' ? undefined : 'divers') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'divers'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'anrede', 'divers') ?? 'Divers'}
          </button>
        </div>
        {showErrors && !fields.anrede && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'anrede')}</p>
        )}
      </div>
    ),
    'titel': (
      <div key="titel" className="space-y-1.5">
        <Label htmlFor="titel">{labelFor('titel')}</Label>
        <Input
          id="titel"
          placeholder="z. B. Dr."
          value={fields.titel ?? ''}
          onChange={e => setFields(f => ({ ...f, titel: e.target.value }))}
        />
      </div>
    ),
    'vorname': (
      <div key="vorname" className="space-y-1.5">
        <Label htmlFor="vorname">{labelFor('vorname')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="vorname"
          placeholder="z. B. Anna"
          value={fields.vorname ?? ''}
          onChange={e => setFields(f => ({ ...f, vorname: e.target.value }))}
          required
        />
        {showErrors && !fields.vorname && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'vorname')}</p>
        )}
      </div>
    ),
    'nachname': (
      <div key="nachname" className="space-y-1.5">
        <Label htmlFor="nachname">{labelFor('nachname')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="nachname"
          placeholder="z. B. Müller"
          value={fields.nachname ?? ''}
          onChange={e => setFields(f => ({ ...f, nachname: e.target.value }))}
          required
        />
        {showErrors && !fields.nachname && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'nachname')}</p>
        )}
      </div>
    ),
    'geburtsname': (
      <div key="geburtsname" className="space-y-1.5">
        <Label htmlFor="geburtsname">{labelFor('geburtsname')}</Label>
        <Input
          id="geburtsname"
          placeholder="z. B. Schmidt"
          value={fields.geburtsname ?? ''}
          onChange={e => setFields(f => ({ ...f, geburtsname: e.target.value }))}
        />
      </div>
    ),
    'geburtsdatum': (
      <div key="geburtsdatum" className="space-y-1.5">
        <Label htmlFor="geburtsdatum">{labelFor('geburtsdatum')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <DatePicker
          id="geburtsdatum"
          placeholder="Wann wurden Sie geboren?"
          mode="date"
          value={fields.geburtsdatum ?? null}
          onChange={v => setFields(f => ({ ...f, geburtsdatum: v ?? undefined }))}
          required
        />
        {showErrors && !fields.geburtsdatum && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'geburtsdatum')}</p>
        )}
      </div>
    ),
    'geburtsort': (
      <div key="geburtsort" className="space-y-1.5">
        <Label htmlFor="geburtsort">{labelFor('geburtsort')}</Label>
        <Input
          id="geburtsort"
          placeholder="z. B. Leipzig"
          value={fields.geburtsort ?? ''}
          onChange={e => setFields(f => ({ ...f, geburtsort: e.target.value }))}
        />
      </div>
    ),
    'staatsangehoerigkeit': (
      <div key="staatsangehoerigkeit" className="space-y-1.5">
        <Label htmlFor="staatsangehoerigkeit">{labelFor('staatsangehoerigkeit')}</Label>
        <Input
          id="staatsangehoerigkeit"
          placeholder="z. B. deutsch"
          value={fields.staatsangehoerigkeit ?? ''}
          onChange={e => setFields(f => ({ ...f, staatsangehoerigkeit: e.target.value }))}
        />
      </div>
    ),
    'beruf': (
      <div key="beruf" className="space-y-1.5">
        <Label htmlFor="beruf">{labelFor('beruf')}</Label>
        <Input
          id="beruf"
          placeholder="z. B. Lehrerin"
          value={fields.beruf ?? ''}
          onChange={e => setFields(f => ({ ...f, beruf: e.target.value }))}
        />
      </div>
    ),
    'strasse': (
      <div key="strasse" className="space-y-1.5">
        <Label htmlFor="strasse">{labelFor('strasse')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="strasse"
          placeholder="z. B. Hauptstraße"
          value={fields.strasse ?? ''}
          onChange={e => setFields(f => ({ ...f, strasse: e.target.value }))}
          required
        />
        {showErrors && !fields.strasse && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'strasse')}</p>
        )}
      </div>
    ),
    'hausnummer': (
      <div key="hausnummer" className="space-y-1.5">
        <Label htmlFor="hausnummer">{labelFor('hausnummer')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="hausnummer"
          placeholder="z. B. 12a"
          value={fields.hausnummer ?? ''}
          onChange={e => setFields(f => ({ ...f, hausnummer: e.target.value }))}
          required
        />
        {showErrors && !fields.hausnummer && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'hausnummer')}</p>
        )}
      </div>
    ),
    'adresszusatz': (
      <div key="adresszusatz" className="space-y-1.5">
        <Label htmlFor="adresszusatz">{labelFor('adresszusatz')}</Label>
        <Input
          id="adresszusatz"
          placeholder="z. B. Hinterhaus"
          value={fields.adresszusatz ?? ''}
          onChange={e => setFields(f => ({ ...f, adresszusatz: e.target.value }))}
        />
      </div>
    ),
    'plz': (
      <div key="plz" className="space-y-1.5">
        <Label htmlFor="plz">{labelFor('plz')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="plz"
          placeholder="z. B. 04109"
          value={fields.plz ?? ''}
          onChange={e => setFields(f => ({ ...f, plz: e.target.value }))}
          required
        />
        {showErrors && !fields.plz && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'plz')}</p>
        )}
      </div>
    ),
    'ort': (
      <div key="ort" className="space-y-1.5">
        <Label htmlFor="ort">{labelFor('ort')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="ort"
          placeholder="z. B. Leipzig"
          value={fields.ort ?? ''}
          onChange={e => setFields(f => ({ ...f, ort: e.target.value }))}
          required
        />
        {showErrors && !fields.ort && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'ort')}</p>
        )}
      </div>
    ),
    'ortsteil': (
      <div key="ortsteil" className="space-y-1.5">
        <Label htmlFor="ortsteil">{labelFor('ortsteil')}</Label>
        <Input
          id="ortsteil"
          placeholder="z. B. Connewitz"
          value={fields.ortsteil ?? ''}
          onChange={e => setFields(f => ({ ...f, ortsteil: e.target.value }))}
        />
      </div>
    ),
    'telefon_privat': (
      <div key="telefon_privat" className="space-y-1.5">
        <Label htmlFor="telefon_privat">{labelFor('telefon_privat')}</Label>
        <Input
          id="telefon_privat"
          type="tel"
          inputMode="tel"
          placeholder=""
          value={fields.telefon_privat ?? ''}
          onChange={e => setFields(f => ({ ...f, telefon_privat: e.target.value }))}
        />
      </div>
    ),
    'telefon_mobil': (
      <div key="telefon_mobil" className="space-y-1.5">
        <Label htmlFor="telefon_mobil">{labelFor('telefon_mobil')}</Label>
        <Input
          id="telefon_mobil"
          type="tel"
          inputMode="tel"
          placeholder=""
          value={fields.telefon_mobil ?? ''}
          onChange={e => setFields(f => ({ ...f, telefon_mobil: e.target.value }))}
        />
      </div>
    ),
    'email': (
      <div key="email" className="space-y-1.5">
        <Label htmlFor="email">{labelFor('email')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          placeholder="z. B. anna@beispiel.de"
          value={fields.email ?? ''}
          onChange={e => setFields(f => ({ ...f, email: e.target.value }))}
          required
        />
        {showErrors && !fields.email && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'email')}</p>
        )}
      </div>
    ),
    'abteilungen': (
      <div key="abteilungen" className="space-y-1.5">
        <Label htmlFor="abteilungen">{labelFor('abteilungen')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_fussball"
              checked={lookupKeys(fields.abteilungen).includes('fussball')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'fussball'] : current.filter(k => k !== 'fussball');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_fussball" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'fussball') ?? 'Fußball'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_handball"
              checked={lookupKeys(fields.abteilungen).includes('handball')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'handball'] : current.filter(k => k !== 'handball');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_handball" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'handball') ?? 'Handball'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_leichtathletik"
              checked={lookupKeys(fields.abteilungen).includes('leichtathletik')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'leichtathletik'] : current.filter(k => k !== 'leichtathletik');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_leichtathletik" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'leichtathletik') ?? 'Leichtathletik'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_turnen"
              checked={lookupKeys(fields.abteilungen).includes('turnen')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'turnen'] : current.filter(k => k !== 'turnen');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_turnen" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'turnen') ?? 'Turnen'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_tischtennis"
              checked={lookupKeys(fields.abteilungen).includes('tischtennis')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'tischtennis'] : current.filter(k => k !== 'tischtennis');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_tischtennis" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'tischtennis') ?? 'Tischtennis'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_badminton"
              checked={lookupKeys(fields.abteilungen).includes('badminton')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'badminton'] : current.filter(k => k !== 'badminton');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_badminton" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'badminton') ?? 'Badminton'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_schwimmen"
              checked={lookupKeys(fields.abteilungen).includes('schwimmen')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'schwimmen'] : current.filter(k => k !== 'schwimmen');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_schwimmen" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'schwimmen') ?? 'Schwimmen'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_volleyball"
              checked={lookupKeys(fields.abteilungen).includes('volleyball')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'volleyball'] : current.filter(k => k !== 'volleyball');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_volleyball" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'volleyball') ?? 'Volleyball'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_basketball"
              checked={lookupKeys(fields.abteilungen).includes('basketball')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'basketball'] : current.filter(k => k !== 'basketball');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_basketball" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'basketball') ?? 'Basketball'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_judo"
              checked={lookupKeys(fields.abteilungen).includes('judo')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'judo'] : current.filter(k => k !== 'judo');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_judo" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'judo') ?? 'Judo'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_karate"
              checked={lookupKeys(fields.abteilungen).includes('karate')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'karate'] : current.filter(k => k !== 'karate');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_karate" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'karate') ?? 'Karate'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_yoga"
              checked={lookupKeys(fields.abteilungen).includes('yoga')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'yoga'] : current.filter(k => k !== 'yoga');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_yoga" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'yoga') ?? 'Yoga'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_seniorensport"
              checked={lookupKeys(fields.abteilungen).includes('seniorensport')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'seniorensport'] : current.filter(k => k !== 'seniorensport');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_seniorensport" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'seniorensport') ?? 'Seniorensport'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="abteilungen_kinderturnen"
              checked={lookupKeys(fields.abteilungen).includes('kinderturnen')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.abteilungen);
                  const next = checked ? [...current, 'kinderturnen'] : current.filter(k => k !== 'kinderturnen');
                  return { ...f, abteilungen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="abteilungen_kinderturnen" className="font-normal">{lookupLabel('aufnahmeantrag', 'abteilungen', 'kinderturnen') ?? 'Kinderturnen'}</Label>
          </div>
        </div>
        {showErrors && !fields.abteilungen && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'abteilungen')}</p>
        )}
      </div>
    ),
    'mitgliedsart': (
      <div key="mitgliedsart" className="space-y-1.5">
        <Label htmlFor="mitgliedsart">{labelFor('mitgliedsart')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'erwachsener'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'erwachsener' ? undefined : 'erwachsener') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'erwachsener'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'mitgliedsart', 'erwachsener') ?? 'Erwachsener'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'jugendlicher'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'jugendlicher' ? undefined : 'jugendlicher') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'jugendlicher'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'mitgliedsart', 'jugendlicher') ?? 'Jugendlicher'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'familie'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'familie' ? undefined : 'familie') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'familie'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'mitgliedsart', 'familie') ?? 'Familie'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'foerdermitglied'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'foerdermitglied' ? undefined : 'foerdermitglied') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'foerdermitglied'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'mitgliedsart', 'foerdermitglied') ?? 'Fördermitglied'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'ehrenmitglied_auf_antrag'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'ehrenmitglied_auf_antrag' ? undefined : 'ehrenmitglied_auf_antrag') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'ehrenmitglied_auf_antrag'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'mitgliedsart', 'ehrenmitglied_auf_antrag') ?? 'Ehrenmitglied auf Antrag'}
          </button>
        </div>
        {showErrors && !fields.mitgliedsart && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'mitgliedsart')}</p>
        )}
      </div>
    ),
    'eintrittsdatum': (
      <div key="eintrittsdatum" className="space-y-1.5">
        <Label htmlFor="eintrittsdatum">{labelFor('eintrittsdatum')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <DatePicker
          id="eintrittsdatum"
          placeholder="Wann möchten Sie eintreten?"
          mode="date"
          value={fields.eintrittsdatum ?? null}
          onChange={v => setFields(f => ({ ...f, eintrittsdatum: v ?? undefined }))}
          required
        />
        {showErrors && !fields.eintrittsdatum && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'eintrittsdatum')}</p>
        )}
      </div>
    ),
    'fruehere_mitgliedschaften': (
      <div key="fruehere_mitgliedschaften" className="space-y-1.5">
        <Label htmlFor="fruehere_mitgliedschaften">{labelFor('fruehere_mitgliedschaften')}</Label>
        <Textarea
          id="fruehere_mitgliedschaften"
          placeholder="Welche Vereine und wann?"
          value={fields.fruehere_mitgliedschaften ?? ''}
          onChange={e => setFields(f => ({ ...f, fruehere_mitgliedschaften: e.target.value }))}
          rows={3}
        />
      </div>
    ),
    'beitragszahlung': (
      <div key="beitragszahlung" className="space-y-1.5">
        <Label htmlFor="beitragszahlung">{labelFor('beitragszahlung')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.beitragszahlung) === 'jaehrlich'}
            onClick={() => setFields(f => ({ ...f, beitragszahlung: (lookupKey(f.beitragszahlung) === 'jaehrlich' ? undefined : 'jaehrlich') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.beitragszahlung) === 'jaehrlich'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'beitragszahlung', 'jaehrlich') ?? 'Jährlich'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.beitragszahlung) === 'halbjaehrlich'}
            onClick={() => setFields(f => ({ ...f, beitragszahlung: (lookupKey(f.beitragszahlung) === 'halbjaehrlich' ? undefined : 'halbjaehrlich') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.beitragszahlung) === 'halbjaehrlich'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('aufnahmeantrag', 'beitragszahlung', 'halbjaehrlich') ?? 'Halbjährlich'}
          </button>
        </div>
        {showErrors && !fields.beitragszahlung && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'beitragszahlung')}</p>
        )}
      </div>
    ),
    'kontoinhaber': (
      <div key="kontoinhaber" className="space-y-1.5">
        <Label htmlFor="kontoinhaber">{labelFor('kontoinhaber')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="kontoinhaber"
          placeholder="z. B. Anna Müller"
          value={fields.kontoinhaber ?? ''}
          onChange={e => setFields(f => ({ ...f, kontoinhaber: e.target.value }))}
          required
        />
        {showErrors && !fields.kontoinhaber && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'kontoinhaber')}</p>
        )}
      </div>
    ),
    'iban': (
      <div key="iban" className="space-y-1.5">
        <Label htmlFor="iban">{labelFor('iban')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="iban"
          placeholder="z. B. DE89 3704 0044 0532 0130 00"
          value={fields.iban ?? ''}
          onChange={e => setFields(f => ({ ...f, iban: e.target.value }))}
          required
        />
        {showErrors && !fields.iban && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'iban')}</p>
        )}
      </div>
    ),
    'bic': (
      <div key="bic" className="space-y-1.5">
        <Label htmlFor="bic">{labelFor('bic')}</Label>
        <Input
          id="bic"
          placeholder="z. B. COBADEFFXXX"
          value={fields.bic ?? ''}
          onChange={e => setFields(f => ({ ...f, bic: e.target.value }))}
        />
      </div>
    ),
    'bankname': (
      <div key="bankname" className="space-y-1.5">
        <Label htmlFor="bankname">{labelFor('bankname')}</Label>
        <Input
          id="bankname"
          placeholder="z. B. Sparkasse Leipzig"
          value={fields.bankname ?? ''}
          onChange={e => setFields(f => ({ ...f, bankname: e.target.value }))}
        />
      </div>
    ),
    'sepa_mandat': (
      <div key="sepa_mandat" className="space-y-1.5">
        <Label htmlFor="sepa_mandat">{labelFor('sepa_mandat')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="sepa_mandat"
            checked={!!fields.sepa_mandat}
            onCheckedChange={(v) => setFields(f => ({ ...f, sepa_mandat: !!v }))}
          />
          <Label htmlFor="sepa_mandat" className="font-normal">{labelFor('sepa_mandat')}</Label>
        </div>
        {showErrors && !fields.sepa_mandat && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'sepa_mandat')}</p>
        )}
      </div>
    ),
    'erziehungsberechtigter_vorname': (
      <div key="erziehungsberechtigter_vorname" className="space-y-1.5">
        <Label htmlFor="erziehungsberechtigter_vorname">{labelFor('erziehungsberechtigter_vorname')}</Label>
        <Input
          id="erziehungsberechtigter_vorname"
          placeholder="z. B. Thomas"
          value={fields.erziehungsberechtigter_vorname ?? ''}
          onChange={e => setFields(f => ({ ...f, erziehungsberechtigter_vorname: e.target.value }))}
        />
      </div>
    ),
    'erziehungsberechtigter_nachname': (
      <div key="erziehungsberechtigter_nachname" className="space-y-1.5">
        <Label htmlFor="erziehungsberechtigter_nachname">{labelFor('erziehungsberechtigter_nachname')}</Label>
        <Input
          id="erziehungsberechtigter_nachname"
          placeholder="z. B. Müller"
          value={fields.erziehungsberechtigter_nachname ?? ''}
          onChange={e => setFields(f => ({ ...f, erziehungsberechtigter_nachname: e.target.value }))}
        />
      </div>
    ),
    'erziehungsberechtigter_telefon': (
      <div key="erziehungsberechtigter_telefon" className="space-y-1.5">
        <Label htmlFor="erziehungsberechtigter_telefon">{labelFor('erziehungsberechtigter_telefon')}</Label>
        <Input
          id="erziehungsberechtigter_telefon"
          type="tel"
          inputMode="tel"
          placeholder=""
          value={fields.erziehungsberechtigter_telefon ?? ''}
          onChange={e => setFields(f => ({ ...f, erziehungsberechtigter_telefon: e.target.value }))}
        />
      </div>
    ),
    'spielerpass_vorhanden': (
      <div key="spielerpass_vorhanden" className="space-y-1.5">
        <Label htmlFor="spielerpass_vorhanden">{labelFor('spielerpass_vorhanden')}</Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="spielerpass_vorhanden"
            checked={!!fields.spielerpass_vorhanden}
            onCheckedChange={(v) => setFields(f => ({ ...f, spielerpass_vorhanden: !!v }))}
          />
          <Label htmlFor="spielerpass_vorhanden" className="font-normal">{labelFor('spielerpass_vorhanden')}</Label>
        </div>
      </div>
    ),
    'passnummer': (
      <div key="passnummer" className="space-y-1.5">
        <Label htmlFor="passnummer">{labelFor('passnummer')}</Label>
        <Input
          id="passnummer"
          placeholder="z. B. 123456"
          value={fields.passnummer ?? ''}
          onChange={e => setFields(f => ({ ...f, passnummer: e.target.value }))}
        />
      </div>
    ),
    'aerztliche_bedenken': (
      <div key="aerztliche_bedenken" className="space-y-1.5">
        <Label htmlFor="aerztliche_bedenken">{labelFor('aerztliche_bedenken')}</Label>
        <Textarea
          id="aerztliche_bedenken"
          placeholder="Welche Bedenken bestehen?"
          value={fields.aerztliche_bedenken ?? ''}
          onChange={e => setFields(f => ({ ...f, aerztliche_bedenken: e.target.value }))}
          rows={3}
        />
      </div>
    ),
    'notfallkontakt_vorname': (
      <div key="notfallkontakt_vorname" className="space-y-1.5">
        <Label htmlFor="notfallkontakt_vorname">{labelFor('notfallkontakt_vorname')}</Label>
        <Input
          id="notfallkontakt_vorname"
          placeholder="z. B. Julia"
          value={fields.notfallkontakt_vorname ?? ''}
          onChange={e => setFields(f => ({ ...f, notfallkontakt_vorname: e.target.value }))}
        />
      </div>
    ),
    'notfallkontakt_nachname': (
      <div key="notfallkontakt_nachname" className="space-y-1.5">
        <Label htmlFor="notfallkontakt_nachname">{labelFor('notfallkontakt_nachname')}</Label>
        <Input
          id="notfallkontakt_nachname"
          placeholder="z. B. Müller"
          value={fields.notfallkontakt_nachname ?? ''}
          onChange={e => setFields(f => ({ ...f, notfallkontakt_nachname: e.target.value }))}
        />
      </div>
    ),
    'notfallkontakt_telefon': (
      <div key="notfallkontakt_telefon" className="space-y-1.5">
        <Label htmlFor="notfallkontakt_telefon">{labelFor('notfallkontakt_telefon')}</Label>
        <Input
          id="notfallkontakt_telefon"
          type="tel"
          inputMode="tel"
          placeholder=""
          value={fields.notfallkontakt_telefon ?? ''}
          onChange={e => setFields(f => ({ ...f, notfallkontakt_telefon: e.target.value }))}
        />
      </div>
    ),
    'kleidergroesse': (
      <div key="kleidergroesse" className="space-y-1.5">
        <Label htmlFor="kleidergroesse">{labelFor('kleidergroesse')}</Label>
        <Select
          value={lookupKey(fields.kleidergroesse) ?? ''}
          onValueChange={v => setFields(f => ({ ...f, kleidergroesse: v === 'none' ? undefined : v as any }))}
        >
          <SelectTrigger id="kleidergroesse" className="max-sm:h-11"><SelectValue placeholder="z. B. 128, M" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">—</SelectItem>
            <SelectItem value="gr_116">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'gr_116') ?? '116'}</SelectItem>
            <SelectItem value="gr_128">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'gr_128') ?? '128'}</SelectItem>
            <SelectItem value="gr_140">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'gr_140') ?? '140'}</SelectItem>
            <SelectItem value="gr_152">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'gr_152') ?? '152'}</SelectItem>
            <SelectItem value="gr_164">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'gr_164') ?? '164'}</SelectItem>
            <SelectItem value="xs">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'xs') ?? 'XS'}</SelectItem>
            <SelectItem value="s">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 's') ?? 'S'}</SelectItem>
            <SelectItem value="m">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'm') ?? 'M'}</SelectItem>
            <SelectItem value="l">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'l') ?? 'L'}</SelectItem>
            <SelectItem value="xl">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'xl') ?? 'XL'}</SelectItem>
            <SelectItem value="xxl">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'xxl') ?? 'XXL'}</SelectItem>
            <SelectItem value="xxxl">{lookupLabel('aufnahmeantrag', 'kleidergroesse', 'xxxl') ?? '3XL'}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    ),
    'einverstaendnis_fotos': (
      <div key="einverstaendnis_fotos" className="space-y-1.5">
        <Label htmlFor="einverstaendnis_fotos">{labelFor('einverstaendnis_fotos')}</Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="einverstaendnis_fotos"
            checked={!!fields.einverstaendnis_fotos}
            onCheckedChange={(v) => setFields(f => ({ ...f, einverstaendnis_fotos: !!v }))}
          />
          <Label htmlFor="einverstaendnis_fotos" className="font-normal">{labelFor('einverstaendnis_fotos')}</Label>
        </div>
      </div>
    ),
    'einverstaendnis_datenschutz': (
      <div key="einverstaendnis_datenschutz" className="space-y-1.5">
        <Label htmlFor="einverstaendnis_datenschutz">{labelFor('einverstaendnis_datenschutz')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="einverstaendnis_datenschutz"
            checked={!!fields.einverstaendnis_datenschutz}
            onCheckedChange={(v) => setFields(f => ({ ...f, einverstaendnis_datenschutz: !!v }))}
          />
          <Label htmlFor="einverstaendnis_datenschutz" className="font-normal">{labelFor('einverstaendnis_datenschutz')}</Label>
        </div>
        {showErrors && !fields.einverstaendnis_datenschutz && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'einverstaendnis_datenschutz')}</p>
        )}
      </div>
    ),
    'einverstaendnis_satzung': (
      <div key="einverstaendnis_satzung" className="space-y-1.5">
        <Label htmlFor="einverstaendnis_satzung">{labelFor('einverstaendnis_satzung')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="einverstaendnis_satzung"
            checked={!!fields.einverstaendnis_satzung}
            onCheckedChange={(v) => setFields(f => ({ ...f, einverstaendnis_satzung: !!v }))}
          />
          <Label htmlFor="einverstaendnis_satzung" className="font-normal">{labelFor('einverstaendnis_satzung')}</Label>
        </div>
        {showErrors && !fields.einverstaendnis_satzung && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'einverstaendnis_satzung')}</p>
        )}
      </div>
    ),
    'herkunft': (
      <div key="herkunft" className="space-y-1.5">
        <Label htmlFor="herkunft">{labelFor('herkunft')}</Label>
        <Input
          id="herkunft"
          placeholder="z. B. Freunde, Webseite"
          value={fields.herkunft ?? ''}
          onChange={e => setFields(f => ({ ...f, herkunft: e.target.value }))}
        />
      </div>
    ),
    'bemerkungen': (
      <div key="bemerkungen" className="space-y-1.5">
        <Label htmlFor="bemerkungen">{labelFor('bemerkungen')}</Label>
        <Textarea
          id="bemerkungen"
          placeholder="Weitere Hinweise"
          value={fields.bemerkungen ?? ''}
          onChange={e => setFields(f => ({ ...f, bemerkungen: e.target.value }))}
          rows={3}
        />
      </div>
    ),
    'unterschrift': (
      <div key="unterschrift" className="space-y-1.5">
        <Label htmlFor="unterschrift">{labelFor('unterschrift')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        {fields.unterschrift ? (
          <div className="flex items-center gap-3 rounded-lg border p-2">
            <div className="relative h-14 w-14 shrink-0 rounded-md bg-muted overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <IconFileText size={20} className="text-muted-foreground" />
              </div>
              <img
                src={fields.unterschrift}
                alt=""
                className="relative h-full w-full object-cover"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate text-foreground">{fields.unterschrift.split("/").pop()}</p>
              <div className="flex gap-2 mt-1">
                <label
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  {t('fr_change')}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const fileUrl = await uploadFile(file, file.name);
                        setFields(f => ({ ...f, unterschrift: fileUrl }));
                      } catch (err) { console.error('Upload failed:', err); }
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-destructive"
                  onClick={() => setFields(f => ({ ...f, unterschrift: undefined }))}
                >
                  {t('fr_remove')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <label
            className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-muted-foreground/25 p-4 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors"
          >
            <IconUpload size={20} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">{t('fr_upload_file')}</span>
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const fileUrl = await uploadFile(file, file.name);
                  setFields(f => ({ ...f, unterschrift: fileUrl }));
                } catch (err) { console.error('Upload failed:', err); }
              }}
            />
          </label>
        )}
        {showErrors && !fields.unterschrift && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('aufnahmeantrag', 'unterschrift')}</p>
        )}
      </div>
    ),
  };
  // Fields this dialog never shows: the config's `hidden` and the fields the
  // OVERVIEW changes with its own button (plan.dashboard.writes, how: button —
  // a control, not a form value; S-3). A required field stays visible.
  const DASHBOARD_BUTTON_FIELDS: string[] = [];
  const ALWAYS_SHOWN: string[] = ['anrede', 'vorname', 'nachname', 'geburtsdatum', 'strasse', 'hausnummer', 'plz', 'ort', 'email', 'abteilungen', 'mitgliedsart', 'eintrittsdatum', 'beitragszahlung', 'kontoinhaber', 'iban', 'sepa_mandat', 'einverstaendnis_datenschutz', 'einverstaendnis_satzung', 'unterschrift'];
  // the values the plan's create flow sets itself (fixed:…): preset on create and
  // not asked — the dialog is the record's door, the flow's rule still holds (S-12)
  const HIDDEN = new Set<string>([...(formEnhancements.hidden ?? []), ...DASHBOARD_BUTTON_FIELDS, ...(recordId ? [] : Object.keys(PLAN_CREATE_PRESETS))].filter(k => !ALWAYS_SHOWN.includes(k)));
  const orderedFields = dropHidden(applyFieldOrder(Object.keys(fieldBlocks), formEnhancements.fieldOrder), HIDDEN);
  const orderedFieldsKey = orderedFields.map((it) => typeof it === 'string' ? it : it.row.join('+')).join(',');

  // Render-Modell für Computed-Felder:
  //
  //   • BACKEND-FELDER mit computed-Eintrag (z.B. gesamtpreis bei einer
  //     Katzenpension) bleiben als normales Eingabe-Feld stehen. Der Number-
  //     Input nutzt den computed-Wert als Vorschlag, der User kann jederzeit
  //     überschreiben (clearing → restore computed).
  //   • VIRTUELLE computed-Keys (Eintrag in formEnhancements.computed, ABER
  //     kein passendes Backend-Feld in orderedFields) erscheinen NICHT als
  //     Input, sondern unten als kompakte 'Berechnungen'-Übersicht oder als
  //     Inline-Hint unter dem letzten beitragenden Input.
  const FIELD_LABELS: Record<string, string> = {"anrede": "Anrede", "titel": "Titel", "vorname": "Vorname", "nachname": "Nachname", "geburtsname": "Geburtsname", "geburtsdatum": "Geburtsdatum", "geburtsort": "Geburtsort", "staatsangehoerigkeit": "Staatsangehörigkeit", "beruf": "Beruf", "strasse": "Straße", "hausnummer": "Hausnummer", "adresszusatz": "Adresszusatz", "plz": "PLZ", "ort": "Ort", "ortsteil": "Ortsteil", "telefon_privat": "Telefon privat", "telefon_mobil": "Telefon mobil", "email": "E-Mail", "abteilungen": "Gewünschte Abteilungen", "mitgliedsart": "Mitgliedsart", "eintrittsdatum": "Eintrittsdatum", "fruehere_mitgliedschaften": "Frühere Vereinsmitgliedschaften", "beitragszahlung": "Beitragszahlung", "kontoinhaber": "Kontoinhaber", "iban": "IBAN", "bic": "BIC", "bankname": "Bankname", "sepa_mandat": "Ich ermächtige den Verein Grün-Weiß Süd, Zahlungen von meinem Konto mittels Lastschrift einzuziehen, und weise mein Kreditinstitut an, die Lastschriften einzulösen", "erziehungsberechtigter_vorname": "Vorname des Erziehungsberechtigten", "erziehungsberechtigter_nachname": "Nachname des Erziehungsberechtigten", "erziehungsberechtigter_telefon": "Telefon des Erziehungsberechtigten", "spielerpass_vorhanden": "Spielerpass vorhanden", "passnummer": "Passnummer", "aerztliche_bedenken": "Ärztliche Bedenken", "notfallkontakt_vorname": "Notfallkontakt Vorname", "notfallkontakt_nachname": "Notfallkontakt Nachname", "notfallkontakt_telefon": "Notfallkontakt Telefon", "kleidergroesse": "Kleidergröße", "einverstaendnis_fotos": "Ich bin damit einverstanden, dass Fotos von mir auf der Webseite des Vereins veröffentlicht werden", "einverstaendnis_datenschutz": "Ich bin mit der Verarbeitung meiner Daten gemäß Datenschutzerklärung einverstanden", "einverstaendnis_satzung": "Ich erkenne die Satzung des Vereins an", "herkunft": "Wie haben Sie von uns erfahren?", "bemerkungen": "Bemerkungen", "unterschrift": "Unterschrift mit dem Finger"};
  const CURRENCY_KEYS = new Set<string>([]);
  // Applookup-Referenz-Labels: pro applookup-Feld in dieser Form (ownKey)
  // eine Map { lookupKey: label } für ALLE Felder des Target-Schemas. Wird
  // beim Render-Walk gefiltert auf die in der computed-Formel tatsächlich
  // referenzierten lookupKeys (siehe applookupRefs unten).
  const APPLOOKUP_LABELS: Record<string, Record<string, string>> = {};
  const inputFields = useMemo(() => flattenFieldOrder(orderedFields), [orderedFieldsKey]);
  const backendFieldSet = useMemo(() => new Set(inputFields), [inputFields.join(',')]);
  const virtualComputed = useMemo(
    () => Object.fromEntries(
      Object.entries(formEnhancements.computed).filter(([k]) => !backendFieldSet.has(k)),
    ),
    [backendFieldSet],
  );
  const virtualFormEnhancements = useMemo(
    () => ({ ...formEnhancements, computed: virtualComputed }),
    [virtualComputed],
  );
  const computedLayout = useMemo(
    () => classifyComputed(virtualFormEnhancements, inputFields, computedDeps),
    [virtualFormEnhancements, inputFields.join(',')],
  );
  // Applookup-Referenzen: pro ownKey (Lookup-Feld im Form) die Liste der
  // lookupKeys, die in irgendeiner computed-Formel referenziert werden.
  // MODUS-1: aus dem Spec-Tree extrahiert. MODUS-2: aus dem Build-Time-
  // Export computedApplookupRefs (parse-formulas hat Regex-Pairs gesammelt).
  // Pro (ownKey, lookupKey)-Paar nur einmal; pro ownKey können aber mehrere
  // lookupKeys gleichzeitig auftauchen (z.B. einzelpreis UND karten10_preis
  // beim Yoga-Kurs), und alle werden separat als Inline-Hint gerendert.
  const applookupRefs = useMemo(
    () => mergeApplookupRefs(
      extractApplookupRefs(formEnhancements.computed),
      computedApplookupRefs,
    ),
    [],
  );
  function summaryLabel(k: string): string {
    if (FIELD_LABELS[k]) return FIELD_LABELS[k];
    // Leading underscore(s) als Virtual-Marker abstreifen; Unterstriche zu
    // Leerzeichen, jedes Wort kapitalisieren. Umlaute kommen vom Sub-Agent
    // direkt im Key (z. B. `_buchung_dauer_nächte`) — JS/TS/Vite unterstützen
    // Unicode-Identifier nativ, daher keine ASCII-Transliteration nötig.
    return k.replace(/^_+/, '')
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  function formatSummaryValue(k: string, v: unknown): string {
    if (v === undefined || v === null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return '—';
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return String(v);
    // Backend-Feld mit €-Label ODER virtueller Computed-Key, dessen Name nach Geld aussieht.
    const looksLikeCurrency = CURRENCY_KEYS.has(k) || /(?:kosten|preis|betrag|gesamt|netto|brutto|summe|mwst|rabatt|anzahlung|umsatz|saldo)/i.test(k);
    if (looksLikeCurrency) {
      return n.toLocaleString(localeTag(), { style: 'currency', currency: CURRENCY, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return n.toLocaleString(localeTag(), { maximumFractionDigits: 2 });
  }

  return (
    <>
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[92vh] flex flex-col overflow-hidden p-0 gap-0 max-sm:[&>button]:size-10 max-sm:[&>button]:grid max-sm:[&>button]:place-items-center max-sm:[&>button]:rounded-full max-sm:[&>button]:border max-sm:[&>button]:border-input max-sm:[&>button]:bg-background max-sm:[&>button]:opacity-100 max-sm:[&>button>svg]:size-5">
        <DialogHeader className="px-6 pt-5 pb-3 border-b flex flex-row items-center gap-3 space-y-0">
          <DialogTitle className="flex-1 truncate text-left">{DIALOG_INTENT}</DialogTitle>
          {enablePhotoScan && (
            <button
              type="button"
              onClick={() => setAiOpen(o => !o)}
              aria-expanded={aiOpen}
              aria-controls="ai-fill-panel"
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 max-sm:py-2.5 max-sm:px-4 text-xs font-semibold transition-all mr-7 max-sm:mr-12 shadow-sm ${
                aiOpen
                  ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                  : 'bg-primary/10 text-primary border border-primary/30 hover:bg-primary/15 hover:border-primary/50'
              }`}
            >
              <IconSparkles className={`h-3.5 w-3.5 ${aiOpen ? '' : 'text-primary'}`} />
              <span className="hidden sm:inline">{t('smart_fill')}</span>
              <IconChevronDown className={`h-3 w-3 transition-transform ${aiOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </DialogHeader>
        {enablePhotoScan && aiOpen && (
          <div id="ai-fill-panel" className="border-b bg-muted/20 px-6 py-4 space-y-3">
            <p className="text-xs text-muted-foreground">{t('scan_header_sub')}</p>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  {t('useinfo_label')}
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? t('useinfo_loading') : `(${t('useinfo_more')})`}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">{t('profile_preamble')}</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">{t('useinfo_error')}</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-success/40 bg-success/5'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_analyzing')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_analyzing_sub')}</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-success/10 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-success" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-success">{t('scan_success')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_success_sub')}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_upload')}</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1" />{t('scan_camera_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1" />{t('scan_file_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1" />{t('scan_doc_btn')}
              </Button>
            </div>

            <div className="relative">
              <Textarea
                placeholder={t('scan_text_placeholder')}
                value={aiText}
                onChange={e => {
                  setAiText(e.target.value);
                  const el = e.target;
                  el.style.height = 'auto';
                  el.style.height = Math.min(Math.max(el.scrollHeight, 56), 96) + 'px';
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && aiText.trim() && !scanning) {
                    e.preventDefault();
                    handleAiExtract();
                  }
                }}
                disabled={scanning}
                rows={2}
                className="pr-12 resize-none text-sm overflow-y-auto"
              />
              <button
                type="button"
                className="absolute right-2 top-2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                disabled={scanning}
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (text) setAiText(prev => prev ? prev + '\n' + text : text);
                  } catch {}
                }}
                title={t('paste')}
              >
                <IconClipboard className="h-4 w-4" />
              </button>
            </div>
            {aiText.trim() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-9 text-xs"
                disabled={scanning}
                onClick={() => handleAiExtract()}
              >
                <IconSparkles className="h-3.5 w-3.5 mr-1.5" />{t('scan_text_analyze')}
              </Button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0 min-w-0 max-sm:[&_input]:h-11">
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-w-0">
            {(() => {
              const renderField = (k: string) => {
                const inlineHints = computedLayout.anchors[k] ?? [];
                const refs = applookupRefs[k] ?? [];
                // A field the plan gives to a TOOL. On CREATE it is not shown
                // at all — the value does not exist yet and typing one only
                // gets overwritten. On EDIT it stays a normal input with a
                // note: when a tool could not compose its value (a missing
                // ingredient), this is the only place to repair the record.
                if (SYSTEM_ASSIGNED.includes(k) && !recordId) {
                  return (
                    <div key={k} className="space-y-1.5 min-w-0">
                      <Label>{labelFor(k)}</Label>
                      <p className="text-sm text-muted-foreground">{t('assigned_by_system')}</p>
                    </div>
                  );
                }
                return (
                  <div key={k} className="space-y-1.5 min-w-0">
                    {fieldBlocks[k]}
                    {SYSTEM_ASSIGNED.includes(k) && (
                      <p className="text-xs text-muted-foreground">{t('assigned_by_system')}</p>
                    )}
                    {refs.map(({ lookupKey }) => {
                      // Show the live numeric value the formula will pull from
                      // the selected lookup target (e.g. "Monatspreis: 34,90 €"
                      // under the Tarif combobox). Hidden while no lookup is
                      // selected or the target field is non-numeric.
                      const v = resolveApplookupRef(k, lookupKey, fields as Record<string, unknown>, computedContext);
                      if (v === null) return null;
                      const lbl = APPLOOKUP_LABELS[k]?.[lookupKey] ?? lookupKey;
                      const text = formatSummaryValue(lookupKey, v);
                      return (
                        <div key={`alh-${k}-${lookupKey}`} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{lbl}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                    {inlineHints.map((cKey) => {
                      const v = computedValues[cKey];
                      const text = formatSummaryValue(cKey, v);
                      if (text === '—') return null;
                      return (
                        <div key={cKey} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{summaryLabel(cKey)}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              };
              return orderedFields.map((item, idx) => {
                if (typeof item === 'string') return renderField(item);
                const cols = item.cols ?? `repeat(${item.row.length}, minmax(0, 1fr))`;
                return (
                  <div key={`row-${idx}`} className="grid gap-3" style={{ gridTemplateColumns: cols }}>
                    {item.row.map(renderField)}
                  </div>
                );
              });
            })()}
            {(computedLayout.aggregates.length > 0 || computedLayout.finalTotal) && (
              <div className="mt-6 pt-4 border-t border-border space-y-1.5">
                {computedLayout.aggregates.length > 0 && (
                  <dl className="space-y-1.5 pb-2">
                    {computedLayout.aggregates.map((k) => {
                      const userVal = (fields as Record<string, unknown>)[k];
                      const computed = computedValues[k];
                      const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                      return (
                        <div key={k} className="flex justify-between items-baseline gap-3">
                          <dt className="text-sm text-muted-foreground truncate">{summaryLabel(k)}</dt>
                          <dd className="text-sm font-medium tabular-nums whitespace-nowrap">{formatSummaryValue(k, v)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
                {computedLayout.finalTotal && (() => {
                  const k = computedLayout.finalTotal;
                  const userVal = (fields as Record<string, unknown>)[k];
                  const computed = computedValues[k];
                  const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                  // Innere Border nur wenn aggregates existieren — sonst hätten wir
                  // zwei direkt aufeinanderfolgende Striche (Outer + Inner) mit nur
                  // einer Aggregat-Zeile dazwischen → zu viel visuelles Rauschen.
                  const sep = computedLayout.aggregates.length > 0 ? 'pt-3 border-t border-border' : 'pt-1';
                  return (
                    <div className={`flex justify-between items-baseline gap-3 ${sep}`}>
                      <span className="text-base font-semibold text-foreground">{summaryLabel(k)}</span>
                      <span className="text-lg font-bold tabular-nums whitespace-nowrap text-foreground">{formatSummaryValue(k, v)}</span>
                    </div>
                  );
                })()}
              </div>
            )}
            {showErrors && missingRequired.length > 0 && (
              <p className="text-xs text-destructive flex items-center gap-1.5" role="alert">
                <IconAlertCircle className="h-3.5 w-3.5 shrink-0" />
                {t('missing_required')}
              </p>
            )}
            {recordId && (
              <div className="pt-2 border-t border-border">
                <AttachmentsSection appId={APP_IDS.AUFNAHMEANTRAG} recordId={recordId} />
              </div>
            )}
          </div>
          {submitError && (
            <div className="flex items-start gap-2 border-t border-destructive/20 bg-destructive/10 px-6 py-2.5 text-sm text-destructive" role="alert">
              <IconAlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">{submitError}</span>
            </div>
          )}
          <DialogFooter className="sticky bottom-0 border-t bg-background/95 backdrop-blur px-6 py-3 gap-2 max-sm:flex-row">
            <Button type="button" variant="outline" onClick={onClose} className="max-sm:h-12 max-sm:flex-1 max-sm:text-base">{t('cancel')}</Button>
            <Button
              type="submit"
              className="max-sm:h-12 max-sm:flex-1 max-sm:text-base"
              disabled={saving || !isDirty || (showErrors && missingRequired.length > 0)}
            >
              {saving ? t('saving') : defaultValues ? t('save') : t('create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}