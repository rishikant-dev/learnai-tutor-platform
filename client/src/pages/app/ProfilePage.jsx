import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserProfile } from '@clerk/react';
import { UserCircle, Shield, Save, Trash2 } from 'lucide-react';
import { GlassCard, GlassInput, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { clerkGlassAppearance } from '../public/LoginPage';

const AVATAR_COLORS = ['#fa4f43', '#496277', '#846963', '#23272a', '#7b5152', '#171a1c'];

export function ProfilePage() {
  const { setUser, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showClerkModal, setShowClerkModal] = useState(false);

  useEffect(() => {
    apiRequest('/profile')
      .then((d) => setProfile(d.profile))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profile.name,
          bio: profile.bio || '',
          education_level: profile.education_level,
          learning_goal: profile.learning_goal,
          preferred_style: profile.preferred_style,
          avatar_color: profile.avatar_color,
          daily_goal_minutes: Number(profile.daily_goal_minutes),
        }),
      });
      setProfile(res.profile);
      setUser(res.profile);
      addToast('Profile preferences updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account, courses, books, and progress?')) return;
    try {
      await apiRequest('/profile', { method: 'DELETE' });
      await logout();
      addToast('Account deleted.', 'info');
      navigate('/');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (!profile) {
    return <div className="h-64 rounded-[24px] bg-white/10 animate-pulse" />;
  }

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-8">
      {/* Header Card */}
      <GlassCard className="p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div
          className="w-20 h-20 rounded-3xl flex items-center justify-center text-3xl font-display font-medium text-[#fcfcfa] border border-white/25 shadow-lg shrink-0"
          style={{ backgroundColor: profile.avatar_color || '#496277' }}
        >
          {profile.name?.charAt(0)?.toUpperCase()}
        </div>
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-display font-medium text-[#fcfcfa]">{profile.name}</h1>
            <Badge tone="indigo">{profile.education_level}</Badge>
            <Badge tone={profile.role === 'admin' ? 'red' : 'emerald'}>
              {profile.role === 'admin' ? 'Admin' : 'Clerk Secured'}
            </Badge>
          </div>
          <p className="text-sm text-[#c5b9b8]">{profile.email}</p>
          <p className="text-xs text-[#c5b9b8]/80 font-mono">
            Member since {new Date(profile.created_at).toLocaleDateString()} · {profile.streak_days} day streak
          </p>
        </div>
      </GlassCard>

      {/* Edit Learning Preferences */}
      <GlassCard className="p-6 sm:p-8">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-[#e1b3aa]" /> Personalization &amp; Learning Preferences
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <GlassInput
              label="Display Name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">Education Level</span>
              <select
                value={profile.education_level}
                onChange={(e) => setProfile({ ...profile, education_level: e.target.value })}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
              >
                <option value="High School">High School</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Graduate / Research">Graduate / Research</option>
                <option value="Working Professional">Working Professional</option>
                <option value="Self-Learner">Self-Learner</option>
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">Preferred Tutor Style</span>
              <select
                value={profile.preferred_style}
                onChange={(e) => setProfile({ ...profile, preferred_style: e.target.value })}
                className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
              >
                <option value="Visual & Diagram-First">Visual &amp; Diagram-First</option>
                <option value="Step-by-Step Mathematical">Step-by-Step Mathematical</option>
                <option value="Practical Code & Examples">Practical Code &amp; Examples</option>
                <option value="Concise Exam Prep">Concise Exam Prep</option>
              </select>
            </label>

            <GlassInput
              label="Daily Study Goal (Minutes)"
              type="number"
              min={10}
              max={480}
              value={profile.daily_goal_minutes}
              onChange={(e) => setProfile({ ...profile, daily_goal_minutes: e.target.value })}
            />
          </div>

          <GlassInput
            label="Primary Learning Goal"
            value={profile.learning_goal}
            onChange={(e) => setProfile({ ...profile, learning_goal: e.target.value })}
          />

          <label className="block space-y-1.5">
            <span className="block exuvia-label text-[#c5b9b8]">Bio</span>
            <textarea
              rows={3}
              value={profile.bio || ''}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Tell your AI Tutor a bit about your background..."
              className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55"
            />
          </label>

          <div className="space-y-2">
            <span className="block exuvia-label text-[#c5b9b8]">Avatar Accent Color</span>
            <div className="flex gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setProfile({ ...profile, avatar_color: c })}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    profile.avatar_color === c ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="liquid-btn-primary px-7 py-2.5 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </GlassCard>

      {/* Clerk Security & Account */}
      <GlassCard className="p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" /> Clerk Account, Passwords &amp; 2FA
            </h2>
            <p className="text-xs text-[#c5b9b8]">
              Manage connected social accounts, email addresses, passwords, 2FA, and active devices.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowClerkModal(!showClerkModal)}
              className="liquid-pill px-4 py-2.5 rounded-full text-xs font-semibold"
            >
              {showClerkModal ? 'Hide Security Panel' : 'Manage Clerk Security'}
            </button>
            <button
              onClick={handleDeleteAccount}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-[#ff8f85] bg-[#fa4f43]/15 border border-[#fa4f43]/35 hover:bg-[#fa4f43]/25"
            >
              <Trash2 className="w-4 h-4" /> Delete Account
            </button>
          </div>
        </div>

        {showClerkModal && (
          <div className="pt-4 overflow-x-auto flex justify-center">
            <UserProfile routing="hash" appearance={clerkGlassAppearance} />
          </div>
        )}
      </GlassCard>
    </PageTransition>
  );
}
