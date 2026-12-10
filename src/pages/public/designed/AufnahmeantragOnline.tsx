// Generated from the plan — the page „aufnahmeantrag-online“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useAufnahmeantragOnlinePage } from '@/lib/journey/pages/AufnahmeantragOnline';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function AufnahmeantragOnline() {
  return <DesignedPage slug="aufnahmeantrag-online" blocks={PAGE_BLOCKS['aufnahmeantrag-online']} page={useAufnahmeantragOnlinePage()} draw={DRAW} />;
}
