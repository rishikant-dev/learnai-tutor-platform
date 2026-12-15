import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bot,
  Send,
  BookMarked,
  Sparkles,
} from 'lucide-react';
import { GlassCard, Badge, PageTransition } from '../../components/ui/GlassUI';
import { ContextualAIBar } from '../../components/contextual-ai-bar';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function BookReaderPage() {
  const { id } = useParams();
  const { addToast } = useToast();

  const [book, setBook] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [pageContent, setPageContent] = useState('');
  const [jumpInput, setJumpInput] = useState('1');
  const [loading, setLoading] = useState(true);

  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);
  const [asking, setAsking] = useState(false);

  const loadPage = async (targetPage, saveProgress = false) => {
    try {
      const q = targetPage ? `?page=${targetPage}` : '';
      const data = await apiRequest(`/books/${id}/pages${q}`);
      setBook(data.book);
      const activePage = data.currentPage?.page_number || 1;
      setPageNum(activePage);
      setJumpInput(String(activePage));
      setPageContent(data.currentPage?.content || '');

      if (saveProgress) {
        apiRequest(`/books/${id}/progress`, {
          method: 'PATCH',
          body: JSON.stringify({ pageNumber: activePage }),
        }).catch(() => {});
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage(null, false);
  }, [id]);

  const goToPage = (nextPage) => {
    if (!book) return;
    const clamped = Math.max(1, Math.min(nextPage, book.total_pages));
    loadPage(clamped, true);
  };

  const handleJump = (e) => {
    e.preventDefault();
    const num = Number(jumpInput);
    if (!Number.isNaN(num)) goToPage(num);
  };

  const askBookPrompt = async (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setQaHistory((prev) => [...prev, { role: 'user', text: trimmed }]);

    try {
      const res = await apiRequest(`/books/${id}/ask`, {
        method: 'POST',
        body: JSON.stringify({ question: trimmed, currentPage: pageNum }),
      });
      setQaHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          citations: res.citations || [],
          sourceMode: res.sourceMode,
        },
      ]);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAsking(false);
    }
  };

  const handleAskBook = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking) return;
    setQuestion('');
    await askBookPrompt(trimmed);
  };

  if (loading) return <div className="h-96 rounded-[24px] bg-white/10 animate-pulse" />;
  if (!book) {
    return (
      <GlassCard className="p-8 text-center space-y-3">
        <p className="text-[#fff8ed] font-semibold">Book not found or access denied.</p>
        <Link to="/app/books" className="text-xs font-bold text-[#e1b3aa] underline">
          Return to library
        </Link>
      </GlassCard>
    );
  }

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/books"
          className="inline-flex items-center gap-2 exuvia-label text-[#e1b3aa] hover:text-[#fff8ed]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Library
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone="indigo">{book.title}</Badge>
          <Badge tone="cyan">
            Page {pageNum} of {book.total_pages}
          </Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Built-in Book Reader */}
        <GlassCard className="lg:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-white/15">
            <div>
              <h1 className="text-lg font-display font-medium text-[#fcfcfa]">{book.title}</h1>
              <p className="text-xs text-[#c5b9b8]">by {book.author}</p>
            </div>

            <form onSubmit={handleJump} className="flex items-center gap-2">
              <span className="exuvia-label text-[#c5b9b8]">Page</span>
              <input
                type="number"
                min={1}
                max={book.total_pages}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                className="w-16 rounded-xl bg-[#111314] border border-white/18 px-2.5 py-1.5 text-xs text-[#fff8ed] text-center"
              />
              <button className="liquid-pill px-3 py-1.5 rounded-full text-xs font-semibold">Go</button>
            </form>
          </div>

          <div className="min-h-[420px] max-h-[580px] overflow-y-auto rounded-2xl bg-[#111314]/85 border border-white/12 p-6 text-[#fff8ed]/95 text-sm sm:text-base leading-8 whitespace-pre-wrap font-normal">
            {pageContent}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => goToPage(pageNum - 1)}
              disabled={pageNum <= 1}
              className="liquid-pill px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Previous Page
            </button>
            <span className="text-xs text-[#c5b9b8] font-mono">Progress saved automatically</span>
            <button
              onClick={() => goToPage(pageNum + 1)}
              disabled={pageNum >= book.total_pages}
              className="liquid-btn-primary px-5 py-2 rounded-full text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              Next Page <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </GlassCard>

        {/* Side-by-side AI Book Tutor */}
        <GlassCard className="lg:col-span-5 p-5 flex flex-col h-[660px]">
          <div className="flex items-center gap-2.5 pb-3 border-b border-dashed border-white/15">
            <div className="w-9 h-9 rounded-xl liquid-pill-ice flex items-center justify-center">
              <Bot className="w-4 h-4 text-[#10181e]" />
            </div>
            <div>
              <h2 className="font-display font-medium text-[#fcfcfa] text-sm">Ask AI Tutor About This Book</h2>
              <p className="text-[11px] text-[#c5b9b8]">
                Answers cite exact page numbers—click any page badge to jump there
              </p>
            </div>
          </div>

          <div className="pt-3">
            <ContextualAIBar
              placeholder={`Ask about page ${pageNum}...`}
              onSubmit={(promptText) => askBookPrompt(promptText)}
              tools={[
                {
                  label: 'Summarize current page',
                  icon: <span>Summarize p.{pageNum}</span>,
                  onClick: () => askBookPrompt(`Summarize page ${pageNum} in simple bullet points.`),
                },
                {
                  label: 'Explain in Hinglish',
                  icon: <span>Hinglish p.{pageNum}</span>,
                  onClick: () => askBookPrompt(`Page ${pageNum} ko simple Hinglish me samjhao.`),
                },
              ]}
            />
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
            {qaHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-2">
                <Sparkles className="w-8 h-8 text-[#e1b3aa]" />
                <p className="text-xs text-[#c5b9b8] leading-relaxed">
                  Ask any question about <strong className="text-[#fff8ed]">{book.title}</strong>. The tutor searches all{' '}
                  {book.total_pages} pages and shows the exact page where the answer appears!
                </p>
              </div>
            ) : (
              qaHistory.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                    item.role === 'user'
                      ? 'liquid-pill-ice ml-6 font-medium'
                      : 'bg-white/[0.04] border border-white/12 text-[#fff8ed] mr-2'
                  }`}
                >
                  <div className={`prose prose-xs max-w-none ${item.role === 'user' ? 'text-[#10181e]' : 'prose-invert'}`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.text}</ReactMarkdown>
                  </div>

                  {item.citations?.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-white/12 flex flex-wrap gap-1.5">
                      {item.citations.map((c, cIdx) =>
                        c.pageNumber ? (
                          <button
                            key={cIdx}
                            onClick={() => goToPage(c.pageNumber)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-400/25 transition-colors text-[11px] font-semibold"
                          >
                            <BookMarked className="w-3 h-3" /> Jump to Page {c.pageNumber}
                          </button>
                        ) : (
                          <a
                            key={cIdx}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/25 text-[#e1b3aa] text-[11px] font-semibold"
                          >
                            {c.title}
                          </a>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            {asking && (
              <div className="exuvia-label text-[#e1b3aa] animate-pulse">Scanning book pages...</div>
            )}
          </div>

          <form onSubmit={handleAskBook} className="pt-3 border-t border-dashed border-white/15 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about a concept in this book..."
              className="flex-1 rounded-full bg-[#171a1c]/80 border border-white/18 px-4 py-2.5 text-xs text-[#fff8ed] placeholder:text-[#c5b9b8]/60 focus:outline-none focus:border-white/55"
            />
            <button
              disabled={asking || !question.trim()}
              className="liquid-btn-primary px-4 py-2.5 rounded-full text-xs inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </GlassCard>
      </div>
    </PageTransition>
  );
}
