import { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Users,
  Database,
  Mail,
  MessageSquare,
  Trash2,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { GlassCard, Badge, PageTransition, StaggerGrid, StaggerItem } from '../../components/ui/GlassUI';
import { FluidTabs } from '../../components/fluid-tabs';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

export function AdminPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('users');

  const loadOverview = async () => {
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'student' : 'admin';
    try {
      const res = await apiRequest(`/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      addToast(res.message, 'success');
      loadOverview();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Remove user ${targetUser.email} and all their data?`)) return;
    try {
      const res = await apiRequest(`/admin/users/${targetUser.id}`, { method: 'DELETE' });
      addToast(res.message, 'info');
      loadOverview();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleTicketStatus = async (id, status) => {
    try {
      await apiRequest(`/admin/contacts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      addToast('Ticket status updated.', 'success');
      loadOverview();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await apiRequest(`/admin/reviews/${id}`, { method: 'DELETE' });
      addToast('Review deleted.', 'info');
      loadOverview();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="h-72 rounded-[24px] bg-white/10 animate-pulse" />;
  }

  if (!data) {
    return (
      <GlassCard className="p-8 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-[#fa4f43] mx-auto" />
        <h2 className="text-xl font-display font-medium text-[#fcfcfa]">Admin Access Required</h2>
        <p className="text-sm text-[#c5b9b8]">
          Your account does not have administrator permissions to view this control center.
        </p>
      </GlassCard>
    );
  }

  const stats = data.stats || {};

  return (
    <PageTransition className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="red">
            <ShieldCheck className="w-3.5 h-3.5" /> Admin Control Center
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
            Platform Operations &amp; Security Audit
          </h1>
        </div>

        <Badge tone={data.dbDriver === 'postgres' ? 'emerald' : 'amber'} className="px-4 py-2">
          <Database className="w-4 h-4" /> Database: {data.dbDriver?.toUpperCase()}
        </Badge>
      </div>

      {/* Platform Stats */}
      <StaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: stats.users, tone: 'text-[#fcfcfa]' },
          { label: 'Courses Generated', value: stats.courses, tone: 'text-[#e1b3aa]' },
          { label: 'Docs & Books', value: stats.documents, tone: 'text-[#c7cece]' },
          { label: 'Security Events', value: stats.auditEvents, tone: 'text-[#fa4f43]' },
        ].map((item) => (
          <StaggerItem key={item.label}>
            <GlassCard hover className="p-5 space-y-1">
              <div className="exuvia-label text-[#c5b9b8]">{item.label}</div>
              <div className={`text-2xl font-display font-medium ${item.tone}`}>{item.value || 0}</div>
            </GlassCard>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* Watermelon UI Fluid Tabs */}
      <div className="overflow-x-auto pb-1">
        <FluidTabs
          active={tab}
          onChange={setTab}
          layoutId="admin-fluid-tabs"
          tabs={[
            { id: 'users', label: `Users (${data.users?.length || 0})`, icon: <Users className="w-4 h-4" /> },
            { id: 'security', label: `Security Audit (${data.securityLogs?.length || 0})`, icon: <ShieldAlert className="w-4 h-4" /> },
            { id: 'contacts', label: `Support Tickets (${stats.openTickets || 0} open)`, icon: <Mail className="w-4 h-4" /> },
            { id: 'reviews', label: `Reviews (${data.reviews?.length || 0})`, icon: <MessageSquare className="w-4 h-4" /> },
          ]}
        />
      </div>

      {/* Users Table */}
      {tab === 'users' && (
        <GlassCard className="p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/12 exuvia-label text-[#c5b9b8]">
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Role</th>
                <th className="pb-3 pr-4">Activity</th>
                <th className="pb-3 pr-4">Joined</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {(data.users || []).map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.04]">
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-[#fff8ed]">{u.name}</div>
                    <div className="text-xs text-[#c5b9b8]">{u.email}</div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge tone={u.role === 'admin' ? 'red' : 'slate'}>{u.role}</Badge>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#c5b9b8]">
                    {u.course_count} courses · {u.doc_count} docs · {u.quiz_count} quizzes
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#c5b9b8] font-mono">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 text-right space-x-2">
                    <button
                      onClick={() => handleToggleRole(u)}
                      disabled={u.id === user?.id}
                      className="liquid-pill px-3 py-1.5 rounded-full text-xs font-medium text-[#fff8ed] disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                    </button>
                    {u.id !== user?.id && (
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#fa4f43]/15 border border-[#fa4f43]/35 text-[#ff8f85] hover:bg-[#fa4f43]/25 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}

      {/* Security Logs */}
      {tab === 'security' && (
        <GlassCard className="p-6 space-y-3">
          {data.securityLogs?.length ? (
            data.securityLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        log.severity === 'high'
                          ? 'red'
                          : log.severity === 'medium'
                            ? 'amber'
                            : 'cyan'
                      }
                    >
                      <AlertTriangle className="w-3 h-3" /> {log.event_type}
                    </Badge>
                    <span className="text-xs font-mono text-[#c5b9b8]">{log.path}</span>
                  </div>
                  <p className="text-xs text-[#fff8ed]">{log.details}</p>
                </div>
                <div className="text-[11px] text-[#c5b9b8] font-mono shrink-0 text-right">
                  <div>IP: {log.ip_address || 'unknown'}</div>
                  <div>{new Date(log.created_at).toLocaleString()}</div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#c5b9b8] text-center py-8">
              No security incidents recorded yet.
            </p>
          )}
        </GlassCard>
      )}

      {/* Support Tickets */}
      {tab === 'contacts' && (
        <GlassCard className="p-6 space-y-4">
          {data.contactMessages?.length ? (
            data.contactMessages.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-[#fff8ed] text-sm">{c.subject}</div>
                  <div className="text-xs text-[#e1b3aa] font-medium">
                    {c.name} ({c.email})
                  </div>
                  <p className="text-xs text-[#c5b9b8] pt-1">{c.message}</p>
                </div>
                <select
                  value={c.status}
                  onChange={(e) => handleTicketStatus(c.id, e.target.value)}
                  className="rounded-xl bg-[#171a1c] border border-white/18 px-3 py-2 text-xs text-[#fff8ed]"
                >
                  <option value="received">Received</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#c5b9b8] text-center py-8">No contact messages yet.</p>
          )}
        </GlassCard>
      )}

      {/* Reviews Moderation */}
      {tab === 'reviews' && (
        <GlassCard className="p-6 space-y-3">
          {(data.reviews || []).map((r) => (
            <div
              key={r.id}
              className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="font-semibold text-[#fff8ed] text-sm">
                  {r.title} <span className="text-[#fa4f43]">({r.rating}/5)</span>
                </div>
                <div className="text-xs text-[#c5b9b8]">
                  {r.author_name} · {r.author_role}
                </div>
                <p className="text-xs text-[#c5b9b8]">{r.comment}</p>
              </div>
              <button
                onClick={() => handleDeleteReview(r.id)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#fa4f43]/15 border border-[#fa4f43]/35 text-[#ff8f85] hover:bg-[#fa4f43]/25 shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </GlassCard>
      )}
    </PageTransition>
  );
}
