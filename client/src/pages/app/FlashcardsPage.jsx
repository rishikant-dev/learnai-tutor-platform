import { useEffect, useState } from 'react';
import {
  Layers,
  Sparkles,
  RotateCw,
  Trash2,
  Lightbulb,
  Send,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { GlassCard, GlassInput, Badge, PageTransition } from '../../components/ui/GlassUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function FlashcardsPage() {
  const { addToast } = useToast();
  const [decks, setDecks] = useState([]);
  const [docs, setDocs] = useState([]);

  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(8);
  const [docId, setDocId] = useState('');
  const [generating, setGenerating] = useState(false);

  const [activeDeck, setActiveDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [userAnswer, setUserAnswer] = useState('');
  const [checking, setChecking] = useState(false);
  const [evaluation, setEvaluation] = useState(null);

  const loadDecks = async () => {
    try {
      const [fRes, dRes] = await Promise.all([
        apiRequest('/flashcards'),
        apiRequest('/tutor/documents'),
      ]);
      setDecks(fRes.decks || []);
      setDocs(dRes.documents || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDecks();
  }, []);

  const resetCardInteraction = () => {
    setFlipped(false);
    setShowHint(false);
    setUserAnswer('');
    setEvaluation(null);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest('/flashcards/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          count: Number(count),
          docId: docId || undefined,
        }),
      });
      setActiveDeck(res.deck);
      setCards(res.cards || []);
      setCardIndex(0);
      resetCardInteraction();
      addToast('Flashcard deck created!', 'success');
      loadDecks();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const openDeck = async (id) => {
    try {
      const res = await apiRequest(`/flashcards/${id}`);
      setActiveDeck(res.deck);
      setCards(res.cards || []);
      setCardIndex(0);
      resetCardInteraction();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCheckAnswer = async (e) => {
    e.preventDefault();
    const current = cards[cardIndex];
    if (!current || !activeDeck || !userAnswer.trim() || checking) return;

    setChecking(true);
    try {
      const res = await apiRequest(`/flashcards/${activeDeck.id}/cards/${current.id}/check-answer`, {
        method: 'POST',
        body: JSON.stringify({ userAnswer: userAnswer.trim() }),
      });
      setEvaluation(res.evaluation);
      setFlipped(true);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setChecking(false);
    }
  };

  const handleRateCard = async (rating) => {
    const current = cards[cardIndex];
    if (!current || !activeDeck) return;

    try {
      const res = await apiRequest(`/flashcards/${activeDeck.id}/cards/${current.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating }),
      });
      setCards((prev) => prev.map((c) => (c.id === current.id ? res.card : c)));
      resetCardInteraction();
      setCardIndex((prev) => (prev + 1) % cards.length);
      loadDecks();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteDeck = async (id) => {
    try {
      await apiRequest(`/flashcards/${id}`, { method: 'DELETE' });
      if (activeDeck?.id === id) {
        setActiveDeck(null);
        setCards([]);
      }
      addToast('Deck deleted.', 'info');
      loadDecks();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const currentCard = cards[cardIndex];

  return (
    <PageTransition className="space-y-8">
      <div>
        <Badge tone="emerald">Active Recall Studio</Badge>
        <h1 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa] mt-2">
          AI Flashcards &amp; Spaced Mastery
        </h1>
        <p className="text-sm text-[#c5b9b8] mt-1">
          Type your own answer to test recall with instant AI feedback, or flip the card and rate mastery.
        </p>
      </div>

      {/* Generator */}
      <GlassCard className="p-6 sm:p-8">
        <form onSubmit={handleGenerate} className="grid md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <GlassInput
              label="Flashcard Topic"
              placeholder="e.g. TCP/IP Networking, React Hooks, Thermodynamics"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
            />
          </div>

          <label className="block space-y-1.5">
            <span className="block exuvia-label text-[#c5b9b8]">Source (Optional)</span>
            <select
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              className="w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] focus:outline-none focus:border-white/55"
            >
              <option value="">General Topic</option>
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>

          <div className="flex gap-2">
            <GlassInput
              label="Cards"
              type="number"
              min={3}
              max={20}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
            <button
              type="submit"
              disabled={generating}
              className="liquid-btn-primary px-5 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 h-[46px] self-end disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? '...' : 'Create'}
            </button>
          </div>
        </form>
      </GlassCard>

      {/* Interactive 3D Flashcard Player */}
      {activeDeck && currentCard && (
        <GlassCard className="p-6 sm:p-8 space-y-6 max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-display font-medium text-[#fcfcfa]">{activeDeck.title}</h2>
              <p className="text-xs text-[#c5b9b8] font-mono">
                Card {cardIndex + 1} of {cards.length} · Mastery Level {currentCard.mastery_level}/5
              </p>
            </div>
            <div className="flex items-center gap-2">
              {currentCard.source_reference && (
                <Badge tone="cyan">{currentCard.source_reference}</Badge>
              )}
              <button
                type="button"
                onClick={() => {
                  resetCardInteraction();
                  setCardIndex((prev) => (prev - 1 + cards.length) % cards.length);
                }}
                className="liquid-pill p-1.5 rounded-full"
                title="Previous Card"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  resetCardInteraction();
                  setCardIndex((prev) => (prev + 1) % cards.length);
                }}
                className="liquid-pill p-1.5 rounded-full"
                title="Next Card"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            onClick={() => setFlipped(!flipped)}
            className="perspective-1200 cursor-pointer select-none"
          >
            <div
              className={`relative min-h-[220px] transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-3xl exuvia-hud-card text-[#fff8ed] p-8 flex flex-col items-center justify-center text-center space-y-4">
                <span className="liquid-pill px-3 py-1 rounded-full exuvia-label text-[#fff8ed] inline-flex items-center gap-2">
                  <span className="exuvia-diamond" /> Question / Prompt
                </span>
                <p className="text-lg sm:text-xl font-display font-medium leading-relaxed text-[#fcfcfa]">
                  {currentCard.front}
                </p>
                <span className="text-xs text-[#c5b9b8] inline-flex items-center gap-1">
                  <RotateCw className="w-3.5 h-3.5" /> Type your answer below or click card to flip
                </span>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl liquid-glass-strong border border-white/25 p-8 flex flex-col items-center justify-center text-center space-y-4">
                <Badge tone="emerald">Official Answer</Badge>
                <p className="text-base sm:text-lg text-[#fff8ed] leading-relaxed font-medium">
                  {currentCard.back}
                </p>
                <span className="text-xs text-[#c5b9b8] inline-flex items-center gap-1">
                  <RotateCw className="w-3.5 h-3.5" /> Click card to flip back
                </span>
              </div>
            </div>
          </div>

          {/* Type Your Answer Box */}
          <form onSubmit={handleCheckAnswer} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="block exuvia-label text-[#c5b9b8]">
                Write Your Answer (English or Hinglish)
              </span>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Type what you remember before flipping..."
                  className="flex-1 rounded-full bg-[#171a1c]/80 border border-white/18 px-5 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={checking || !userAnswer.trim()}
                    className="liquid-btn-primary px-5 py-3 rounded-full text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {checking ? 'Checking...' : 'Check Answer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipped(!flipped)}
                    className="liquid-pill px-4 py-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> Flip
                  </button>
                </div>
              </div>
            </label>
          </form>

          {/* Instant Answer Evaluation Feedback */}
          {evaluation && (
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                evaluation.isCorrect
                  ? 'bg-emerald-500/12 border-emerald-400/40'
                  : 'bg-[#fa4f43]/12 border-[#fa4f43]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#fff8ed]">
                  {evaluation.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Great Recall!
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-[#fa4f43]" /> Needs Review
                    </>
                  )}
                </div>
                <Badge tone={evaluation.isCorrect ? 'emerald' : 'red'}>
                  {evaluation.scorePercent}% Match · Suggested: {evaluation.suggestedRating.toUpperCase()}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-[#c5b9b8] leading-relaxed">
                {evaluation.feedback}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {currentCard.hint ? (
              <button
                type="button"
                onClick={() => setShowHint(!showHint)}
                className="liquid-pill px-4 py-2 rounded-full text-xs font-medium text-[#e1b3aa] inline-flex items-center gap-1.5"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#fa4f43]" />
                {showHint ? currentCard.hint : 'Show Hint'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#c5b9b8] mr-1 hidden sm:inline">Rate recall:</span>
              <button
                onClick={() => handleRateCard('again')}
                className={`px-4 py-2 rounded-full text-xs font-semibold bg-[#fa4f43]/15 border text-[#ff8f85] hover:bg-[#fa4f43]/25 ${
                  evaluation?.suggestedRating === 'again'
                    ? 'border-[#fa4f43] ring-2 ring-[#fa4f43]/35'
                    : 'border-[#fa4f43]/35'
                }`}
              >
                Again
              </button>
              <button
                onClick={() => handleRateCard('good')}
                className={`px-4 py-2 rounded-full text-xs font-semibold bg-white/10 border text-[#fff8ed] hover:bg-white/20 ${
                  evaluation?.suggestedRating === 'good'
                    ? 'border-white ring-2 ring-white/30'
                    : 'border-white/25'
                }`}
              >
                Good
              </button>
              <button
                onClick={() => handleRateCard('easy')}
                className={`px-4 py-2 rounded-full text-xs font-semibold bg-emerald-500/15 border text-emerald-200 hover:bg-emerald-500/25 ${
                  evaluation?.suggestedRating === 'easy'
                    ? 'border-emerald-400 ring-2 ring-emerald-400/35'
                    : 'border-emerald-400/35'
                }`}
              >
                Easy
              </button>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Decks Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {decks.map((d) => (
          <GlassCard key={d.id} hover className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-medium text-[#fff8ed] text-base">{d.title}</h3>
                <p className="text-xs text-[#c5b9b8] font-mono mt-0.5">
                  {d.mastered_cards || 0}/{d.total_cards || 0} mastered
                </p>
              </div>
              <button
                onClick={() => handleDeleteDeck(d.id)}
                className="text-[#c5b9b8] hover:text-[#fa4f43] p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => openDeck(d.id)}
              className="liquid-pill py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-[#e1b3aa]" /> Study Deck
            </button>
          </GlassCard>
        ))}
      </div>
    </PageTransition>
  );
}
