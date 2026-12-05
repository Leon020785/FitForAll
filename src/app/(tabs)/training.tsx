import { router, useLocalSearchParams } from 'expo-router';

import { HistoryView } from '@/components/training/HistoryView';
import { PlanView } from '@/components/training/PlanView';
import { TodayView } from '@/components/training/TodayView';
import { Button } from '@/components/ui/Button';
import { tr } from '@/i18n';

type View = 'today' | 'plan' | 'history';
const VIEWS: View[] = ['today', 'plan', 'history'];

/**
 * Træning-fanen åbner på din plan (næste pas og øvelser).
 * Historik og "Log anden træning" åbnes med knapper fra planen og har en knap tilbage.
 */
export default function TrainingScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const view: View = VIEWS.includes(params.view as View) ? (params.view as View) : 'plan';
  if (view === 'plan') return <PlanView />;
  const back = (
    <Button label={tr.trainingViews.backToPlan} variant="light" onPress={() => router.setParams({ view: 'plan' })} />
  );
  if (view === 'history') return <HistoryView header={back} />;
  return <TodayView header={back} />;
}
