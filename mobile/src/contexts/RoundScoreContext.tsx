import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type RoundScore = { score: number; max: number } | null;
const ScoreContext = createContext<RoundScore>(null);
const SetScoreContext = createContext<(score: RoundScore) => void>(() => {});

export function RoundScoreProvider({ children }: { children: ReactNode }) {
  const [score, setScore] = useState<RoundScore>(null);
  return (
    <SetScoreContext.Provider value={setScore}>
      <ScoreContext.Provider value={score}>{children}</ScoreContext.Provider>
    </SetScoreContext.Provider>
  );
}

export const useRoundScore = () => useContext(ScoreContext);

/** Scores are local to the current round; account points are handled by AuthContext. */
export function useReportRoundScore(score: number, max: number, active = true) {
  const report = useContext(SetScoreContext);
  const reported = useRef(false);
  useEffect(() => {
    if (active && max > 0) {
      reported.current = true;
      report({ score, max });
    } else if (reported.current) {
      reported.current = false;
      report(null);
    }
  }, [score, max, active, report]);
  useEffect(() => () => {
    if (reported.current) report(null);
  }, [report]);
}
