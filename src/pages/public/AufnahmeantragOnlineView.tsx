import { useEffect, useRef, type ReactNode } from 'react';
import { IconArrowLeft, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useAufnahmeantragOnlinePage } from '@/lib/journey/pages/AufnahmeantragOnline';
import { Bound } from '@/components/blocks/Bound';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

const SLUG = 'aufnahmeantrag-online';

export default function AufnahmeantragOnlineView() {
  const page = useAufnahmeantragOnlinePage();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist nicht mehr gültig. Bitte öffne den Link oder QR-Code erneut.')}
        </p>
      </PublicShell>
    );
  }

  const labels: Record<string, string> = { abteilungen: tx('Gewünschte Abteilungen (Mehrfachauswahl)') };
  const placeholders: Record<string, string> = {
    titel: tx('z. B. Dr.'),
    geburtsname: tx('Nur falls abweichend'),
    adresszusatz: tx('z. B. Hinterhaus, 2. Etage'),
    email: tx('name@beispiel.de'),
    fruehere_mitgliedschaften: tx('Vereine und Zeiträume'),
    iban: tx('DE00 0000 0000 0000 0000 00'),
    aerztliche_bedenken: tx('Allergien, Einschränkungen, Medikamente'),
    herkunft: tx('z. B. Freunde, Website, Schule'),
    bemerkungen: tx('Was möchten Sie uns noch mitteilen?'),
  };

  const fieldGrid = (keys: string[]): ReactNode => (
    <div className="grid gap-3 sm:grid-cols-2" data-entry-fields="">
      {keys.filter(k => e.fields.includes(k)).map(k => {
        const kind = e.form.rules[k]?.kind;
        const wide = kind === 'textarea' || kind === 'lookup' || kind === 'multilookup' || kind === 'bool' || kind === 'file';
        const drawn = (
          <Bound
            key={k}
            form={e.form}
            name={k}
            label={labels[k]}
            placeholder={placeholders[k]}
            className={wide ? 'sm:col-span-2' : undefined}
            rows={4}
          />
        );
        const fb = e.fieldBlock(k);
        return fb
          ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`${SLUG}/${fb.id}`} contract={fb} fallback={drawn} /></div>
          : drawn;
      })}
    </div>
  );

  const displayBlocks = (place: 'before' | 'after'): ReactNode => e.displayBlocks.filter(b => b.place === place).map(b => (
    <CustomSlot key={b.contract.id} slot={`${SLUG}/${b.contract.id}`} contract={b.contract} fallback={null} />
  ));

  const sendState = e.submit.error ? (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p>
  ) : e.blocked ? (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p>
  ) : null;

  let body: ReactNode;
  if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3" data-entry-state="empty">
        <p className="text-sm text-muted-foreground">{tx('Gerade ist der Antrag nicht verfügbar. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
        heading={tx('Vielen Dank, Ihr Aufnahmeantrag ist bei uns eingegangen.')}
        rows={e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))} rowsProps={{ 'data-entry-sent': '' }}
        actions={(
          <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
            {tx('Weiteren Antrag stellen')}
          </Button>
        )} />
    );
  } else if (e.wizard) {
    const W = e.wizard;
    body = (
      <div className="flex flex-col gap-6">
        {displayBlocks('before')}
        <p className="text-base font-medium">{tx('Ihre Angaben für die Mitgliedschaft bei Grün-Weiß Süd')}</p>
        <IntentWizardShell currentStep={W.step} onStepChange={W.go} forms={[e.form]} draftKey={W.draftKey} back={false} surface="plain">
          {W.steps.map((keys, i) => {
            const n = i + 1;
            const last = n === W.steps.length && !W.review;
            const title = page.stepTitles[i] || tx('Deine Angaben');
            const nextTitle = n === W.steps.length ? tx('Prüfen') : page.stepTitles[i + 1] || undefined;
            return (
              <WizardStep key={`step-${n}`} label={title}>
                <form
                  onSubmit={ev => {
                    if (last) { void e.send(ev); return; }
                    ev.preventDefault();
                    ev.currentTarget.querySelector<HTMLButtonElement>('[data-journey-next]')?.click();
                  }}
                  noValidate
                  className="flex flex-col gap-4"
                  data-entry-state="form"
                  data-entry-step={n}
                >
                  {fieldGrid(keys)}
                  {last ? (
                    <>
                      {sendState}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <Button type="button" variant="ghost" className="min-h-11 gap-1.5" onClick={() => W.go(n - 1)} data-journey-back="">
                          <IconArrowLeft size={16} aria-hidden="true" />{tx('Zurück')}
                        </Button>
                        <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
                          {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                          {e.submit.submitting ? tx('Wird gesendet …') : tx('Antrag absenden')}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <StepNav onNext={W.check} nextStepLabel={nextTitle} />
                  )}
                </form>
              </WizardStep>
            );
          })}
          {W.review ? (
            <WizardStep key="review" label={tx('Prüfen')}>
              <div className="flex flex-col gap-4">
                <SummaryStep
                  forms={[e.form]}
                  submit={e.submit}
                  confirmLabel={tx('Antrag absenden')}
                  variants={[{ id: 'send', label: tx('Antrag absenden'), confirm: () => e.send() }]}
                />
                {e.blocked ? (
                  <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p>
                ) : null}
              </div>
            </WizardStep>
          ) : null}
        </IntentWizardShell>
        {displayBlocks('after')}
      </div>
    );
  } else {
    body = null;
  }

  return (
    <PublicShell title={page.heading} description={tx('Füllen Sie den Aufnahmeantrag in wenigen Schritten aus und unterschreiben Sie am Ende mit dem Finger.')}>
      {body}
    </PublicShell>
  );
}
