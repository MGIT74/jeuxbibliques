import { trUI } from '../lib/i18n';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Loader2, Check, X, Timer, BookOpen } from 'lucide-react';
import { GameWrapper } from '../components/shared/GameWrapper';
import { GameComplete } from '../components/shared/GameComplete';
import { useQuizQuestions, shuffleArray } from '../hooks/useGameData';
import { useScore } from '../hooks/useScore';
import type { Difficulty, QuizQuestion } from '../types/database';

const DURATIONS: Record<Difficulty, number> = { easy: 30, medium: 20, hard: 15 };
type QuizMode = 'discovery' | 'timed';

interface QuizGameProps {
  onBack: () => void;
  darkMode: boolean;
}

export function QuizGame({ onBack, darkMode }: QuizGameProps) {
  const [mode, setMode] = useState<QuizMode | null>(null);
  const [remaining, setRemaining] = useState(30);
  const deadline = useRef(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const { questions, loading } = useQuizQuestions('quiz', difficulty);
  const { saveScore } = useScore();

  const [gameQuestions, setGameQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const startTime = useRef(Date.now());
  const answered = useRef(false);

  const initGame = useCallback(() => {
    if (questions.length > 0) {
      startTime.current = Date.now(); answered.current = false; deadline.current = 0;
      setGameQuestions(shuffleArray(questions).slice(0, 10));
      setCurrentIndex(0);
      setRemaining(DURATIONS[difficulty]);
      setScore(0);
      setSelectedAnswer(null);
      setShowResult(false);
      setIsComplete(false);
    }
  }, [questions, difficulty]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const currentQuestion = gameQuestions[currentIndex];
  const maxScore = gameQuestions.length;

  const answers = useMemo(() => currentQuestion ? shuffleArray([currentQuestion.correct_answer, ...currentQuestion.wrong_answers]) : [], [currentQuestion]);

  const duration = DURATIONS[difficulty];
  const expire = useCallback(() => {
    if (answered.current) return;
    answered.current = true;
    setRemaining(0); setSelectedAnswer(null); setShowResult(true);
  }, []);

  useEffect(() => {
    if (mode !== 'timed' || !currentQuestion || loading || showResult || isComplete) return;
    const end = Date.now() + duration * 1000;
    deadline.current = end;
    setRemaining(duration);
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) expire();
    };
    const timer = window.setInterval(tick, 100);
    return () => { window.clearInterval(timer); deadline.current = 0; };
  }, [mode, currentQuestion, currentIndex, duration, loading, showResult, isComplete, expire, gameQuestions]);

  function handleAnswer(answer: string) {
    if (answered.current) return;
    if (mode === 'timed' && deadline.current && Date.now() >= deadline.current) { expire(); return; }
    answered.current = true;
    setSelectedAnswer(answer);
    setShowResult(true);
    if (answer === currentQuestion.correct_answer) setScore(s => s + 1);
  }

  function nextQuestion() {
    if (!answered.current) return;
    answered.current = false;
    if (currentIndex < maxScore - 1) {
      setRemaining(duration);
      setCurrentIndex(i => i + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setIsComplete(true);
      saveScore('quiz', score, maxScore, difficulty, Math.floor((Date.now() - startTime.current) / 1000));
    }
  }

  if (!mode) {
    return <GameWrapper title={trUI("Quiz Biblique")} score={0} maxScore={10} difficulty={difficulty}
      onDifficultyChange={(d) => { setMode(null); setDifficulty(d); }} onBack={onBack} onRestart={() => setMode(null)} darkMode={darkMode}>
      <section className="jb-quiz-modes">
        <h2>{trUI("Choisis ton mode de jeu")}</h2>
        <button onClick={() => { initGame(); setMode('discovery'); }} disabled={loading}><BookOpen size={28}/><strong>{trUI("Découverte")}</strong><span>{trUI("Apprends à ton rythme, sans limite de temps.")}</span></button>
        <button onClick={() => { initGame(); setMode('timed'); }} disabled={loading}><Timer size={28}/><strong>{trUI("Chrono")}</strong><span>{duration} secondes par question.</span></button>
      </section>
    </GameWrapper>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-lapis" size={48} />
      </div>
    );
  }

  if (isComplete) {
    return (
      <GameWrapper
        title={trUI("Quiz Biblique")}
        score={score}
        maxScore={maxScore}
        difficulty={difficulty}
        onDifficultyChange={(d) => { setMode(null); setDifficulty(d); }}
        onBack={onBack}
        onRestart={() => { initGame(); setMode(null); }}
        darkMode={darkMode}
        showDifficulty={false}
      >
        <GameComplete
          score={score}
          maxScore={maxScore}
          onRestart={() => { initGame(); setMode(null); }}
          onHome={onBack}
          darkMode={darkMode}
        />
      </GameWrapper>
    );
  }

  if (!currentQuestion) {
    return (
      <GameWrapper
        title={trUI("Quiz Biblique")}
        score={score}
        maxScore={maxScore}
        difficulty={difficulty}
        onDifficultyChange={(d) => { setMode(null); setDifficulty(d); }}
        onBack={onBack}
        onRestart={() => { initGame(); setMode(null); }}
        darkMode={darkMode}
      >
        <div className={`text-center py-12 ${darkMode ? 'text-parchment/60' : 'text-ink/70'}`}>
          {trUI("Aucune question disponible pour ce niveau.")}
        </div>
      </GameWrapper>
    );
  }

  return (
    <GameWrapper
      title={trUI("Quiz Biblique")}
      score={score}
      maxScore={maxScore}
      difficulty={difficulty}
      onDifficultyChange={(d) => { setMode(null); setDifficulty(d); }}
      onBack={onBack}
      onRestart={() => { initGame(); setMode(null); }}
      darkMode={darkMode}
    >
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
              Question {currentIndex + 1}/{gameQuestions.length}
            </span>
            <span className={`text-sm px-3 py-1 rounded-full ${darkMode ? 'bg-ink text-parchment/80' : 'bg-parchment-dim text-ink/70'}`}>
              {currentQuestion.category}
            </span>
          </div>
          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full jb-game-progress transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / gameQuestions.length) * 100}%` }}
            />
          </div>
        </div>

        {mode === 'timed' && <div className="jb-quiz-timer" style={{color: remaining <= 5 ? '#ef7777' : remaining <= 10 ? '#e5a749' : 'var(--jb-focus)'}} role="timer" aria-label={remaining + ' secondes restantes'}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--jb-line)" strokeWidth="6"/><circle className="jb-timer-ring" cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - remaining / duration)} transform="rotate(-90 50 50)"/></svg>
          <div><strong>{remaining}</strong><span>{trUI("SEC")}</span></div>
        </div>}
        <h3 className={`text-xl font-semibold mb-6 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
          {currentQuestion.question}
        </h3>

        <div className="space-y-3" key={currentIndex}>
          {answers.map((answer, index) => {
            const isCorrect = answer === currentQuestion.correct_answer;
            const isSelected = answer === selectedAnswer;

            let buttonClass = `w-full text-left p-4 rounded-xl border-2 transition-all `;

            if (showResult) {
              if (isCorrect) {
                buttonClass += 'border-green-500 bg-green-50 dark:bg-green-900/20';
              } else if (isSelected) {
                buttonClass += 'border-red-500 bg-red-50 dark:bg-red-900/20';
              } else {
                buttonClass += darkMode ? 'border-gold/10 bg-ink/40' : 'border-gold-dim/15 bg-parchment-dim';
              }
            } else {
              buttonClass += darkMode
                ? 'border-gray-700 hover:border-blue-500 hover:bg-gray-700'
                : 'border-gray-200 hover:border-blue-500 hover:bg-blue-50';
            }

            return (
              <button
                key={answer}
                onClick={() => handleAnswer(answer)}
                disabled={showResult}
                className={buttonClass + " jb-answer " + (showResult ? isCorrect ? "jb-correct" : isSelected ? "jb-wrong" : "" : "jb-enter")}
                style={{ animationDelay: showResult ? "0ms" : index * 45 + "ms" }}
              >
                <div className="flex items-center justify-between">
                  <span className={darkMode ? 'text-parchment' : 'text-ink'}>{answer}</span>
                  {showResult && isCorrect && <Check className="text-green-500" size={24} />}
                  {showResult && isSelected && !isCorrect && <X className="text-red-500" size={24} />}
                </div>
              </button>
            );
          })}
        </div>

        {showResult && (
          <div role="status" className={`jb-enter mt-6 p-4 rounded-xl ${darkMode ? 'bg-blue-900/20 border-blue-800' : 'bg-blue-50 border-blue-200'} border`}>
            <p className={`text-sm ${darkMode ? 'text-lapis-bright' : 'text-lapis-dim'}`}>
              <strong>{selectedAnswer === null ? "Temps écoulé ! Voici la bonne réponse." : selectedAnswer === currentQuestion.correct_answer ? "Bravo ! +1 au score" : "Bien essayé ! Voici la bonne réponse."}</strong><br/>{currentQuestion.explanation}
            </p>
            {currentQuestion.verse_reference && (
              <p className={`text-xs mt-2 ${darkMode ? 'text-lapis-bright' : 'text-lapis'}`}>
                {currentQuestion.verse_reference}
              </p>
            )}
          </div>
        )}
        {showResult && <button className="jb-game-primary w-full mt-4 rounded-full py-3 font-bold" onClick={nextQuestion}>{currentIndex === maxScore - 1 ? "Voir mon résultat" : "Question suivante →"}</button>}
      </div>
    </GameWrapper>
  );
}
