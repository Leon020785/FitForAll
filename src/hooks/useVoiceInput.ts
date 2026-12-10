import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { tr } from '@/i18n';

/**
 * Tal i stedet for at skrive: ét tryk starter, ét tryk stopper.
 * Bruger telefonens egen talegenkendelse – på selve telefonen, når det er muligt.
 * Kræver et nyt app-build; i Expo Go og på web er knappen skjult.
 */
type Speech = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

function speech(): Speech | null {
  if (Platform.OS === 'web') return null;
  // Findes modulet ikke i denne app (fx Expo Go eller et ældre build), må pakken slet ikke indlæses –
  // ellers går appen ned ved start.
  if (!requireOptionalNativeModule('ExpoSpeechRecognition')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = (require('expo-speech-recognition') as typeof import('expo-speech-recognition')).ExpoSpeechRecognitionModule;
    return mod.isRecognitionAvailable() ? mod : null;
  } catch {
    return null;
  }
}

export function useVoiceInput(onText: (text: string, final: boolean) => void) {
  const [mod] = useState<Speech | null>(() => speech());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    if (!mod) return;
    const subs = [
      mod.addListener('result', (e) => {
        const text = e.results[0]?.transcript ?? '';
        if (text) onTextRef.current(text, e.isFinal);
      }),
      mod.addListener('end', () => setListening(false)),
      mod.addListener('error', (e) => {
        setListening(false);
        // "Ingen tale" er ikke en rigtig fejl – brugeren sagde bare ingenting.
        if (e.error !== 'no-speech' && e.error !== 'aborted') setError(tr.voice.failed);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [mod]);

  const start = async () => {
    if (!mod) return;
    setError(null);
    const perm = await mod.requestPermissionsAsync();
    if (!perm.granted) {
      setError(tr.voice.denied);
      return;
    }
    mod.start({
      lang: tr.voice.lang,
      interimResults: true,
      continuous: false,
      // Behold lyden på telefonen, når den kan genkende sproget selv.
      requiresOnDeviceRecognition: mod.supportsOnDeviceRecognition(),
      addsPunctuation: true,
    });
    setListening(true);
  };

  const stop = () => {
    mod?.stop();
    setListening(false);
  };

  return { available: mod !== null, listening, error, start, stop, toggle: () => (listening ? stop() : start()) };
}
