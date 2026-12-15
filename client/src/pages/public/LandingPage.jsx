import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Star, Bot, GraduationCap, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { ShimmerButton } from '../../components/shimmer-button';
import { CardSwipe } from '../../components/card-swipe';
import { MorphingButton } from '../../components/morphing-button';
import {
  HeroIllustration,
  ProgramIllustration,
  CourseCardGraphic,
  BannerMockupIllustration,
} from '../../components/ui/CircleIllustrations';

const capabilityCards = [
  {
    kicker: '01 // AI TUTOR',
    title: 'Upload PDFs & ask anything with exact page citations',
    to: '/app/tutor',
    variant: 'tutor',
  },
  {
    kicker: '02 // COURSE STUDIO',
    title: 'Deep textbook courses verified against MIT & Stanford',
    to: '/app/courses',
    variant: 'courses',
  },
  {
    kicker: '03 // BOOKS & RECALL',
    title: 'Open-access book reader, level quizzes & 3D flashcards',
    to: '/app/books',
    variant: 'books',
  },
];

const syllabusSteps = [
  {
    num: '01',
    title: 'Upload Your Notes or Pick Any Topic',
    desc: 'Drop PDFs, textbooks, or lecture notes — every page is indexed individually so answers never lose their source.',
    offset: false,
  },
  {
    num: '02',
    title: 'Learn Through Deep, Verified Courses',
    desc: 'Generate structured modules with real worked examples, clickable references, and university syllabus benchmarks.',
    offset: true,
  },
  {
    num: '03',
    title: 'Test Recall & Track Daily Mastery',
    desc: 'Practice with adaptive quizzes and typed-answer flashcards while Learn AI tracks every minute and streak in PostgreSQL.',
    offset: false,
  },
];

