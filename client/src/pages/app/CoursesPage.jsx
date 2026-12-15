import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Sparkles, University, Trash2, ArrowRight } from 'lucide-react';
import { GlassCard, GlassInput, Badge, PageTransition } from '../../components/ui/GlassUI';
import { ShimmerButton } from '../../components/shimmer-button';
import { LabeledProgressIndicator } from '../../components/labeled-progress-indicator';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function CoursesPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('Intermediate');
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [goal, setGoal] = useState('');
  const [includeNotes, setIncludeNotes] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadCourses = () => {
    apiRequest('/courses')
      .then((d) => setCourses(d.courses || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest('/courses/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          level,
          durationWeeks: Number(durationWeeks),
          goal,
          includeUploadedNotes: includeNotes,
        }),
      });
      addToast('Course generated with university verification & references!', 'success');
      navigate(`/app/courses/${res.courseId}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/courses/${id}`, { method: 'DELETE' });
      addToast('Course deleted.', 'info');
      loadCourses();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <PageTransition className="space-y-8">
      <div>
        <Badge tone="indigo">AI Course Studio</Badge>
        <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
          Generate Deep, University-Verified Courses
        </h1>
        <p className="text-sm text-[#c5b9b8] mt-1">
          Every course includes clear intuition, worked examples, per-lesson references, optional
          diagrams where helpful, and syllabus verification against MIT, Stanford &amp; IIT/NPTEL.
        </p>
      </div>

      {/* Generator Form */}
      <GlassCard className="p-6 sm:p-8">
        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <GlassInput
                label="Course Topic"
                placeholder="e.g. Distributed Systems, Quantum Computing, Neural Networks"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
            </div>

            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">Skill Level</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>

            <GlassInput
              label="Duration (Weeks)"
              type="number"
              min={1}
              max={16}
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(e.target.value)}
            />
          </div>

          <GlassInput
            label="Specific Learning Goal (Optional)"
            placeholder="e.g. Prepare for systems engineering interviews and understand Raft consensus"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-xs text-[#c5b9b8] cursor-pointer">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
                className="accent-[#fa4f43]"
              />
              Incorporate matching concepts from my uploaded notes &amp; books
            </label>

            <ShimmerButton
              type="submit"
              disabled={generating}
              className="px-7 py-3 text-xs uppercase tracking-wider disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Designing Curriculum...' : 'Generate Deep Course'}
            </ShimmerButton>
          </div>

          {generating && (
            <div className="pt-4 border-t border-white/12">
              <LabeledProgressIndicator
                progress="78%"
                intervalMs={2200}
                labels={[
                  'Structuring textbook-grade modules & lessons...',
                  'Benchmarking against MIT, Stanford & IIT/NPTEL syllabi...',
                  'Checking uploaded notes & verified external references...',
                ]}
              />
            </div>
          )}
        </form>
      </GlassCard>

      {/* Course List */}
      <div className="grid md:grid-cols-2 gap-6">
        {courses.map((c) => {
          const pct = c.total_lessons
            ? Math.round((c.completed_lessons / c.total_lessons) * 100)
            : 0;
          const matchPct = c.universityVerification?.overallMatchPercent;
          return (
            <GlassCard key={c.id} hover className="p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="indigo">{c.target_level}</Badge>
                    {matchPct ? (
                      <Badge tone="emerald">
                        <University className="w-3 h-3" /> {matchPct}% Uni Match
                      </Badge>
                    ) : null}
                  </div>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="text-[#c5b9b8] hover:text-[#fa4f43] p-1"
                    title="Delete Course"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="text-xl font-display font-medium text-[#fcfcfa]">{c.title}</h2>
                <p className="text-sm text-[#c5b9b8] line-clamp-2">{c.overview}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/12">
                <div className="flex items-center justify-between text-xs text-[#c5b9b8]">
                  <span>
                    Progress: {c.completed_lessons}/{c.total_lessons} lessons
                  </span>
                  <span className="font-mono text-[#e1b3aa]">{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <Link
                  to={`/app/courses/${c.id}`}
                  className="inline-flex items-center gap-1.5 exuvia-label text-[#e1b3aa] hover:text-[#fff8ed] pt-1"
                >
                  Open Course <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </GlassCard>
          );
        })}

        {courses.length === 0 && (
          <GlassCard className="md:col-span-2 p-10 text-center space-y-2">
            <GraduationCap className="w-10 h-10 text-[#e1b3aa] mx-auto" />
            <p className="text-sm text-[#c5b9b8]">
              Generate your first AI course above to view deep lessons, references, university
              syllabus verification, and progress tracking.
            </p>
          </GlassCard>
        )}
      </div>
    </PageTransition>
  );
}
