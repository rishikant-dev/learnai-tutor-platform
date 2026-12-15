import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Flame, Clock, Award, BookOpen, GraduationCap, Layers } from 'lucide-react';
import { GlassCard, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';

export function ProgressPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/progress')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 rounded-[24px] bg-white/10 animate-pulse" />;
  }

  const ov = data?.overview || {};
  const maxMinutes = Math.max(30, ...(data?.dailyMinutes || []).map((d) => d.minutes || 0));

  return (
    <PageTransition className="space-y-8">
      <div>
        <Badge tone="cyan">Overall Progress Tracker</Badge>
        <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
          Your Complete Learning Record
        </h1>
      </div>

      {/* Top Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center gap-2 exuvia-label text-[#c5b9b8]">
            <Flame className="w-4 h-4 text-[#fa4f43]" /> Current Streak
          </div>
          <div className="text-2xl font-display font-medium text-[#fcfcfa]">{ov.streakDays || 1} Days</div>
        </GlassCard>
        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center gap-2 exuvia-label text-[#c5b9b8]">
            <Clock className="w-4 h-4 text-[#c7cece]" /> Total Study Time
          </div>
          <div className="text-2xl font-display font-medium text-[#fcfcfa]">{ov.totalStudyMinutes || 0} mins</div>
        </GlassCard>
        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center gap-2 exuvia-label text-[#c5b9b8]">
            <GraduationCap className="w-4 h-4 text-[#e1b3aa]" /> Courses
          </div>
          <div className="text-2xl font-display font-medium text-[#fcfcfa]">
            {ov.coursesCompleted || 0} / {ov.totalCourses || 0} Completed
          </div>
        </GlassCard>
        <GlassCard className="p-5 space-y-1">
          <div className="flex items-center gap-2 exuvia-label text-[#c5b9b8]">
            <Award className="w-4 h-4 text-[#fa4f43]" /> Quizzes Completed
          </div>
          <div className="text-2xl font-display font-medium text-[#fcfcfa]">{ov.quizzesCompleted || 0}</div>
        </GlassCard>
      </div>

      {/* 14-day Activity Chart */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#e1b3aa]" /> Last 14 Days Study Minutes
        </h2>
        {data?.dailyMinutes?.length ? (
          <div className="flex items-end gap-3 h-40 pt-4 overflow-x-auto">
            {data.dailyMinutes.map((d) => {
              const hPct = Math.max(10, Math.round((d.minutes / maxMinutes) * 100));
              return (
                <div key={d.day} className="flex-1 min-w-[44px] flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] text-[#e1b3aa] font-mono">{d.minutes}m</span>
                  <div
                    className="w-full max-w-[38px] rounded-t-xl bg-gradient-to-t from-[#fa4f43]/80 via-[#e1b3aa]/85 to-white/90 border border-white/25"
                    style={{ height: `${hPct}%` }}
                  />
                  <span className="text-[10px] text-[#c5b9b8] font-mono">{d.day.slice(5)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[#c5b9b8] py-6">No logged study sessions yet.</p>
        )}
      </GlassCard>

      {/* Courses & Quizzes */}
      <div className="grid lg:grid-cols-2 gap-6">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#c7cece]" /> Course Completion Record
          </h2>
          {data?.courses?.length ? (
            <div className="space-y-3">
              {data.courses.map((c) => {
                const pct = c.total_lessons
                  ? Math.round((c.completed_lessons / c.total_lessons) * 100)
                  : 0;
                return (
                  <Link
                    key={c.id}
                    to={`/app/courses/${c.id}`}
                    className="block rounded-2xl bg-white/[0.04] border border-white/12 p-4 hover:bg-white/[0.08] transition-colors"
                  >
                    <div className="flex justify-between text-sm font-medium text-[#fff8ed]">
                      <span>{c.title}</span>
                      <span className="text-[#e1b3aa] font-mono">{pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#c5b9b8]">No courses generated yet.</p>
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <Award className="w-5 h-5 text-[#fa4f43]" /> Quiz Score History
          </h2>
          {data?.quizzes?.length ? (
            <div className="space-y-2.5">
              {data.quizzes.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3 flex items-center justify-between text-sm"
                >
                  <div>
                    <div className="font-medium text-[#fff8ed]">{q.title}</div>
                    <div className="text-xs text-[#c5b9b8] capitalize">{q.difficulty} level</div>
                  </div>
                  {q.completed_at ? (
                    <Badge tone="emerald">
                      {q.score}/{q.total_questions}
                    </Badge>
                  ) : (
                    <Badge tone="slate">Pending</Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#c5b9b8]">No quizzes attempted yet.</p>
          )}
        </GlassCard>
      </div>

      {/* Books & Flashcards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#c7cece]" /> Books Reading Progress
          </h2>
          {data?.books?.length ? (
            <div className="space-y-3">
              {data.books.map((b) => {
                const pct = b.total_pages
                  ? Math.round((b.reading_progress_page / b.total_pages) * 100)
                  : 0;
                return (
                  <Link
                    key={b.id}
                    to={`/app/books/${b.id}`}
                    className="block rounded-2xl bg-white/[0.04] border border-white/12 p-4 hover:bg-white/[0.08] transition-colors"
                  >
                    <div className="flex justify-between text-sm text-[#fff8ed] font-medium">
                      <span className="truncate">{b.title}</span>
                      <span className="text-[#e1b3aa] font-mono shrink-0">
                        p.{b.reading_progress_page}/{b.total_pages} ({pct}%)
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#c5b9b8]">No books in library yet.</p>
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#e1b3aa]" /> Flashcard Mastery Decks
          </h2>
          {data?.decks?.length ? (
            <div className="space-y-3">
              {data.decks.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3 flex items-center justify-between text-sm"
                >
                  <div>
                    <div className="font-medium text-[#fff8ed]">{d.title}</div>
                    <div className="text-xs text-[#c5b9b8]">{d.total_reviews || 0} total reviews</div>
                  </div>
                  <Badge tone="emerald">
                    {d.mastered_cards || 0}/{d.total_cards || 0} Mastered
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#c5b9b8]">No flashcard decks created yet.</p>
          )}
        </GlassCard>
      </div>
    </PageTransition>
  );
}
