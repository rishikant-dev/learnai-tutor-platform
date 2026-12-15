import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Upload,
  Search,
  Download,
  ExternalLink,
  Trash2,
  ArrowRight,
  Globe,
} from 'lucide-react';
import { GlassCard, GlassInput, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function BooksPage() {
  const { addToast } = useToast();
  const [books, setBooks] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [onlineResults, setOnlineResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const loadBooks = () => {
    apiRequest('/books')
      .then((d) => setBooks(d.books || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadBooks();
  }, []);

  const handleUploadBook = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest('/books/upload', {
        method: 'POST',
        body: formData,
      });
      addToast(res.message, 'success');
      loadBooks();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSearchOnline = async (e) => {
    e.preventDefault();
    if (searchQ.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await apiRequest(`/books/search-online?q=${encodeURIComponent(searchQ.trim())}`);
      setOnlineResults(res.results || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleDownloadOnline = async (book) => {
    setDownloadingId(book.externalId);
    try {
      const res = await apiRequest('/books/download-online', {
        method: 'POST',
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          downloadUrl: book.downloadUrl,
          sourceUrl: book.sourceUrl,
        }),
      });
      addToast(res.message, 'success');
      loadBooks();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/books/${id}`, { method: 'DELETE' });
      addToast('Book removed from library.', 'info');
      loadBooks();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <PageTransition className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="cyan">Books &amp; Interactive Reader</Badge>
          <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
            Your Study Books Library
          </h1>
          <p className="text-sm text-[#c5b9b8] mt-1">
            Upload your own textbooks or download open-access books online, read seamlessly, and
            ask the AI Tutor questions with exact page answers.
          </p>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md"
            onChange={handleUploadBook}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="liquid-btn-primary px-6 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Indexing Book...' : 'Upload Book (PDF/TXT)'}
          </button>
        </div>
      </div>

      {/* My Library */}
      <div className="space-y-4">
        <h2 className="text-lg font-display font-medium text-[#fcfcfa]">Saved in Your Library ({books.length})</h2>
        {books.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {books.map((b) => {
              const pct = b.total_pages
                ? Math.round((b.reading_progress_page / b.total_pages) * 100)
                : 0;
              return (
                <GlassCard key={b.id} hover className="p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="indigo">{b.total_pages} pages</Badge>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="text-[#c5b9b8] hover:text-[#fa4f43] p-1"
                        title="Remove Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-lg font-display font-medium text-[#fff8ed] line-clamp-2">{b.title}</h3>
                    <p className="text-xs text-[#c5b9b8]">by {b.author}</p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-white/12">
                    <div className="flex justify-between text-xs text-[#c5b9b8]">
                      <span>Page {b.reading_progress_page} / {b.total_pages}</span>
                      <span className="text-[#e1b3aa] font-mono">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <Link
                      to={`/app/books/${b.id}`}
                      className="liquid-pill w-full py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2"
                    >
                      Open Reader &amp; AI Q&amp;A <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        ) : (
          <GlassCard className="p-8 text-center space-y-2">
            <BookOpen className="w-9 h-9 text-[#e1b3aa] mx-auto" />
            <p className="text-sm text-[#c5b9b8]">
              No books in your library yet. Upload a PDF/TXT book above or search &amp; download
              free open-access books below!
            </p>
          </GlassCard>
        )}
      </div>

      {/* Online Open-Access Book Search & Download */}
      <GlassCard className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-display font-medium text-[#fcfcfa] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#c7cece]" /> Search &amp; Download Open-Access Books Online
          </h2>
          <p className="text-xs text-[#c5b9b8]">
            Powered by Project Gutenberg &amp; Open Library. Download full-text classics, math,
            philosophy, and science books directly into your reader.
          </p>
        </div>

        <form onSubmit={handleSearchOnline} className="flex gap-3">
          <div className="flex-1">
            <GlassInput
              placeholder="Search books by title, topic, or author (e.g. Relativity, Python, Plato, Calculus)..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="liquid-btn-primary px-7 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 shrink-0"
          >
            <Search className="w-4 h-4" />
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {onlineResults.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4">
            {onlineResults.map((item) => (
              <div
                key={item.externalId}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="cyan">{item.provider}</Badge>
                    <span className="text-[11px] text-[#c5b9b8] font-mono">{item.format}</span>
                  </div>
                  <h3 className="font-semibold text-[#fff8ed] text-sm">{item.title}</h3>
                  <p className="text-xs text-[#c5b9b8]">{item.author}</p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  {item.downloadable && item.downloadUrl ? (
                    <button
                      onClick={() => handleDownloadOnline(item)}
                      disabled={downloadingId === item.externalId}
                      className="circle-btn-teal px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadingId === item.externalId
                        ? 'Downloading...'
                        : 'Download to Library'}
                    </button>
                  ) : null}

                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="liquid-pill px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    View Online <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </PageTransition>
  );
}
