import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useLanguageId } from './useLiveCopy';
import { fetchSchemes, translateSchemeBatch, type SchemeRecord } from '../services/schemes';
import { getLanguageId } from '../services/userStore';

const FIRST_BATCH = 4;
const NEXT_BATCH = 3;

function isNational(item: SchemeRecord): boolean {
  if (item.scope === 'national') {
    return true;
  }
  const state = (item.state || '').trim().toLowerCase();
  return !state || state === 'all' || state === 'india' || state === 'national' || state === 'central';
}

/**
 * Load schemes in English, then progressively live-translate for Profile language.
 */
export function useProgressiveSchemeTranslate() {
  const languageId = useLanguageId();
  const [stateName, setStateName] = useState('');
  const [casteName, setCasteName] = useState('');
  const [schemes, setSchemes] = useState<SchemeRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'empty' | 'error' | ''>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [translateProgress, setTranslateProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const runId = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (languageId == null) {
        return undefined;
      }

      const myRun = ++runId.current;
      let active = true;
      setSchemes([]);
      setStatus('loading');
      setErrorMessage('');
      setTranslateProgress(null);

      (async () => {
        try {
          const lang = await getLanguageId();
          const result = await fetchSchemes({ refresh: true });
          if (!active || myRun !== runId.current) {
            return;
          }

          setStateName(result.state);
          setCasteName(result.caste || '');
          setSchemes(result.schemes);
          setStatus(result.schemes.length ? '' : 'empty');

          console.log(
            `[schemes] loaded=${result.schemes.length} lang=${lang} hookLang=${languageId}`,
          );

          if (lang === 'en' || !result.schemes.length) {
            if (lang === 'en') {
              console.warn('[schemes] skip translate — language is en. Change language in Profile.');
            }
            return;
          }

          setTranslateProgress({ done: 0, total: result.schemes.length });
          const ordered = [
            ...result.schemes.filter(isNational),
            ...result.schemes.filter((item) => !isNational(item)),
          ];
          const working = result.schemes.map((scheme) => ({ ...scheme }));
          const idToIndex = new Map(working.map((scheme, index) => [scheme.id, index]));

          let done = 0;
          const runBatch = async (slice: SchemeRecord[]) => {
            try {
              const translated = await translateSchemeBatch(slice, lang, 'card');
              if (!active || myRun !== runId.current) {
                return;
              }
              translated.forEach((scheme) => {
                const index = idToIndex.get(scheme.id);
                if (index != null) {
                  working[index] = scheme;
                }
              });
            } catch (error) {
              console.warn(
                '[schemes] batch translate failed',
                error instanceof Error ? error.message : error,
              );
            }
            if (!active || myRun !== runId.current) {
              return;
            }
            done += slice.length;
            setSchemes(working.map((scheme) => ({ ...scheme })));
            setTranslateProgress({ done, total: ordered.length });
          };

          await runBatch(ordered.slice(0, FIRST_BATCH));
          for (let i = FIRST_BATCH; i < ordered.length; i += NEXT_BATCH) {
            if (!active || myRun !== runId.current) {
              return;
            }
            await runBatch(ordered.slice(i, i + NEXT_BATCH));
          }
          if (active && myRun === runId.current) {
            setTranslateProgress(null);
          }
        } catch (error) {
          if (!active || myRun !== runId.current) {
            return;
          }
          setSchemes([]);
          setStatus('error');
          setErrorMessage(error instanceof Error ? error.message : 'Could not load schemes.');
          setTranslateProgress(null);
        }
      })();

      return () => {
        active = false;
      };
    }, [languageId]),
  );

  const national = schemes.filter(isNational);
  const stateSchemes = schemes.filter((item) => !isNational(item));

  function mergeTranslatedScheme(next: SchemeRecord) {
    setSchemes((current) =>
      current.map((item) => (item.id === next.id ? { ...item, ...next } : item)),
    );
  }

  return {
    languageId,
    stateName,
    casteName,
    schemes,
    national,
    stateSchemes,
    status,
    errorMessage,
    translateProgress,
    mergeTranslatedScheme,
    isNational,
  };
}
