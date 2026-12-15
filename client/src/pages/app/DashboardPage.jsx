import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Flame,
  Clock,
  GraduationCap,
  Bot,
  BookOpen,
  ClipboardCheck,
  Layers,
  ArrowUpRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { GlassCard, Badge, ProgressRing, PageTransition, StaggerGrid, StaggerItem } from '../../components/ui/GlassUI';
import { ActivitiesCard } from '../../components/activities-card';
import { SelectAIAgent } from '../../components/select-ai-agent';
import { apiRequest } from '../../lib/api';

export function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-[28px] bg-white/10" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-[24px] bg-white/10" />
          ))}
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const user = data?.user || {};
  const coursePct = stats.courses?.totalLessons
    ? Math.round((stats.courses.completedLessons / stats.courses.totalLessons) * 100)
    : 0;
  const flashPct = stats.flashcards?.totalCards
    ? Math.round((stats.flashcards.masteredCards / stats.flashcards.totalCards) * 100)
    : 0;
  const dailyPct = Math.min(
    100,
    Math.round(((stats.minutesToday || 0) / (stats.dailyGoalMinutes || 45)) * 100)
  );

  const quickActions = [
    { to: '/app/tutor', label: 'Ask AI Tutor', sub: 'Notes, courses or web', icon: Bot, bg: 'bg-white/10 text-[#c7cece]' },
    { to: '/app/courses', label: 'Course Studio', sub: 'University-verified tracks', icon: GraduationCap, bg: 'bg-[#e1b3aa]/15 text-[#e1b3aa]' },
    { to: '/app/books', label: 'Books Library', sub: 'Upload, download & read', icon: BookOpen, bg: 'bg-[#fa4f43]/15 text-[#fa4f43]' },
    { to: '/app/quizzes', label: 'Take a Quiz', sub: 'Choose difficulty level', icon: ClipboardCheck, bg: 'bg-white/10 text-[#fff8ed]' },
  ];

  return (
    <PageTransition className="space-y-8">
      {/* Exuvia Atmospheric Glass Welcome Banner */}
      <div className="circle-gradient-band rounded-[30px] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-white/15">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="liquid-pill px-3 py-1 rounded-full exuvia-label text-[#fff8ed] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#e1b3aa]" /> Learn AI Workspace
            </span>
            <span className="liquid-pill-ice px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#fa4f43]" /> {stats.streakDays || 1} Day Streak
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-light tracking-[-0.02em] text-[#fcfcfa]">
            Welcome back, {user.name?.split(' ')[0] || 'Learner'}
          </h1>
          <p className="text-sm text-[#c5b9b8] max-w-2xl">
            Goal: <span className="font-medium text-[#fff8ed]">{user.learning_goal}</span>
          </p>
        </div>

        <div className="exuvia-hud-card glass-control rounded-[24px] px-5 py-4 flex items-center gap-5 shrink-0">
          <ProgressRing value={dailyPct} size={84} label="Daily Goal" />
          <div className="text-sm space-y-1">
            <div className="exuvia-label text-[#c5b9b8]">TODAY&apos;S FOCUS</div>
            <div className="text-xl font-display font-medium text-[#fcfcfa]">
              {stats.minutesToday || 0} / {stats.dailyGoalMinutes || 45} min
            </div>
            <Link to="/app/progress" className="exuvia-label text-[#e1b3aa] hover:text-[#fff8ed] inline-flex items-center gap-1">
              Full Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {data?.aiStatus && !data.aiStatus.openaiConfigured && (
        <div className="liquid-glass rounded-2xl border border-[#fa4f43]/40 px-5 py-3.5 flex items-start gap-3 text-sm text-[#fff8ed]">
          <AlertTriangle className="w-5 h-5 text-[#fa4f43] shrink-0 mt-0.5" />
          <div>
            <strong>Preview AI Mode Active:</strong> Add your <code>OPENAI_API_KEY</code> in{' '}
            <code>server/.env</code> and restart the backend for live OpenAI synthesis.
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <StaggerGrid className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StaggerItem>
          <GlassCard hover className="p-5 flex items-center justify-between">
            <div>
              <p className="exuvia-label text-[#c5b9b8]">Course Progress</p>
              <p className="text-2xl font-display font-medium text-[#fcfcfa] mt-1">
                {stats.courses?.completedLessons || 0}/{stats.courses?.totalLessons || 0}
              </p>
              <p className="text-xs text-[#c5b9b8] mt-1">{stats.courses?.total || 0} active courses</p>
            </div>
            <ProgressRing value={coursePct} size={66} strokeWidth={6} />
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover className="p-5 flex items-center justify-between">
            <div>
              <p className="exuvia-label text-[#c5b9b8]">Quiz Average</p>
              <p className="text-2xl font-display font-medium text-[#fcfcfa] mt-1">{stats.quizzes?.avgScorePercent || 0}%</p>
              <p className="text-xs text-[#c5b9b8] mt-1">{stats.quizzes?.completed || 0} completed</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#fa4f43]/14 border border-[#fa4f43]/35 flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6 text-[#fa4f43]" />
            </div>
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover className="p-5 flex items-center justify-between">
            <div>
              <p className="exuvia-label text-[#c5b9b8]">Flashcards</p>
              <p className="text-2xl font-display font-medium text-[#fcfcfa] mt-1">
                {stats.flashcards?.masteredCards || 0}/{stats.flashcards?.totalCards || 0}
              </p>
              <p className="text-xs text-[#c5b9b8] mt-1">{stats.flashcards?.decks || 0} decks</p>
            </div>
            <ProgressRing value={flashPct} size={66} strokeWidth={6} />
          </GlassCard>
        </StaggerItem>

        <StaggerItem>
          <GlassCard hover className="p-5 flex items-center justify-between">
            <div>
              <p className="exuvia-label text-[#c5b9b8]">Study Vault</p>
              <p className="text-2xl font-display font-medium text-[#fcfcfa] mt-1">
                {(stats.library?.booksCount || 0) + (stats.library?.uploadedNotes || 0)}
              </p>
              <p className="text-xs text-[#c5b9b8] mt-1">
                {stats.library?.booksCount || 0} books · {stats.library?.uploadedNotes || 0} notes
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Layers className="w-6 h-6 text-[#c7cece]" />
            </div>
          </GlassCard>
        </StaggerItem>
      </StaggerGrid>

      {/* Quick Actions */}
      <StaggerGrid className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <StaggerItem key={act.to}>
              <Link to={act.to}>
                <GlassCard hover className="p-5 h-full flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-2xl border border-white/15 flex items-center justify-center shrink-0 ${act.bg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-[#fff8ed] text-sm">{act.label}</div>
                    <div className="text-xs text-[#c5b9b8] truncate">{act.sub}</div>
                  </div>
                </GlassCard>
              </Link>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      {/* Quick AI Tutor Launcher + Recent Activity (Watermelon UI) */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="exuvia-label text-[#e1b3aa] flex items-center gap-2">
              <span className="exuvia-diamond" />
              <span>INSTANT AI TUTOR DISPATCH</span>
            </div>
            <SelectAIAgent
              placeholder="Ask anything from your notes, courses, or the web..."
              onSendMessage={(msg, agentId, mode) => {
                const styleHint =
                  agentId === 'hinglish'
                    ? ' (Please explain in simple Hinglish)'
                    : agentId === 'course'
                      ? ' (Give structured step-by-step explanation)'
                      : '';
                const forceWeb = mode === 'Web Search' ? '&forceWeb=1' : '';
                navigate(
                  `/app/tutor?prompt=${encodeURIComponent(msg + styleHint)}${forceWeb}`
                );
              }}
            />
          </div>

          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-medium text-[#fcfcfa]">Active Courses</h2>
              <Link to="/app/courses" className="exuvia-label text-[#e1b3aa] hover:text-[#fff8ed]">
                View All
              </Link>
            </div>
            {data?.recentCourses?.length ? (
              <div className="space-y-3">
                {data.recentCourses.map((c) => {
                  const pct = c.total_lessons
                    ? Math.round((c.completed_lessons / c.total_lessons) * 100)
                    : 0;
                  return (
                    <Link
                      key={c.id}
                      to={`/app/courses/${c.id}`}
                      className="block rounded-2xl bg-white/[0.04] border border-white/12 p-4 hover:bg-white/[0.08] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-medium text-[#fff8ed] text-sm truncate">{c.title}</h3>
                        <Badge tone="indigo">{c.target_level}</Badge>
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43] rounded-full"
                          />
                        </div>
                        <span className="text-xs text-[#c5b9b8] font-mono">
                          {c.completed_lessons}/{c.total_lessons}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-[#c5b9b8]">
                No courses yet.{' '}
                <Link to="/app/courses" className="text-[#e1b3aa] font-semibold underline">
                  Generate your first AI course
                </Link>
                .
              </div>
            )}
          </GlassCard>
        </div>

        <ActivitiesCard
          headerIcon={<Clock className="w-5 h-5" />}
          title="Recent Study Activity"
          subtitle={`${data?.recentActivities?.length || 0} logged study sessions`}
          activities={(data?.recentActivities || []).map((act) => ({
            icon: <Clock className="w-4 h-4" />,
            title: act.title,
            desc: new Date(act.created_at).toLocaleString(),
            time: `${act.minutes_spent}m`,
          }))}
        />
      </div>
    </PageTransition>
  );
}
