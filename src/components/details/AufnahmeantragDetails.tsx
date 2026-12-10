import type { Aufnahmeantrag } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';

export interface AufnahmeantragDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Aufnahmeantrag;
}

export function AufnahmeantragDetails({
  record,
}: AufnahmeantragDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('aufnahmeantrag', 'anrede')} value={record.fields.anrede} format="pill" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'geburtsname')} value={record.fields.geburtsname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'geburtsort')} value={record.fields.geburtsort} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'staatsangehoerigkeit')} value={record.fields.staatsangehoerigkeit} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'beruf')} value={record.fields.beruf} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'adresszusatz')} value={record.fields.adresszusatz} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'ortsteil')} value={record.fields.ortsteil} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'telefon_privat')} value={record.fields.telefon_privat} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'telefon_mobil')} value={record.fields.telefon_mobil} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'abteilungen')} value={Array.isArray(record.fields.abteilungen) ? record.fields.abteilungen.map((v: unknown) => (v && typeof v === 'object' && 'label' in v) ? (v as {label: unknown}).label : v).join(', ') : null} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'mitgliedsart')} value={record.fields.mitgliedsart} format="pill" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'eintrittsdatum')} value={record.fields.eintrittsdatum} format="date" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'fruehere_mitgliedschaften')} value={record.fields.fruehere_mitgliedschaften} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'beitragszahlung')} value={record.fields.beitragszahlung} format="pill" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'kontoinhaber')} value={record.fields.kontoinhaber} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'iban')} value={record.fields.iban} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'bic')} value={record.fields.bic} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'bankname')} value={record.fields.bankname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'sepa_mandat')} value={record.fields.sepa_mandat} format="bool" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'erziehungsberechtigter_vorname')} value={record.fields.erziehungsberechtigter_vorname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'erziehungsberechtigter_nachname')} value={record.fields.erziehungsberechtigter_nachname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'erziehungsberechtigter_telefon')} value={record.fields.erziehungsberechtigter_telefon} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'spielerpass_vorhanden')} value={record.fields.spielerpass_vorhanden} format="bool" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'passnummer')} value={record.fields.passnummer} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'aerztliche_bedenken')} value={record.fields.aerztliche_bedenken} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'notfallkontakt_vorname')} value={record.fields.notfallkontakt_vorname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'notfallkontakt_nachname')} value={record.fields.notfallkontakt_nachname} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'notfallkontakt_telefon')} value={record.fields.notfallkontakt_telefon} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'kleidergroesse')} value={record.fields.kleidergroesse} format="pill" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'einverstaendnis_fotos')} value={record.fields.einverstaendnis_fotos} format="bool" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'einverstaendnis_datenschutz')} value={record.fields.einverstaendnis_datenschutz} format="bool" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'einverstaendnis_satzung')} value={record.fields.einverstaendnis_satzung} format="bool" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'herkunft')} value={record.fields.herkunft} format="text" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('aufnahmeantrag', 'unterschrift')} className="md:col-span-2">
          {record.fields.unterschrift ? (
            <MediaThumbnail src={record.fields.unterschrift as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
      </RecordSection>

      <RecordAttachments appId={APP_IDS.AUFNAHMEANTRAG} recordId={record.record_id} readOnly={!perms.canWrite('aufnahmeantrag')} />
    </>
  );
}
