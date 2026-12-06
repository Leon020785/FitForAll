import { Link } from 'expo-router';

import { ClientsList } from '@/components/ClientsList';
import { SentHistory } from '@/components/SentHistory';
import { Button } from '@/components/ui/Button';
import { tr } from '@/i18n';

/** "Klienter" i Coach-fanen (kun for trænere): del en plan + alle klienter med udvikling. */
export function ClientsSection() {
  return (
    <>
      <Link href="/share-plan" asChild>
        <Button label={tr.share.sharePlan} />
      </Link>
      <ClientsList />
      <SentHistory kinds={['plan']} title={tr.sentHistory.titleTrainer} />
    </>
  );
}