export function LandingPage() {
  const [reviews, setReviews] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/public/reviews')
      .then((d) => setReviews((d.reviews || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="bg-[#100d10] text-[#fff8ed] overflow-hidden">
      {/* BAND 1: Exuvia Atmospheric Mist + Dark Lacquer Hero */}
      <section className="circle-gradient-band text-[#fff8ed] pt-32 sm:pt-40 pb-16 sm:pb-24 px-5 sm:px-10 rounded-b-[48px] sm:rounded-b-[72px]">
        <div className="max-w-[1220px] mx-auto space-y-16 relative z-10">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-7"
            >
              <div className="liquid-pill glass-control inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full exuvia-label text-[#fff8ed]">
                <span className="exuvia-diamond" />
                <span>LEARN AI · FIELD STUDY OS</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-display font-light tracking-[-0.02em] leading-[1.03] text-[#fcfcfa]">
                Your next big
                <br />
                idea starts <span className="text-[#c7cece]">here.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#c5b9b8] max-w-lg leading-relaxed font-normal tracking-[-0.015em]">
                The transparent liquid-glass AI tutor that cites exact book pages, generates deep
                university-verified courses, and tracks every recall session.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <ShimmerButton
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="pl-7 pr-4 py-3.5 text-[12px] tracking-[0.1em] uppercase"
                >
                  <span>Start For Free</span>
                  <span className="w-7 h-7 rounded-full bg-[#10181e] text-[#fff8ed] flex items-center justify-center">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </ShimmerButton>
                <Link
                  to="/login"
                  className="circle-btn-teal glass-control px-7 py-4 rounded-full text-[12px] font-medium tracking-[0.1em] uppercase"
                >
                  Sign In
                </Link>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <HeroIllustration />
            </div>
          </div>

          {/* Monochrome Optical Source Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 items-center text-center py-2 text-[#c5b9b8]/75 exuvia-label">
            <span>MIT OPENCOURSEWARE</span>
            <span>STANFORD SYLLABI</span>
            <span>PROJECT GUTENBERG</span>
            <span>OPENAI · CLERK · POSTGRES</span>
          </div>

          {/* Embedded Refractive Liquid-Glass Telemetry Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="exuvia-hud-card glass-control rounded-[30px] px-6 sm:px-10 py-10 grid md:grid-cols-3 gap-8"
          >
            {[
              {
                num: '100%',
                caption: 'Page-exact citations from your uploaded PDFs or verified online sources',
                label: 'INDEXED RECALL',
              },
              {
                num: '12+',
                caption: 'Deep textbook-grade lessons per generated course with references',
                label: 'COURSE MODULES',
              },
              {
                num: '24/7',
                caption: 'Personal AI Tutor, adaptive quizzes, flashcards & PostgreSQL progress vault',
                label: 'ACTIVE TELEMETRY',
              },
            ].map((stat, idx) => (
              <div
                key={stat.num}
                className={`text-center space-y-3 px-4 ${
                  idx > 0 ? 'md:border-l md:border-dashed md:border-white/15' : ''
                }`}
              >
                <div className="exuvia-label text-[#e1b3aa] flex items-center justify-center gap-2">
                  <span className="exuvia-diamond" />
                  <span>{stat.label}</span>
                </div>
                <div className="text-4xl sm:text-5xl font-display font-light tracking-[-0.02em] text-[#fcfcfa]">
                  {stat.num}
                </div>
                <p className="text-xs sm:text-sm text-[#c5b9b8] max-w-[235px] mx-auto leading-relaxed">
                  {stat.caption}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* BAND 2: Obsidian Slate — Syllabus of Learning */}
      <section className="py-20 sm:py-28 px-5 sm:px-10">
        <div className="max-w-[1220px] mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <ProgramIllustration />
          </motion.div>

          <div className="lg:col-span-6 space-y-10">
            <div className="space-y-2">
              <div className="exuvia-label text-[#c5b9b8] flex items-center gap-2">
                <span className="exuvia-diamond" />
                <span>THE PRACTICE · WORKFLOW</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-display font-light tracking-[-0.02em] leading-[1.08] text-[#fcfcfa]">
                Syllabus of
                <br />
                your <span className="text-[#c7cece]">learning</span>
              </h2>
            </div>

            <div className="space-y-7">
              {syllabusSteps.map((step) => (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45 }}
                  className={`flex items-start gap-5 ${step.offset ? 'sm:pl-10' : ''}`}
                >
                  <div className="shrink-0 w-14 h-12 rounded-2xl liquid-pill glass-control flex items-center justify-center font-mono text-sm font-medium text-[#fff8ed]">
                    {step.num}
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-display font-medium text-[#fff8ed]">{step.title}</h3>
                    <p className="text-sm text-[#c5b9b8] leading-relaxed">{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3: Metallic-Rim Liquid Glass Feature Cards */}
      <section className="circle-gradient-band text-[#fff8ed] py-20 sm:py-28 px-5 sm:px-10 rounded-[48px] sm:rounded-[72px] border-t border-white/12">
        <div className="max-w-[1220px] mx-auto space-y-14">
          <div className="grid md:grid-cols-12 gap-6 items-end">
            <div className="md:col-span-6 space-y-2">
              <div className="exuvia-label text-[#e1b3aa]">SPECIMEN PLATES // MODULES</div>
              <h2 className="text-3xl sm:text-5xl font-display font-light tracking-[-0.02em] leading-[1.08]">
                Optical AI
                <br />
                study instruments
              </h2>
            </div>
            <div className="md:col-span-6">
              <p className="text-sm sm:text-base text-[#c5b9b8] max-w-md md:ml-auto leading-relaxed">
                Every workflow connects seamlessly — upload notes, generate university-verified
                courses, read open-access books, and master topics through active recall.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-7">
            {capabilityCards.map((card) => (
              <Link
                key={card.kicker}
                to={card.to}
                className="circle-cream-card glass-control rounded-[26px] p-8 sm:p-9 min-h-[300px] flex flex-col justify-between text-[#fff8ed] relative group"
              >
                <div className="space-y-3 relative z-10">
                  <div className="exuvia-label text-[#c5b9b8] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fa4f43]" />
                    {card.kicker}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-display font-normal leading-snug text-[#fcfcfa]">
                    {card.title}
                  </h3>
                </div>

                <div className="flex items-end justify-between pt-6 relative z-10">
                  <span className="exuvia-label text-[#e1b3aa] inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <div className="-mr-3 -mb-3">
                    <CourseCardGraphic variant={card.variant} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
              <div className="pt-4 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-3">
                  <div className="exuvia-label text-[#e1b3aa] flex items-center gap-2">
                    <span className="exuvia-diamond" />
                    <span>DRAG / SWIPE STACK</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-display font-light text-[#fcfcfa]">
                    Interactive study deck preview
                  </h3>
                  <p className="text-sm text-[#c5b9b8] leading-relaxed">
                    Swipe across modules to jump straight into AI tutoring, deep textbook courses, or active-recall books.
                  </p>
                </div>
                <div className="lg:col-span-7 flex justify-center">
                  <CardSwipe
                    items={[
                      {
                        id: 'swipe-tutor',
                        tag: '01 // AI TUTOR',
                        title: 'Upload PDFs & Cite Exact Pages',
                        description: 'Ask questions in English or Hinglish — every answer links back to your exact uploaded page or verified URL.',
                        actionLabel: 'Launch Tutor',
                        icon: <Bot className="w-7 h-7 text-[#fa4f43]" />,
                        onAction: () => navigate('/app/tutor'),
                      },
                      {
                        id: 'swipe-course',
                        tag: '02 // COURSE STUDIO',
                        title: 'MIT & Stanford Verified Courses',
                        description: 'Generate multi-module curriculum with worked examples, references, and syllabus overlap scores.',
                        actionLabel: 'Open Courses',
                        icon: <GraduationCap className="w-7 h-7 text-[#e1b3aa]" />,
                        onAction: () => navigate('/app/courses'),
                      },
                      {
                        id: 'swipe-books',
                        tag: '03 // BOOKS & RECALL',
                        title: 'Books Reader, Quizzes & Cards',
                        description: 'Upload or download open-access books, test with leveled quizzes, and review typed flashcards.',
                        actionLabel: 'Open Books',
                        icon: <BookOpen className="w-7 h-7 text-[#c7cece]" />,
                        onAction: () => navigate('/app/books'),
                      },
                    ]}
                  />
                </div>
              </div>
        </div>
      </section>

      {/* BAND 4: Students Reviews */}
      {reviews.length > 0 && (
        <section className="py-20 sm:py-28 px-5 sm:px-10">
          <div className="max-w-[1220px] mx-auto space-y-14">
            <div className="text-center space-y-3">
              <div className="exuvia-label text-[#c5b9b8]">FIELD LOGS · REVIEWS</div>
              <h2 className="text-3xl sm:text-5xl font-display font-light tracking-[-0.02em] text-[#fcfcfa]">
                Students reviews
              </h2>
              <Link
                to="/reviews"
                className="inline-flex items-center gap-1.5 exuvia-label text-[#e1b3aa] hover:text-[#fff8ed] transition-colors"
              >
                Read all reviews <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {reviews.map((rev, idx) => (
                <div
                  key={rev.id}
                  className={`text-center space-y-4 px-4 ${
                    idx > 0 ? 'md:border-l md:border-dashed md:border-white/15' : ''
                  }`}
                >
                  <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full liquid-pill glass-control flex items-center justify-center text-xl font-display font-medium text-[#fff8ed]">
                      {rev.author_name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="absolute bottom-1 right-2 w-2.5 h-2.5 rounded-full bg-[#fa4f43]" />
                  </div>

                  <div className="flex items-center justify-center gap-1 text-[#fa4f43]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#fa4f43]" />
                    ))}
                  </div>

                  <h3 className="text-lg font-display font-medium text-[#fff8ed]">{rev.author_name}</h3>
                  <p className="text-sm text-[#c5b9b8] leading-relaxed max-w-xs mx-auto">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BAND 5: Bottom Atmospheric Lead-Capture Glass Banner */}
      <section className="px-0 pb-10">
        <div className="circle-gradient-band text-[#fff8ed] py-20 sm:py-24 px-5 sm:px-10 rounded-[48px] sm:rounded-[72px] mx-2 sm:mx-6 border border-white/15">
          <div className="max-w-[1220px] mx-auto grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="exuvia-label text-[#e1b3aa] flex items-center gap-2">
                <span className="exuvia-diamond" />
                <span>OPEN ACCESS · WORKSPACE</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-display font-light tracking-[-0.02em] leading-[1.08]">
                Still have questions?
              </h2>
              <p className="text-sm sm:text-base text-[#c5b9b8] max-w-md leading-relaxed">
                Create your free Learn AI workspace in seconds or drop your email to get started with
                your personal AI Tutor.
              </p>

              <div className="pt-2">
                <MorphingButton
                  buttonText="Start With Email"
                  placeholder="Enter your email..."
                  onSubmit={() => navigate('/contact')}
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <BannerMockupIllustration />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
