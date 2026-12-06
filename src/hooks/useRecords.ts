import { useEffect, useState } from 'react';

import { useTraining } from '@/context/TrainingContext';
import { computeRecords, type PersonalRecord, type RecordActivity } from '@/lib/gps/records';
import { loadRecordActivities } from '@/lib/gps/store';

/** Personlige rekorder + turene bag dem. Opdateres, når en træning gemmes eller slettes. */
export function useRecords(): { records: PersonalRecord[]; activities: RecordActivity[] } {
  const { revision } = useTraining();
  const [state, setState] = useState<{ records: PersonalRecord[]; activities: RecordActivity[] }>({ records: [], activities: [] });
  useEffect(() => {
    loadRecordActivities()
      .then((activities) => setState({ activities, records: computeRecords(activities) }))
      .catch(() => undefined);
  }, [revision]);
  return state;
}
