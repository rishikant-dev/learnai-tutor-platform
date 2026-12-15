import { useState } from 'react';
import { Mail, Send, Clock, Shield, CheckCircle2 } from 'lucide-react';
import { GlassCard, Badge, PageTransition, GlassInput } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function ContactPage() {
  const { addToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/public/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setTicketId(res.ticketId);
      setForm({ name: '', email: '', subject: '', message: '' });
      addToast('Message delivered to support!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="max-w-5xl mx-auto space-y-10">
      <div className="text-center space-y-3">
        <Badge tone="cyan">Get in Touch</Badge>
        <h1 className="text-3xl sm:text-5xl font-display font-light text-[#fcfcfa]">Contact &amp; Support</h1>
        <p className="text-[#c5b9b8] max-w-xl mx-auto text-sm sm:text-base">
          Questions about university verification, document indexing, or study tools? Reach out
          directly below.
        </p>
      </div>

      <div className="grid md:grid-cols-5 gap-6">
        <div className="md:col-span-2 space-y-4">
          <GlassCard className="p-7 space-y-5">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#c7cece] mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#fff8ed] text-sm">Support Desk</h3>
                <p className="text-xs text-[#c5b9b8] mt-1">support@learnai.local</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#fa4f43] mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#fff8ed] text-sm">Response Window</h3>
                <p className="text-xs text-[#c5b9b8] mt-1">Typically within 24 hours</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-emerald-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#fff8ed] text-sm">Data Privacy</h3>
                <p className="text-xs text-[#c5b9b8] mt-1">
                  Uploaded study PDFs and books are private to your account only.
                </p>
              </div>
            </div>
          </GlassCard>
        </div>

        <GlassCard className="md:col-span-3 p-6 sm:p-8">
          {ticketId ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h2 className="text-xl font-display font-medium text-[#fff8ed]">Message Received</h2>
              <p className="text-sm text-[#c5b9b8]">
                Reference Ticket ID: <span className="font-mono text-[#e1b3aa] font-bold">#{ticketId}</span>
              </p>
              <button
                onClick={() => setTicketId('')}
                className="liquid-pill px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <GlassInput
                  label="Your Name"
                  placeholder="Rishi"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
                <GlassInput
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <GlassInput
                label="Subject"
                placeholder="How can we help?"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                required
              />

              <label className="block space-y-1.5">
                <span className="block exuvia-label text-[#c5b9b8]">Message</span>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  placeholder="Describe your question or feedback..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55"
                />
              </label>

              <button
                disabled={submitting}
                className="liquid-btn-primary px-7 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </GlassCard>
      </div>
    </PageTransition>
  );
}
