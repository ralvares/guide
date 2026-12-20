import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'spk-readiness-v1';

export interface ReadinessState {
  learnedTracks: string[];
  masteredCards: string[];
  reviewCards: string[];
}

const DEFAULT_STATE: ReadinessState = {
  learnedTracks: [],
  masteredCards: [],
  reviewCards: [],
};

function sanitizeIdList(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.filter((x): x is string => typeof x === 'string' && x.length > 0))];
}

function readStorage(): ReadinessState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ReadinessState>;
    return {
      learnedTracks: sanitizeIdList(parsed.learnedTracks),
      masteredCards: sanitizeIdList(parsed.masteredCards),
      reviewCards: sanitizeIdList(parsed.reviewCards),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeStorage(next: ReadinessState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function useReadiness() {
  const [state, setState] = useState<ReadinessState>(() => readStorage());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleTrackLearned = useCallback((trackId: string) => {
    setState((prev) => {
      const exists = prev.learnedTracks.includes(trackId);
      const next: ReadinessState = {
        ...prev,
        learnedTracks: exists
          ? prev.learnedTracks.filter((id) => id !== trackId)
          : [...prev.learnedTracks, trackId],
      };
      writeStorage(next);
      return next;
    });
  }, []);

  const markCard = useCallback((cardId: string, outcome: 'mastered' | 'review') => {
    setState((prev) => {
      const mastered = prev.masteredCards.filter((id) => id !== cardId);
      const review = prev.reviewCards.filter((id) => id !== cardId);
      if (outcome === 'mastered') mastered.push(cardId);
      else review.push(cardId);
      const next: ReadinessState = { ...prev, masteredCards: mastered, reviewCards: review };
      writeStorage(next);
      return next;
    });
  }, []);

  const resetFlashcards = useCallback(() => {
    setState((prev) => {
      const next: ReadinessState = { ...prev, masteredCards: [], reviewCards: [] };
      writeStorage(next);
      return next;
    });
  }, []);

  return {
    ...state,
    toggleTrackLearned,
    markCard,
    resetFlashcards,
  };
}
