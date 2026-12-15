import { useEffect, useState } from 'react';
import { Star, MessageSquarePlus, ShieldCheck } from 'lucide-react';
import { GlassCard, Badge, PageTransition, GlassInput } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function ReviewsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, averageRating: 5 });
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchReviews = () => {
    apiRequest('/public/reviews')
      .then((d) => {
        setReviews(d.reviews || []);
        setStats(d.stats || { total: 0, averageRating: 5 });
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/public/reviews', {
        method: 'POST',
        body: JSON.stringify({ rating, title, comment, authorRole: authorRole || undefined }),
      });
      addToast('Thank you! Your review is now live.', 'success');
      setTitle('');
      setComment('');
      fetchReviews();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="max-w-6xl mx-auto space-y-10">
      <div className="text-center space-y-3">
        <Badge tone="red">Community Feedback</Badge>
        <h1 className="text-3xl sm:text-5xl font-display font-light text-[#fcfcfa]">Students Reviews</h1>
        <p className="text-[#c5b9b8] text-sm sm:text-base max-w-xl mx-auto">
          Average rating <span className="text-[#fa4f43] font-semibold">{stats.averageRating || 5}/5</span> across{' '}
          {stats.total} verified learners using Learn AI.
        </p>
      </div>

      {user && (
        <GlassCard className="p-6 sm:p-8 max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-medium text-[#fff8ed] flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-[#e1b3aa]" /> Share Your Experience
              </h2>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? 'text-[#fa4f43] fill-[#fa4f43]' : 'text-white/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <GlassInput
                label="Headline"
                placeholder="e.g. Page citations are super accurate"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <GlassInput
                label="Your Role / Major (Optional)"
                placeholder="e.g. Computer Science Student"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
              />
            </div>

            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">Review</span>
              <textarea
                rows={3}
                required
                placeholder="How has Learn AI helped your studies?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55"
              />
            </label>

            <button
              disabled={submitting}
              className="liquid-btn-primary px-6 py-2.5 rounded-full text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </form>
        </GlassCard>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {reviews.map((rev) => (
          <GlassCard key={rev.id} hover className="p-7 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-[#fa4f43] fill-[#fa4f43]" />
                ))}
              </div>
              {rev.verified ? (
                <Badge tone="emerald">
                  <ShieldCheck className="w-3 h-3" /> Verified
                </Badge>
              ) : null}
            </div>
            <div>
              <h3 className="text-lg font-display font-medium text-[#fff8ed]">{rev.title}</h3>
              <p className="mt-2 text-sm text-[#c5b9b8] leading-relaxed">{rev.comment}</p>
            </div>
            <div className="pt-3 border-t border-white/12 flex items-center justify-between text-xs text-[#c5b9b8]">
              <span>
                <strong className="text-[#fff8ed]">{rev.author_name}</strong> · {rev.author_role}
              </span>
              <span className="font-mono">{new Date(rev.created_at).toLocaleDateString()}</span>
            </div>
          </GlassCard>
        ))}
      </div>
    </PageTransition>
  );
}
