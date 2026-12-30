import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useLocale } from '../lib/i18n';
import type { Game, Verse, QuizQuestion, BibleWord, BibleCharacter, Difficulty } from '../types/database';

export function useGames() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Game[]>('/games')
      .then((data) => setGames(data.sort((a, b) => a.min_age - b.min_age)))
      .catch((err) => console.error('Error fetching games:', err))
      .finally(() => setLoading(false));
  }, []);

  return { games, loading };
}

export function useVerses(difficulty?: Difficulty) {
  const locale=useLocale();
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({lang:locale});
    if (difficulty) params.set('difficulty',difficulty);
    const qs = '?'+params.toString();
    api.get<Verse[]>(`/verses${qs}`)
      .then(setVerses)
      .catch((err) => console.error('Error fetching verses:', err))
      .finally(() => setLoading(false));
  }, [difficulty,locale]);

  return { verses, loading };
}

export function useQuizQuestions(gameType: string, difficulty?: Difficulty) {
  const locale=useLocale();
  const key = gameType + ':' + (difficulty ?? '') + ':' + locale;
  const [result, setResult] = useState<{ key: string; questions: QuizQuestion[] } | null>(null);
  const empty = useState<QuizQuestion[]>([])[0];

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ game_type: gameType, lang:locale });
    if (difficulty) params.set('difficulty', difficulty);
    api.get<QuizQuestion[]>(`/quiz-questions?${params.toString()}`)
      .then(questions => { if (active) setResult({ key, questions }); })
      .catch(err => { console.error('Error fetching questions:', err); if (active) setResult({ key, questions: [] }); });
    return () => { active = false; };
  }, [gameType, difficulty, key, locale]);

  return { questions: result?.key === key ? result.questions : empty, loading: result?.key !== key };
}

export function useBibleWords(difficulty?: Difficulty) {
  const locale=useLocale();
  const [words, setWords] = useState<BibleWord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({lang:locale});
    if (difficulty) params.set('difficulty',difficulty);
    const qs = '?'+params.toString();
    api.get<BibleWord[]>(`/bible-words${qs}`)
      .then(setWords)
      .catch((err) => console.error('Error fetching words:', err))
      .finally(() => setLoading(false));
  }, [difficulty,locale]);

  return { words, loading };
}

export function useBibleCharacters(difficulty?: Difficulty) {
  const locale=useLocale();
  const [characters, setCharacters] = useState<BibleCharacter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({lang:locale});
    if (difficulty) params.set('difficulty',difficulty);
    const qs = '?'+params.toString();
    api.get<BibleCharacter[]>(`/bible-characters${qs}`)
      .then(setCharacters)
      .catch((err) => console.error('Error fetching characters:', err))
      .finally(() => setLoading(false));
  }, [difficulty,locale]);

  return { characters, loading };
}

export function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}
