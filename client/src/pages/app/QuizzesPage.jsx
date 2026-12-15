import { useEffect, useState } from 'react';
import { ClipboardCheck, Sparkles, CheckCircle2, XCircle, Award } from 'lucide-react';
import { GlassCard, GlassInput, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function QuizzesPage() {
  const { addToast } = useToast();
  const [quizzes, setQuizzes] = useState([]);
  const [docs, setDocs] = useState([]);

  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [count, setCount] = useState(6);
  const [docId, setDocId] = useState('');
  const [generating, setGenerating] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [qRes, dRes] = await Promise.all([
        apiRequest('/quizzes'),
        apiRequest('/tutor/documents'),
      ]);
      setQuizzes(qRes.quizzes || []);
      setDocs(dRes.documents || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest('/quizzes/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          difficulty,
          count: Number(count),
          docId: docId || undefined,
        }),
      });
      setActiveQuiz(res.quiz);
      setAnswers(new Array(res.quiz.questions.length).fill(-1));
      setResult(null);
      addToast('Quiz generated! Good luck.', 'success');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const openQuiz = async (id) => {
    try {
      const res = await apiRequest(`/quizzes/${id}`);
      setActiveQuiz(res.quiz);
      if (res.quiz.userAnswers) {
        setAnswers(res.quiz.userAnswers);
        setResult({
          score: res.quiz.score,
          totalQuestions: res.quiz.total_questions,
          percentage: Math.round((res.quiz.score / res.quiz.total_questions) * 100),
          results: res.quiz.questions.map((q, idx) => ({
            questionId: q.id,
            selectedIndex: res.quiz.userAnswers[idx],
            correctIndex: q.correctIndex,
            isCorrect: res.quiz.userAnswers[idx] === q.correctIndex,
            explanation: q.explanation,
          })),
        });
      } else {
        setAnswers(new Array(res.quiz.questions.length).fill(-1));
        setResult(null);
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const res = await apiRequest(`/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setResult(res);
      addToast(`Quiz scored: ${res.score}/${res.totalQuestions} (${res.percentage}%)`, 'success');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-8">
      <div>
        <Badge tone="red">Adaptive Quiz Engine</Badge>
        <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
          AI Quiz Generator &amp; Level Assessment
        </h1>
        <p className="text-sm text-[#c5b9b8] mt-1">
          Choose your topic, optional uploaded material, and difficulty level—from Beginner to Exam-grade.
        </p>
      </div>

      {/* Quiz Generator */}
      <GlassCard className="p-6 sm:p-8">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <GlassInput
                label="Quiz Topic"
                placeholder="e.g. Memory Management, Organic Chemistry, SQL Indexing"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
            </div>

            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">Difficulty Level</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="exam">Exam-Level</option>
              </select>
            </label>

            <GlassInput
              label="Questions"
              type="number"
              min={3}
              max={15}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <label className="block space-y-1.5 flex-1 min-w-[220px]">
              <span className="block exuvia-label text-[#c5b9b8]">Source Material (Optional)</span>
              <select
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
              >
                <option value="">General Topic Knowledge</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.total_pages}p)
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              disabled={generating}
              className="liquid-btn-primary px-7 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Quiz...' : 'Generate Quiz'}
            </button>
          </div>
        </form>
      </GlassCard>

      {/* Active Quiz Runner */}
      {activeQuiz && (
        <GlassCard className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-white/15">
            <div>
              <Badge tone="indigo" className="capitalize">
                {activeQuiz.difficulty} Level
              </Badge>
              <h2 className="text-xl font-display font-medium text-[#fcfcfa] mt-2">{activeQuiz.title}</h2>
            </div>
            {result && (
              <Badge tone="emerald" className="text-sm px-4 py-2">
                <Award className="w-4 h-4" /> Score: {result.score}/{result.totalQuestions} (
                {result.percentage}%)
              </Badge>
            )}
          </div>

          <div className="space-y-6">
            {activeQuiz.questions.map((q, qIdx) => {
              const qResult = result?.results?.[qIdx];
              return (
                <div
                  key={q.id || qIdx}
                  className="rounded-2xl bg-white/[0.04] border border-white/12 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-medium text-[#fff8ed] text-sm sm:text-base">
                      {qIdx + 1}. {q.question}
                    </h3>
                    {q.sourceReference && (
                      <Badge tone="slate" className="shrink-0">
                        {q.sourceReference}
                      </Badge>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const selected = answers[qIdx] === oIdx;
                      const isCorrectOpt = qResult && qResult.correctIndex === oIdx;
                      const isWrongSelected = qResult && selected && !qResult.isCorrect;

                      let style = 'bg-[#111314]/80 border-white/15 text-[#fff8ed] hover:border-white/45';
                      if (qResult) {
                        if (isCorrectOpt) {
                          style = 'bg-emerald-500/15 border-emerald-400/55 text-emerald-200 font-semibold';
                        } else if (isWrongSelected) {
                          style = 'bg-[#fa4f43]/15 border-[#fa4f43]/55 text-[#ff8f85]';
                        }
                      } else if (selected) {
                        style = 'liquid-pill-ice font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() => {
                            const next = [...answers];
                            next[qIdx] = oIdx;
                            setAnswers(next);
                          }}
                          className={`text-left px-4 py-3 rounded-xl border text-sm transition-all flex items-center justify-between gap-2 ${style}`}
                        >
                          <span>{opt}</span>
                          {qResult && isCorrectOpt && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                          )}
                          {qResult && isWrongSelected && (
                            <XCircle className="w-4 h-4 text-[#fa4f43] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {qResult && (
                    <p className="text-xs text-[#c5b9b8] bg-[#111314]/80 rounded-xl p-3 border border-white/12">
                      <strong className="text-[#e1b3aa]">Explanation:</strong> {qResult.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!result && (
            <button
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="liquid-btn-primary px-7 py-3 rounded-full text-xs uppercase tracking-wider"
            >
              {submitting ? 'Grading...' : 'Submit Answers'}
            </button>
          )}
        </GlassCard>
      )}

      {/* Past Quizzes */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-[#fa4f43]" /> Quiz History
        </h2>
        {quizzes.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quizzes.map((q) => (
              <button
                key={q.id}
                onClick={() => openQuiz(q.id)}
                className="text-left rounded-2xl bg-white/[0.04] border border-white/12 p-4 hover:bg-white/[0.08] transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Badge tone="indigo" className="capitalize">
                    {q.difficulty}
                  </Badge>
                  {q.completed_at ? (
                    <Badge tone="emerald">
                      {q.score}/{q.total_questions}
                    </Badge>
                  ) : (
                    <Badge tone="slate">Unfinished</Badge>
                  )}
                </div>
                <div className="font-medium text-[#fff8ed] text-sm">{q.title}</div>
                <div className="text-xs text-[#c5b9b8] font-mono">
                  {new Date(q.created_at).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#c5b9b8]">No quizzes created yet.</p>
        )}
      </GlassCard>
    </PageTransition>
  );
}
