import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { translateTexts } from '../services/speech';
import {
  getLanguageId,
  subscribeLanguageChange,
} from '../services/userStore';

/**
 * Current app language from Profile / Change language.
 * `null` until the first read completes (avoids treating unknown as English).
 */
export function useLanguageId(): string | null {
  const [languageId, setLanguageId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void getLanguageId().then((id) => {
        if (alive) {
          setLanguageId(id || 'en');
        }
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  useEffect(() => subscribeLanguageChange((id) => setLanguageId(id || 'en')), []);

  return languageId;
}

/**
 * Live-translate a fixed English UI copy map via Google Translate (backend).
 * Returns English immediately, then swaps in translated strings when ready.
 * Re-runs when Profile language changes or the screen gains focus.
 */
export function useLiveCopy<T extends Record<string, string>>(english: T): T {
  const languageId = useLanguageId();
  const fingerprint = useMemo(() => JSON.stringify(english), [english]);
  const [copy, setCopy] = useState<T>(english);

  useEffect(() => {
    setCopy(english);
    if (!languageId || languageId === 'en') {
      return;
    }
    let alive = true;
    (async () => {
      try {
        const keys = Object.keys(english) as Array<keyof T>;
        const values = keys.map((key) => String(english[key] ?? ''));
        const translated = await translateTexts(values, languageId, 'en');
        if (!alive) {
          return;
        }
        const next = { ...english };
        keys.forEach((key, index) => {
          const value = translated[index];
          if (typeof value === 'string' && value.trim()) {
            next[key] = value as T[keyof T];
          }
        });
        setCopy(next);
      } catch (error) {
        console.warn(
          '[useLiveCopy] translate failed',
          error instanceof Error ? error.message : error,
        );
      }
    })();
    return () => {
      alive = false;
    };
    // fingerprint captures english content changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fingerprint, languageId]);

  return copy;
}

/** Translate an arbitrary list of English strings for the current app language. */
export async function liveTranslateList(texts: string[]): Promise<string[]> {
  const languageId = await getLanguageId();
  if (languageId === 'en' || !texts.length) {
    return texts.map(String);
  }
  try {
    return await translateTexts(texts, languageId, 'en');
  } catch (error) {
    console.warn(
      '[liveTranslateList] translate failed',
      error instanceof Error ? error.message : error,
    );
    return texts.map(String);
  }
}
