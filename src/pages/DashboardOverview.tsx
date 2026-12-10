import { useMemo, useState } from 'react';
import { format, differenceInCalendarDays, parseISO } from 'date-fns';
import { IconUsers, IconUserPlus, IconShieldCheck, IconChevronRight } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { ChartWidget, type ChartRow, type ChartSegment } from '@/components/widgets/ChartWidget';
import { AufnahmeantragOnlineQr } from '@/components/widgets/JoinQr';
import { formatDate, lookupKey } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel } from '@/i18n';
import { countOf } from '@/config/plan';
import type { Aufnahmeantrag } from '@/types/app';

type Filter = 'all' | 'neu' | 'ohneEinverstaendnis';

const fullName = (r: Aufnahmeantrag) =>
  [r.fields.vorname, r.fields.nachname].filter(Boolean).join(' ') || '—';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { aufnahmeantrag } = data;
  const crud = useEntityCrud(data);
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');
  const [sel, setSel] = useState<ChartSegment<Aufnahmeantrag> | null>(null);

  const sorted = useMemo(
    () => [...aufnahmeantrag].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [aufnahmeantrag],
  );
  const rows = useMemo<ChartRow<Aufnahmeantrag>[]>(
    () => aufnahmeantrag.map(r => ({ id: `aufnahmeantrag:${r.record_id}`, data: r })),
    [aufnahmeantrag],
  );

  const isNeu = (r: Aufnahmeantrag) => {
    const d = r.createdat ? parseISO(r.createdat) : null;
    return !!d && differenceInCalendarDays(clock, d) <= 7;
  };
  const missingConsent = (r: Aufnahmeantrag) =>
    !r.fields.einverstaendnis_datenschutz || !r.fields.einverstaendnis_satzung;
  const jugend = sorted.filter(r => lookupKey(r.fields.mitgliedsart) === 'jugendlicher');
  const neu = sorted.filter(isNeu);
  const ohne = sorted.filter(missingConsent);

  const visible = sorted.filter(r => {
    if (filter === 'neu' && !isNeu(r)) return false;
    if (filter === 'ohneEinverstaendnis' && !missingConsent(r)) return false;
    if (sel && !sel.test({ id: `aufnahmeantrag:${r.record_id}`, data: r })) return false;
    return true;
  });

  const context = (() => {
    if (sorted.length === 0) return tx('Noch kein Antrag eingegangen — teile den Link zum Online-Antrag.');
    const names = namen(sorted.slice(0, 3).map(fullName));
    return neu.length > 0
      ? tx`Zuletzt beantragt: ${names} — ${countOf('aufnahmeantrag', neu.length, appLabel('aufnahmeantrag'))} in den letzten 7 Tagen.`
      : tx`Zuletzt beantragt: ${names}. Seit einer Woche ist nichts Neues eingegangen.`;
  })();

  const toggle = (f: Filter) => setFilter(cur => (cur === f ? 'all' : f));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{gruss(clock)}</h1>
          <p className="text-muted-foreground">{context}</p>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Neu (7 Tage)')}
              value={neu.length}
              icon={<IconUserPlus size={18} className="text-muted-foreground" />}
              onClick={() => toggle('neu')}
              active={filter === 'neu'}
            />
            <StatStripItem
              title={tx('Ohne Datenschutz/Satzung')}
              value={ohne.length}
              icon={<IconShieldCheck size={18} className="text-muted-foreground" />}
              tone={ohne.length > 0 ? 'warning' : 'default'}
              onClick={() => toggle('ohneEinverstaendnis')}
              active={filter === 'ohneEinverstaendnis'}
            />
            <StatStripItem
              title={tx('Anträge gesamt')}
              value={sorted.length}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5 pb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {tx('Neueste Aufnahmeanträge')}
              </h2>
              <span className="text-sm text-muted-foreground">
                {countOf('aufnahmeantrag', visible.length, appLabel('aufnahmeantrag'))}
              </span>
            </div>
            {visible.length === 0 ? (
              <p className="px-6 pb-6 text-sm text-muted-foreground">
                {tx('Keine Anträge für diese Auswahl.')}
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {visible.slice(0, 12).map(r => (
                  <li key={r.record_id}>
                    <button
                      type="button"
                      onClick={() => crud.aufnahmeantrag.openDetail(r)}
                      className="flex w-full items-center gap-3 px-6 py-3 text-left hover:bg-muted/60 transition-colors min-h-12"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{fullName(r)}</div>
                        <div className="truncate text-sm text-muted-foreground">
                          {r.fields.mitgliedsart?.label ?? '—'}
                          {r.fields.abteilungen?.length
                            ? ` · ${r.fields.abteilungen.map(a => a.label).join(', ')}`
                            : ''}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-sm">
                        <div className="text-muted-foreground">{tx('Eintritt')}</div>
                        <div>{r.fields.eintrittsdatum ? formatDate(r.fields.eintrittsdatum) : '—'}</div>
                      </div>
                      <IconChevronRight size={16} className="shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        aside={
          <>
            <ChartWidget<Aufnahmeantrag>
              title={tx('Anträge je Mitgliedsart')}
              rows={rows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.mitgliedsart, label: tx('Mitgliedsart') }}
              interaction={{ mode: 'filter', selectedKey: sel?.key ?? null, onSelect: setSel }}
            />
            <ChartWidget<Aufnahmeantrag>
              title={tx('Anträge je Abteilung')}
              rows={rows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.abteilungen, label: tx('Abteilung') }}
            />
            <WorkList
              title={tx('Jugendliche — Erziehungsberechtigte')}
              items={jugend.map(r => {
                const eb = [r.fields.erziehungsberechtigter_vorname, r.fields.erziehungsberechtigter_nachname]
                  .filter(Boolean)
                  .join(' ');
                return {
                  id: r.record_id,
                  title: fullName(r),
                  secondLine: eb ? (
                    <span className="text-muted-foreground">
                      {eb}
                      {r.fields.erziehungsberechtigter_telefon ? ` · ${r.fields.erziehungsberechtigter_telefon}` : ''}
                    </span>
                  ) : (
                    <span className="font-medium text-amber-600">{tx('Erziehungsberechtigte/r fehlt')}</span>
                  ),
                };
              })}
              onItemClick={id => {
                const r = jugend.find(x => x.record_id === id);
                if (r) crud.aufnahmeantrag.openDetail(r);
              }}
              empty={{ text: tx('Keine Anträge von Jugendlichen.') }}
            />
            <div className="rounded-[27px] bg-card shadow-lg overflow-hidden px-6 py-5 space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {tx('Online-Antrag teilen')}
              </h2>
              <AufnahmeantragOnlineQr />
            </div>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
