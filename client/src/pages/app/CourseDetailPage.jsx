import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  University,
  Compass,
  ExternalLink,
  Clock,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Bot,
} from 'lucide-react';
import { GlassCard, Badge, ProgressRing, PageTransition } from '../../components/ui/GlassUI';
import { MermaidDiagram } from '../../components/diagrams/MermaidDiagram';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function CourseDetailPage() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [collapsedLessons, setCollapsedLessons] = useState({});

  const toggleCollapse = (lessonId) => {
    setCollapsedLessons((prev) => ({ ...prev, [lessonId]: !prev[lessonId] }));
  };

  useEffect(() => {
    apiRequest(`/courses/${id}`)
      .then((d) => setCourse(d.course))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  const toggleLesson = async (lessonId) => {
    try {
      const res = await apiRequest(`/courses/${id}/lessons/${lessonId}/toggle`, {
        method: 'PATCH',
      });
      setCourse((prev) => ({
        ...prev,
        completed_lessons: res.completedLessons,
        total_lessons: res.totalLessons,
        modules: prev.modules.map((m) => ({
          ...m,
          lessons: m.lessons.map((l) =>
            l.id === lessonId ? { ...l, completed: res.completed } : l
          ),
        })),
      }));
      addToast(
        res.completed ? 'Lesson marked complete! Progress saved.' : 'Lesson marked incomplete.',
        'success'
      );
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <div className="h-72 rounded-[24px] bg-white/10 animate-pulse" />;
  if (!course) {
    return (
      <GlassCard className="p-8 text-center space-y-3">
        <p className="text-[#fff8ed] font-semibold">Course not found or access denied.</p>
        <Link to="/app/courses" className="text-xs font-bold text-[#e1b3aa] underline">
          Return to your courses
        </Link>
      </GlassCard>
    );
  }

  const pct = course.total_lessons
    ? Math.round((course.completed_lessons / course.total_lessons) * 100)
    : 0;
  const uni = course.universityVerification || {};

  return (
    <PageTransition className="space-y-8">
      <Link
        to="/app/courses"
        className="inline-flex items-center gap-2 exuvia-label text-[#e1b3aa] hover:text-[#fff8ed]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Courses
      </Link>

      {/* Course Header & Progress */}
      <div className="circle-gradient-band rounded-[30px] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-white/15">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap gap-2">
            <span className="liquid-pill px-3 py-1 rounded-full exuvia-label">{course.target_level}</span>
            <span className="liquid-pill px-3 py-1 rounded-full exuvia-label">{course.duration_weeks} Weeks</span>
            <span className="liquid-pill-ice px-3 py-1 rounded-full text-xs font-semibold">
              {course.completed_lessons}/{course.total_lessons} Lessons Completed
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa]">{course.title}</h1>
          <p className="text-sm text-[#c5b9b8] leading-relaxed">{course.overview}</p>
        </div>

        <div className="exuvia-hud-card glass-control rounded-[24px] p-4 flex flex-col sm:flex-row items-center gap-4 shrink-0">
          <ProgressRing value={pct} size={86} label="Completed" />
          <Link
            to={`/app/tutor?courseId=${course.id}&prompt=${encodeURIComponent(`Mujhe "${course.title}" course ko simple aur friendly language me overview samjhao`)}`}
            className="liquid-btn-primary px-4 py-2.5 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Bot className="w-4 h-4" /> Ask AI Tutor
          </Link>
        </div>
      </div>

      {/* Transparency: Methodology, Sources & University Verification */}
      <div className="grid lg:grid-cols-2 gap-6">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#e1b3aa]" /> How This Course Was Generated &amp; Sources
          </h2>
          <p className="text-sm text-[#c5b9b8] leading-relaxed">{course.generation_methodology}</p>
          <div className="space-y-2 pt-2">
            <div className="exuvia-label text-[#c5b9b8]">
              Referenced Sources
            </div>
            {(course.sources || []).map((s, idx) => (
              <a
                key={idx}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] border border-white/12 px-3.5 py-2.5 text-xs text-[#e1b3aa] hover:border-white/35 transition-colors"
              >
                <span className="truncate">
                  <strong className="text-[#fff8ed]">{s.title}</strong> · <span className="text-[#c5b9b8]">{s.type}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
              <University className="w-5 h-5 text-emerald-400" /> Top University Syllabus Verification
            </h2>
            {uni.overallMatchPercent ? (
              <Badge tone="emerald">{uni.overallMatchPercent}% Overall Match</Badge>
            ) : null}
          </div>
          {uni.summary && <p className="text-sm text-[#c5b9b8]">{uni.summary}</p>}
          <div className="space-y-3">
            {(uni.benchmarkedUniversities || []).map((u, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#fff8ed]">{u.university}</div>
                    <div className="text-xs text-[#c5b9b8]">
                      {u.courseCode} · {u.courseTitle}
                    </div>
                  </div>
                  <Badge tone="cyan">{u.matchPercent}% Match</Badge>
                </div>
                {u.matchedTopics?.length > 0 && (
                  <p className="text-xs text-emerald-300">
                    <strong>Matched:</strong> {u.matchedTopics.join(', ')}
                  </p>
                )}
                {u.gaps?.length > 0 && (
                  <p className="text-xs text-[#ff8f85]">
                    <strong>University Lab Extras:</strong> {u.gaps.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Quick Course Roadmap */}
      <GlassCard className="p-5 sm:p-6 space-y-3">
        <div className="exuvia-label text-[#c5b9b8]">
          Course Roadmap (Click to Jump)
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(course.modules || []).map((mod) => {
            const doneCount = (mod.lessons || []).filter((l) => l.completed).length;
            const totalCount = (mod.lessons || []).length;
            return (
              <a
                key={mod.id}
                href={`#module-${mod.module_index}`}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-3.5 hover:border-white/35 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#e1b3aa] font-mono">
                  <span>Module {mod.module_index}</span>
                  <span>
                    {doneCount}/{totalCount}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#fff8ed] line-clamp-2">{mod.title}</div>
              </a>
            );
          })}
        </div>
      </GlassCard>

      {/* Modules, Optional Diagrams & Deep Lessons */}
      <div className="space-y-8">
        {(course.modules || []).map((mod) => (
          <GlassCard id={`module-${mod.module_index}`} key={mod.id} className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <Badge tone="indigo">Module {mod.module_index}</Badge>
              <h2 className="text-xl sm:text-2xl font-display font-medium text-[#fcfcfa]">{mod.title}</h2>
              <p className="text-sm text-[#c5b9b8]">{mod.description}</p>
            </div>

            {mod.diagram_mermaid && (
              <MermaidDiagram chart={mod.diagram_mermaid} caption={mod.diagram_caption} />
            )}

            <div className="space-y-4">
              {(mod.lessons || []).map((les) => (
                <div
                  key={les.id}
                  className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                    les.completed
                      ? 'bg-emerald-400/[0.06] border-emerald-400/35'
                      : 'bg-white/[0.03] border-white/12'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCollapse(les.id)}
                      className="text-left space-y-1 flex-1"
                    >
                      <div className="flex items-center gap-2 text-xs text-[#c5b9b8] font-mono">
                        <span>Lesson {mod.module_index}.{les.lesson_index}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {les.duration_minutes} min
                        </span>
                      </div>
                      <h3 className="text-lg font-display font-medium text-[#fff8ed] flex items-center gap-2">
                        <span>{les.title}</span>
                        {collapsedLessons[les.id] ? (
                          <ChevronDown className="w-4 h-4 text-[#c5b9b8]" />
                        ) : (
                          <ChevronUp className="w-4 h-4 text-[#c5b9b8]" />
                        )}
                      </h3>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/app/tutor?courseId=${course.id}&prompt=${encodeURIComponent(`Explain Lesson ${mod.module_index}.${les.lesson_index} ("${les.title}") in super simple, easy-to-understand language with a real-life example.`)}`}
                        className="liquid-pill px-3.5 py-2 rounded-full text-xs font-medium text-[#e1b3aa] inline-flex items-center gap-1.5"
                      >
                        <Bot className="w-3.5 h-3.5" /> Ask AI Tutor
                      </Link>
                      <button
                        onClick={() => toggleLesson(les.id)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 border transition-all shrink-0 ${
                          les.completed
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'liquid-pill'
                        }`}
                      >
                        {les.completed ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" /> Completed
                          </>
                        ) : (
                          <>
                            <Circle className="w-4 h-4 text-[#c5b9b8]" /> Mark Complete
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {!collapsedLessons[les.id] && (
                    <div className="space-y-4 pt-2">
                      <div className="prose prose-invert prose-sm sm:prose-base max-w-none prose-headings:text-[#fcfcfa] prose-strong:text-[#e1b3aa] prose-pre:bg-[#0d1014] prose-pre:border prose-pre:border-white/15 prose-blockquote:border-[#fa4f43]">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{les.content_markdown}</ReactMarkdown>
                      </div>

                      {les.figure_mermaid && (
                        <MermaidDiagram chart={les.figure_mermaid} caption={les.figure_caption} />
                      )}

                      {les.keyTakeaways?.length > 0 && (
                        <div className="rounded-xl bg-white/[0.04] border border-white/12 p-4 space-y-1.5">
                          <div className="exuvia-label text-[#e1b3aa]">
                            Key Takeaways
                          </div>
                          <ul className="list-disc list-inside text-xs sm:text-sm text-[#c5b9b8] space-y-1">
                            {les.keyTakeaways.map((kt, idx) => (
                              <li key={idx}>{kt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {les.references?.length > 0 && (
                        <div className="rounded-xl bg-white/[0.04] border border-white/12 p-4 space-y-2">
                          <div className="exuvia-label text-emerald-300 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" /> Lesson References &amp; Further Reading
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2">
                            {les.references.map((ref, rIdx) => (
                              <a
                                key={rIdx}
                                href={ref.url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-xl bg-[#111314]/80 border border-white/12 px-3 py-2 text-xs hover:border-white/35 transition-colors flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium text-[#fff8ed] truncate">{ref.title}</div>
                                  {ref.note && <div className="text-[11px] text-[#c5b9b8] truncate">{ref.note}</div>}
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-[#e1b3aa] shrink-0 mt-0.5" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => toggleLesson(les.id)}
                          className={`px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-all ${
                            les.completed
                              ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                              : 'liquid-btn-primary'
                          }`}
                        >
                          {les.completed ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Lesson Completed
                            </>
                          ) : (
                            <>
                              <Circle className="w-4 h-4" /> Mark Lesson Complete
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </PageTransition>
  );
}
