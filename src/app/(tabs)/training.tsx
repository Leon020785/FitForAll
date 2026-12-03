import { router, useLocalSearchParams } from 'expo-router';

import { HistoryView } from '@/components/training/HistoryView';
import { PlanView } from '@/components/training/PlanView';
import { TodayView } from '@/components/training/TodayView';
import { Segmented } from '@/components/ui/Segmented';
import { da } from '@/i18n/da';

type View = 'today' | 'plan' | 'history';
const VIEWS: View[] = ['today', 'plan', 'history'];

/** Træning-fanen: I dag · Plan · Historik (med kalender og rapport). */
export default function TrainingScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const view: View = VIEWS.includes(params.view as View) ? (params.view as View) : 'today';
  const header = (
    <Segmented
      options={VIEWS.map((v) => ({ value: v, label: da.trainingViews[v] }))}
      value={view}
      onChange={(v) => router.setParams({ view: v })}
    />
  );
  if (view === 'plan') return <PlanView header={header} />;
  if (view === 'history') return <HistoryView header={header} />;
  return <TodayView header={header} />;
}
