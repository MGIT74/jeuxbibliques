import { trUI, getLocale } from '../lib/i18n';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameMotion, RoundProgress } from '../components/GameMotion';
import { Confetti } from '../components/Confetti';
import { PressableScale } from '../components/PressableScale';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../lib/api';
import type { Card, Difficulty, QuizQuestion } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { Button, Loading } from '../components/ui';
import { Icon } from '../components/Icon';
import { tap } from '../lib/feedback';
import { colors, fonts, radius } from '../theme';

const DURATIONS: Record<Difficulty, number> = { easy: 30, medium: 20, hard: 15 };

const GAME_TYPE: Record<string, string> = {
  quiz: 'quiz',
  'true-false': 'true_false',
  'who-said': 'who_said',
};

export const QUESTION_GAME_SLUGS = Object.keys(GAME_TYPE);

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LEVELS: { key: Difficulty; label: string }[] = [
  { key: 'easy', label: 'Facile' },
  { key: 'medium', label: 'Moyen' },
  { key: 'hard', label: 'Difficile' },
];

export function QuestionGame({ slug, onExit }: { slug: string; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { saveScore } = useAuth();
  const [timed, setTimed] = useState(false);
  const [remaining, setRemaining] = useState(30);
  const [expired, setExpired] = useState(false);
  const deadline = useRef(0);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [done, setDone] = useState(false);
  const [unlocked, setUnlocked] = useState<Card[]>([]);
  const startedAt = useRef(Date.now());
  const answerLock = useRef(false);

  const start = useCallback(async (level: Difficulty) => {
    answerLock.current = false; deadline.current = 0; setExpired(false);
    setRemaining(DURATIONS[level]);
    setDifficulty(level);
    setLoading(true);
    setError(null); setSaveError(false);
    try {
      const data = await api.get<QuizQuestion[]>(`/quiz-questions?game_type=${GAME_TYPE[slug]}&difficulty=${level}&lang=${getLocale()}`);
      setQuestions(shuffle(data).slice(0, 10));
      setIndex(0); setScore(0); setSelected(null); setDone(false); setUnlocked([]);
      startedAt.current = Date.now();
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [slug]);

  const current = questions[index];
  const answers = useMemo(
    () => (current ? shuffle(slug==='true-false'?['Vrai','Faux']:[current.correct_answer, ...current.wrong_answers]) : []),
    [current,slug],
  );

  async function finish(finalScore: number) {
    setDone(true);
    if (finalScore / questions.length >= 0.5) setTimeout(() => tap('success'), 300);
    setSaving(true); setSaveError(false);
    try {
      const res = await saveScore({
        game_slug: slug,
        score: finalScore,
        max_score: questions.length,
        difficulty,
        time_spent: Math.floor((Date.now() - startedAt.current) / 1000),
      });
      if (res.newly_unlocked_cards?.length) setUnlocked(res.newly_unlocked_cards);
    } catch { setSaveError(true); } finally { setSaving(false); }
  }

  const duration = DURATIONS[difficulty ?? 'easy'];
  const expire = useCallback(() => {
    if (answerLock.current) return;
    answerLock.current = true;
    setRemaining(0); setExpired(true);
  }, []);
  useEffect(() => {
    if (slug !== 'quiz' || !timed || !difficulty || !current || loading || error || done || selected !== null || expired) return;
    const end = Date.now() + duration * 1000;
    deadline.current = end; setRemaining(duration);
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (!left) expire();
    };
    const timer = setInterval(tick, 100);
    return () => { clearInterval(timer); deadline.current = 0; };
  }, [slug, timed, difficulty, current, index, loading, error, done, selected, expired, duration, expire, questions]);

  function answer(a: string) {
    if (answerLock.current) return;
    if (timed && deadline.current && Date.now() >= deadline.current) { expire(); return; }
    answerLock.current = true;
    setSelected(a);
    const correct = a === current.correct_answer;
    tap(correct ? 'success' : 'error');
    if (correct) setScore(s => s + 1);
  }
  function nextQuestion() {
    if (!answerLock.current) return;
    answerLock.current = false;
    if (index < questions.length - 1) {
      setRemaining(duration);
      setIndex(i => i + 1); setSelected(null); setExpired(false);
    } else { void finish(score); }
  }

  useEffect(() => { /* réinitialise si on change de jeu */ setDifficulty(null); setTimed(false); setExpired(false); }, [slug]);

  useReportRoundScore(score, questions.length, !!difficulty && !loading && !error);

  // 1) choix de la difficulté
  if (!difficulty) {
    return (
      <View style={s.center}>
        <Text style={s.h2}>{trUI("Choisis ton niveau")}</Text>
        {slug === 'quiz' && <View style={{alignSelf:'stretch',gap:8}}>
          <Button title={(!timed ? '✓ ' : '') + 'Découverte · sans chrono'} variant={timed ? 'ghost' : 'primary'} onPress={() => setTimed(false)}/>
          <Button title={(timed ? '✓ ' : '') + 'Chrono · 30 / 20 / 15 sec'} variant={timed ? 'primary' : 'ghost'} onPress={() => setTimed(true)}/>
        </View>}
        {LEVELS.map((l) => (
          <Button key={l.key} title={trUI(l.label) + (slug === 'quiz' && timed ? ' · ' + DURATIONS[l.key] + ' s' : '')} onPress={() => start(l.key)} style={{ alignSelf: 'stretch' }} />
        ))}
      </View>
    );
  }

  if (loading) return <Loading />;

  if (error || questions.length === 0) {
    return (
      <View style={s.center}>
        <Text style={s.body}>{error ?? trUI('Aucune question disponible pour ce niveau.')}</Text>
        <Button title={trUI("Changer de niveau")} onPress={() => setDifficulty(null)} />
        <Button title={trUI("Retour")} variant="ghost" onPress={onExit} />
      </View>
    );
  }

  // 3) fin de partie
  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    const victory = pct >= 50;
    return (
      <View style={{ flex: 1 }}>
      <View style={s.center}>
        <GameMotion effect="success" style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.inverseSurface, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.gold }}>
          <Icon name={pct >= 70 ? 'trophy' : pct >= 40 ? 'ribbon' : 'book'} size={46} color={colors.goldBright} />
        </GameMotion>
        <View style={{flexDirection:"row", gap:8}}>{[1,2,3].map((n) => <GameMotion key={n} delay={n*120} effect="enter"><Icon name={n <= (pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0) ? "star" : "star-outline"} size={29} color={colors.goldBright}/></GameMotion>)}</View>
        <Text style={s.h2}>{score} / {questions.length}</Text>
        {victory && <Text style={s.victory}>{trUI("Victoire !")}</Text>}
        <Text style={s.body}>{pct}% {trUI('de réussite')}</Text>
        {saving && <Text style={s.body}>{trUI("Enregistrement des points…")}</Text>}
        {saveError && <Text style={[s.body, {color: colors.red}]}>{trUI("Les points n’ont pas pu être confirmés. Vérifie ta connexion.")}</Text>}
        {unlocked.map((c) => (
          <Text key={c.id} style={s.unlock}><Icon name="albums" size={15} color={colors.goldDim} /> {trUI('Nouvelle carte débloquée :')} {c.name}</Text>
        ))}
        <Button disabled={saving} title={trUI("Rejouer")} onPress={() => start(difficulty)} style={{ alignSelf: 'stretch' }} />
        {slug === "quiz" && <Button disabled={saving} title={trUI("Changer de mode ou de niveau")} variant="ghost" onPress={() => setDifficulty(null)} style={{alignSelf:"stretch"}}/>}
        <Button title={trUI("Retour aux jeux")} variant="ghost" onPress={onExit} style={{ alignSelf: 'stretch' }} />
      </View>
      {victory && <Confetti />}
      </View>
    );
  }

  // 2) question en cours
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={s.progress}>{trUI('Question')} {index + 1} / {questions.length} · {trUI('Score')} {score}</Text>
      <RoundProgress score={index + 1} max={questions.length} accent="#ffce70"/>
      {slug === 'quiz' && timed && <View accessible accessibilityLabel={remaining + ' secondes restantes'} style={{alignSelf:'center',width:100,height:100,alignItems:'center',justifyContent:'center'}}>
        {Array.from({length:60},(_,i) => {
          const angle = i * Math.PI / 30 - Math.PI / 2;
          const tint = remaining <= 5 ? colors.red : remaining <= 10 ? '#e5a749' : colors.goldDim;
          return <View key={i} style={{position:'absolute',left:47+Math.cos(angle)*44,top:47+Math.sin(angle)*44,width:6,height:6,borderRadius:3,backgroundColor:i < remaining/duration*60 ? tint : colors.border}}/>;
        })}
        <Text style={{fontFamily:fonts.bodyBold,fontSize:32,color:remaining <= 5 ? colors.red : colors.ink}}>{remaining}</Text><Text style={s.progress}>{trUI("SEC")}</Text>
      </View>}
      <GameMotion key={index} style={s.questionBox}>
        <Text style={s.question}>{current.question}</Text>
        {current.verse_reference ? <Text style={s.ref}>{current.verse_reference}</Text> : null}
      </GameMotion>
      {answers.map((a, i) => {
        const isCorrect = a === current.correct_answer;
        const showState = selected !== null || expired;
        const bg = !showState ? colors.surface : isCorrect ? 'rgba(63,155,110,0.15)' : a === selected ? 'rgba(200,80,61,0.15)' : colors.surface;
        const border = !showState ? (colors.goldDim + '66') : isCorrect ? colors.green : a === selected ? colors.red : colors.border;
        return (
          <GameMotion key={index + a} effect={showState ? isCorrect ? "success" : a === selected ? "error" : "none" : "enter"} delay={showState ? 0 : i * 45}>
          <PressableScale disabled={showState} onPress={() => answer(a)} style={[s.answer, { backgroundColor: bg, borderColor: border }]}>
            <Text style={s.answerText}>{slug==='true-false'?trUI(a):a} {showState && isCorrect ? "✓" : showState && a === selected ? "×" : ""}</Text>
          </PressableScale></GameMotion>
        );
      })}
      {(selected !== null || expired) && <GameMotion><Text style={s.explanation}>{expired ? "Temps écoulé ! Voici la bonne réponse." : selected === current.correct_answer ? "Bravo ! +1 au score" : "Bien essayé ! Voici la bonne réponse."}{"\n"}{current.explanation}</Text><Button title={index === questions.length - 1 ? "Voir mon résultat" : "Question suivante"} onPress={nextQuestion}/></GameMotion>}
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  h2: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.body, fontSize: 16, color: (colors.ink + 'b3'), textAlign: 'center' },
  victory: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.goldDim, textAlign: 'center' },
  unlock: { fontFamily: fonts.bodyBold, color: colors.goldDim, textAlign: 'center' },
  progress: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  questionBox: { backgroundColor: colors.inverseSurface, borderRadius: radius.tile, padding: 20 },
  question: { fontFamily: fonts.display, fontSize: 20, color: colors.inverseText, lineHeight: 28 },
  ref: { fontFamily: fonts.body, fontSize: 13, color: colors.goldBright, marginTop: 10 },
  answer: { borderWidth: 1.5, borderRadius: radius.button, padding: 16 },
  answerText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  explanation: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'cc'), lineHeight: 20, marginTop: 4 },
});
