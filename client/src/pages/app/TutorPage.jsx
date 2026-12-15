import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bot,
  Upload,
  Send,
  FileText,
  Trash2,
  Globe,
  BookMarked,
  Plus,
  ExternalLink,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import { GlassCard, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function TutorPage() {
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [forceOnlineSearch, setForceOnlineSearch] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const handledQueryRef = useRef(false);

  const loadSidebarData = async () => {
    try {
      const [dRes, sRes, cRes] = await Promise.all([
        apiRequest('/tutor/documents'),
        apiRequest('/tutor/sessions'),
        apiRequest('/courses'),
      ]);
      setDocs(dRes.documents || []);
      setSessions(sRes.sessions || []);
      setCourses(cRes.courses || []);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    loadSidebarData();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const loadSession = async (id) => {
    try {
      const data = await apiRequest(`/tutor/sessions/${id}`);
      setActiveSessionId(id);
      setMessages(data.messages || []);
      setSelectedDocId(data.session?.context_doc_id || '');
      setSelectedCourseId(data.session?.context_course_id || '');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const selectedDoc = docs.find((d) => d.id === selectedDocId) || null;
  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest('/tutor/documents', {
        method: 'POST',
        body: formData,
      });
      addToast(res.message, 'success');
      setSelectedDocId(res.document.id);
      setSelectedCourseId('');
      setActiveSessionId(null);
      setMessages([]);
      await loadSidebarData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (id) => {
    try {
      await apiRequest(`/tutor/documents/${id}`, { method: 'DELETE' });
      if (selectedDocId === id) setSelectedDocId('');
      addToast('Document removed.', 'info');
      loadSidebarData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const sendQuestion = async (text, overrides = {}) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const targetDocId = overrides.docId !== undefined ? overrides.docId : selectedDocId || null;
    const targetCourseId =
      overrides.courseId !== undefined ? overrides.courseId : selectedCourseId || null;

    const optimisticUser = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      citations: [],
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest('/tutor/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: overrides.newSession ? undefined : activeSessionId || undefined,
          docId: targetDocId,
          courseId: targetCourseId,
          message: trimmed,
          forceOnlineSearch,
        }),
      });
      if (!activeSessionId || overrides.newSession) {
        setActiveSessionId(res.sessionId);
        loadSidebarData();
      }
      setMessages((prev) => [...prev, res.message]);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (handledQueryRef.current) return;
    const qCourseId = searchParams.get('courseId');
    const qPrompt = searchParams.get('prompt');
    const qForceWeb = searchParams.get('forceWeb') === '1';
    if (qCourseId || qPrompt) {
      handledQueryRef.current = true;
      if (qCourseId) setSelectedCourseId(qCourseId);
      setSelectedDocId('');
      setActiveSessionId(null);
      setMessages([]);
      setForceOnlineSearch(qForceWeb);
      setSearchParams({}, { replace: true });
      if (qPrompt) {
        sendQuestion(qPrompt, {
          courseId: qCourseId || null,
          docId: null,
          newSession: true,
        });
      }
    }
  }, [searchParams]);

  const handleSend = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <PageTransition className="grid lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)] min-h-[620px]">
      {/* Left Vault & Sessions Sidebar */}
      <GlassCard className="lg:col-span-4 p-5 flex flex-col gap-5 overflow-hidden">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-medium text-[#fcfcfa] flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-[#e1b3aa]" /> Study Vault ({docs.length})
            </h2>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,.json"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="liquid-btn-primary px-3.5 py-1.5 rounded-full text-xs inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Indexing...' : 'Upload'}
            </button>
          </div>
          <p className="text-[11px] text-[#c5b9b8]">
            Upload PDF, TXT, MD, CSV, or JSON notes. Pages are indexed individually for exact page citations.
          </p>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            <button
              onClick={() => {
                setSelectedDocId('');
                setSelectedCourseId('');
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs border transition-colors ${
                selectedDocId === '' && selectedCourseId === ''
                  ? 'liquid-pill-ice font-semibold'
                  : 'bg-white/[0.04] border-white/12 text-[#fff8ed] hover:bg-white/[0.08]'
              }`}
            >
              Search All Files &amp; Courses
            </button>

            {docs.map((doc) => (
              <div
                key={doc.id}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs border transition-colors ${
                  selectedDocId === doc.id
                    ? 'liquid-pill-ice'
                    : 'bg-white/[0.04] border-white/12 text-[#fff8ed] hover:bg-white/[0.08]'
                }`}
              >
                <button
                  onClick={() => {
                    setSelectedDocId(doc.id);
                    setSelectedCourseId('');
                    setForceOnlineSearch(false);
                    setActiveSessionId(null);
                    setMessages([]);
                  }}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="font-semibold truncate">{doc.title}</div>
                  <div className={`text-[10px] ${selectedDocId === doc.id ? 'text-[#10181e]/75' : 'text-[#c5b9b8]'}`}>
                    {doc.total_pages} page(s) · {doc.doc_type === 'book' ? 'Book' : 'Note'}
                  </div>
                </button>
                <button
                  onClick={() => handleDeleteDoc(doc.id)}
                  className={`p-1 ${selectedDocId === doc.id ? 'text-[#10181e]/75 hover:text-[#fa4f43]' : 'text-[#c5b9b8] hover:text-[#fa4f43]'}`}
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {courses.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <div className="exuvia-label !text-[10px] text-[#e1b3aa] px-1 flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" /> Your Courses ({courses.length})
                </div>
                {courses.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCourseId(c.id);
                      setSelectedDocId('');
                      setForceOnlineSearch(false);
                      setActiveSessionId(null);
                      setMessages([]);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition-colors ${
                      selectedCourseId === c.id
                        ? 'liquid-pill-ice'
                        : 'bg-white/[0.04] border-white/12 text-[#fff8ed] hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="font-semibold truncate">{c.title}</div>
                    <div className={`text-[10px] ${selectedCourseId === c.id ? 'text-[#10181e]/75' : 'text-[#c5b9b8]'}`}>
                      {c.total_lessons} lessons · {c.target_level}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-dashed border-white/15 pt-4 flex-1 min-h-0 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-medium text-[#fcfcfa] text-sm">Recent Chats</h2>
            <button
              onClick={() => {
                setActiveSessionId(null);
                setMessages([]);
              }}
              className="exuvia-label !text-[10px] text-[#e1b3aa] hover:text-[#fff8ed] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Chat
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => loadSession(s.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs truncate transition-colors ${
                  activeSessionId === s.id
                    ? 'liquid-pill-ice font-semibold'
                    : 'text-[#c5b9b8] hover:bg-white/[0.06] hover:text-[#fff8ed]'
                }`}
              >
                {s.title}
              </button>
            ))}
            {sessions.length === 0 && (
              <p className="text-xs text-[#c5b9b8] py-4 text-center">No chats yet.</p>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Right Chat Workspace */}
      <GlassCard className="lg:col-span-8 p-5 flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-white/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl liquid-pill-ice flex items-center justify-center">
              <Bot className="w-5 h-5 text-[#10181e]" />
            </div>
            <div>
              <h1 className="font-display font-medium text-[#fcfcfa] text-base">Personal AI Tutor</h1>
              <p className="text-xs text-[#c5b9b8]">
                Answers from your uploaded pages &amp; courses first, or cites verified online sources
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setForceOnlineSearch(!forceOnlineSearch)}
            className={`flex items-center gap-2 text-xs px-3.5 py-2 rounded-full border transition-all ${
              forceOnlineSearch
                ? 'bg-[#fa4f43]/15 border-[#fa4f43]/50 text-[#ff8f85] font-semibold'
                : 'liquid-pill'
            }`}
            title="By default, AI Tutor reads your uploaded files first. Click to skip your files and search online only."
          >
            <Globe className="w-3.5 h-3.5 text-[#e1b3aa]" />
            <span>{forceOnlineSearch ? 'Web Search Only: ON' : 'Use Uploaded Files First'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-2">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
              <div className="w-14 h-14 rounded-full liquid-pill flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-[#fa4f43]" />
              </div>
              <h3 className="text-lg font-display font-medium text-[#fcfcfa]">
                {selectedCourse
                  ? `Ask About Course "${selectedCourse.title}"`
                  : selectedDoc
                    ? `Ready to Read "${selectedDoc.title}"`
                    : 'Ask About Your Notes, Books, or Courses'}
              </h3>
              <p className="text-sm text-[#c5b9b8] leading-relaxed">
                {selectedCourse
                  ? `Your generated course (${selectedCourse.total_lessons} lessons) is active. Ask me to simplify any module, explain examples in Hindi/Hinglish, or clarify tough concepts!`
                  : selectedDoc
                    ? `Your uploaded file (${selectedDoc.total_pages} pages) is active as the primary reference. Ask anything in English or Hinglish — I'll explain simply with exact page numbers.`
                    : 'Select an uploaded PDF/book or one of your generated courses on the left — or ask directly and I will automatically search your notes, courses, or verified web sources.'}
              </p>
              {(selectedDoc || selectedCourse) && (
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {(selectedCourse
                    ? [
                        'Is course ko simple Hindi/Hinglish me samjhao',
                        'Explain Module 1 with an easy real-life example',
                        'Give me a quick revision summary of this course',
                      ]
                    : [
                        'Is document ko simple language me samjhao',
                        'Summarize key points with page numbers',
                        'Hindi mein samjha',
                      ]
                  ).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendQuestion(prompt)}
                      className="liquid-pill px-4 py-2 rounded-full text-xs font-medium text-[#e1b3aa]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-3xl px-5 py-4 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'liquid-pill-ice font-medium'
                      : 'bg-white/[0.05] border border-white/15 text-[#fff8ed]'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      {msg.source_mode === 'course_content' ? (
                        <Badge tone="indigo">
                          <GraduationCap className="w-3 h-3" /> From Your Course · Lesson Cited
                        </Badge>
                      ) : msg.source_mode === 'uploaded_data' ? (
                        <Badge tone="emerald">
                          <BookMarked className="w-3 h-3" /> From Uploaded Data · Exact Page Cited
                        </Badge>
                      ) : (
                        <Badge tone="amber">
                          <Globe className="w-3 h-3" /> Verified Online Search Source
                        </Badge>
                      )}
                    </div>
                  )}

                  <div
                    className={`prose prose-sm max-w-none ${
                      msg.role === 'user' ? 'text-[#10181e]' : 'prose-invert'
                    }`}
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>

                  {msg.role === 'assistant' && msg.citations?.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-white/12 space-y-2">
                      <div className="exuvia-label !text-[10px] text-[#c5b9b8]">
                        Sources &amp; Page References
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {msg.citations.map((c, idx) =>
                          c.type === 'web' ? (
                            <a
                              key={idx}
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-xl bg-[#111314]/85 border border-white/15 p-2.5 text-xs hover:border-white/40 transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-[#e1b3aa] truncate">{c.title}</div>
                                <div className="text-[10px] text-[#c5b9b8] truncate">{c.url}</div>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-[#e1b3aa] shrink-0 mt-0.5" />
                            </a>
                          ) : c.type === 'course' ? (
                            <Link
                              key={idx}
                              to={`/app/courses/${c.courseId}`}
                              className="rounded-xl bg-[#111314]/85 border border-white/15 p-2.5 text-xs hover:border-white/40 transition-colors space-y-1 block"
                            >
                              <div className="font-semibold text-[#e1b3aa] flex items-center justify-between gap-2">
                                <span className="truncate">{c.title}</span>
                                <Badge tone="indigo" className="px-2 py-0.5 text-[10px] shrink-0">
                                  Lesson {c.moduleIndex}.{c.lessonIndex}
                                </Badge>
                              </div>
                              <div className="text-[11px] text-[#c5b9b8] truncate">{c.lessonTitle}</div>
                            </Link>
                          ) : (
                            <div
                              key={idx}
                              className="rounded-xl bg-[#111314]/85 border border-emerald-400/30 p-2.5 text-xs space-y-1"
                            >
                              <div className="font-semibold text-emerald-300 flex items-center justify-between gap-2">
                                <span className="truncate">{c.title}</span>
                                <Badge tone="emerald" className="px-2 py-0.5 text-[10px]">
                                  Page {c.pageNumber}
                                </Badge>
                              </div>
                              {c.snippet && (
                                <p className="text-[11px] text-[#c5b9b8] line-clamp-2">{c.snippet}</p>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3 exuvia-label text-[#e1b3aa] w-fit animate-pulse">
              Searching pages &amp; synthesizing cited answer...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="pt-2 border-t border-dashed border-white/15 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c5b9b8]">
            <span>
              Active Reference:{' '}
              <strong className="text-[#e1b3aa]">
                {selectedCourse
                  ? `Course: ${selectedCourse.title} (${selectedCourse.total_lessons} lessons)`
                  : selectedDoc
                    ? `${selectedDoc.title} (${selectedDoc.total_pages}p)`
                    : 'All Uploaded Files & Courses'}
              </strong>
            </span>
            {(selectedDoc || selectedCourse) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDocId('');
                  setSelectedCourseId('');
                }}
                className="text-[#e1b3aa] font-semibold hover:underline"
              >
                Switch to All
              </button>
            )}
          </div>
          <form onSubmit={handleSend} className="flex gap-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedCourse
                  ? `Ask about "${selectedCourse.title}" in English or Hinglish...`
                  : selectedDoc
                    ? `Ask about "${selectedDoc.title}" in English or Hinglish...`
                    : 'Ask about your notes, books, courses, or any topic...'
              }
              className="flex-1 rounded-full bg-[#171a1c]/80 border border-white/18 px-5 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="liquid-btn-primary px-6 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> Ask
            </button>
          </form>
        </div>
      </GlassCard>
    </PageTransition>
  );
}
