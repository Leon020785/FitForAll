import { useCallback, useEffect, useState } from 'react';

import { pickModel, sendChat } from '@/lib/ai/chat';
import { getAiConnection } from '@/lib/ai/key-store';
import { getReplyLanguage } from '@/lib/ai/language';
import { getValue, setValue } from '@/lib/db';
import { buildGuideRequest, guideKey, parseGuide, type ExerciseGuide } from '@/lib/exercises/guide';
import type { LibraryExercise } from '@/lib/exercises/library';

export type GuideState =
  | { status: 'loading' }
  | { status: 'ready'; guide: ExerciseGuide }
  /** Ingen AI forbundet: vis den engelske vejledning fra biblioteket. */
  | { status: 'no-ai' }
  | { status: 'error' };

/**
 * Guiden til en øvelse på brugerens sprog. Gemmes efter første gang,
 * så den ikke koster AI-forbrug igen.
 */
export function useExerciseGuide(name: string | null, library: LibraryExercise | null) {
  const [state, setState] = useState<GuideState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    const key = guideKey(getReplyLanguage(), library?.id ?? name);
    (async () => {
      setState({ status: 'loading' });
      const cached = parseGuide(JSON.parse((await getValue(key).catch(() => null)) ?? 'null'));
      if (cached) {
        if (!cancelled) setState({ status: 'ready', guide: cached });
        return;
      }
      const connection = await getAiConnection();
      if (!connection) {
        if (!cancelled) setState({ status: 'no-ai' });
        return;
      }
      try {
        const model = await pickModel(connection.provider, connection.apiKey);
        const { system, user } = buildGuideRequest(name, library);
        const reply = await sendChat(connection.provider, connection.apiKey, model, system, [{ role: 'user', content: user }], {
          json: true,
        });
        const guide = parseGuide(reply);
        if (!guide) throw new Error('empty guide');
        await setValue(key, JSON.stringify(guide)).catch(() => undefined);
        if (!cancelled) setState({ status: 'ready', guide });
      } catch {
        if (!cancelled) setState({ status: 'error' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name, library, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { state, retry };
}
