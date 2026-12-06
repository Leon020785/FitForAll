import { Screen } from '@/components/ui/Screen';
import { TrainerHub } from '@/components/TrainerHub';
import { tr } from '@/i18n';

/** "Træner og klient" som selvstændig side (det samme indhold som "Din træner" i Coach-fanen). */
export default function CoachingScreen() {
  return (
    <Screen title={tr.share.hubTitle} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      <TrainerHub />
    </Screen>
  );
}
