import { Link } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { tr } from '@/i18n';

import { ClientsList } from '@/components/ClientsList';

/** Fanen "Klienter" – kun synlig, når "Jeg er personlig træner" er slået til. */
export default function ClientsTab() {
  return (
    <Screen subtitle={tr.share.hubTitle} title={tr.share.clientsTitle}>
      <Link href="/share-plan" asChild>
        <Button label={tr.share.sharePlan} />
      </Link>
      <ClientsList />
    </Screen>
  );
}
