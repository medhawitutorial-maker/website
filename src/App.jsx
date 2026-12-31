import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import {
  Phone,
  BookOpen,
  Users,
  TrendingUp,
  MonitorPlay,
  MessageCircleQuestion,
  ClipboardCheck,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Clock,
  Calendar,
  MapPin,
  Megaphone,
  Award,
  ZoomIn,
  X,
  MessageSquare,
  Send,
  Menu,
  RotateCcw,
  LogIn,
  LogOut,
  Shield,
  UserCheck,
} from 'lucide-react';
import { auth, db, isAdminUser } from './lib/firebase';
import { getEnrollmentStatus } from './lib/mediaUtils';
import MtLogo from './components/MtLogo';
import MockPracticeWidget from './components/MockPracticeWidget';
import AuthModal from './components/AuthModal';
import CoursesSection from './components/CoursesSection';
import CoursePlayerModal from './components/CoursePlayerModal';
import CheckoutModal from './components/CheckoutModal';
import AdminPanel from './components/AdminPanel';
import {
  INSTITUTE_INFO,
  SUNDAY_TEST_SERIES,
  TOP_PILLARS,
  CORE_FEATURES,
  EXAM_CATEGORIES,
} from './data/instituteData';
import './App.css';

const PILLAR_ICONS = {
  quality: BookOpen,
  faculty: Users,
  results: TrendingUp,
};

const FEATURE_ICONS = {
  'digital-board': MonitorPlay,
  'doubt-clearing': MessageCircleQuestion,
  'regular-test': ClipboardCheck,
};

const DIGITAL_BOARD_LEVELS = [
  {
    level: 'Step 1 • Basic',
    title: 'Zero-Level Concept Foundation',
    boardText: 'Percentage = (Part / Whole) × 100  |  1/2 = 50%, 1/4 = 25%, 1/5 = 20%',
    note: 'Every topic starts from school basics so beginners gain complete confidence.',
  },
  {
    level: 'Step 2 • Smart Trick',
    title: 'Digital Board Visual Shortcut',
    boardText: 'Successive % Change = A + B + (AB / 100)  →  Solve in under 8 seconds!',
    note: 'Color-coded digital board diagrams make formulas effortless to remember.',
  },
  {
    level: 'Step 3 • Exam Level',
    title: 'SSC / Bank / Railway PYQ Mastery',
    boardText: 'Q: Price +20%, Consumption -10% ⇒ Net Expenditure = +20 -10 -2 = +8%',
    note: 'Direct practice on actual previous year and expected exam questions.',
  },
];

const INTRO_DURATION_MS = 4200;

export default function App() {
  const videoRef = useRef(null);
  const [introActive, setIntroActive] = useState(true);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 640px)').matches : false
  );
  const [activeExamId, setActiveExamId] = useState('academic-hindi');
  const [boardStep, setBoardStep] = useState(0);
  const [modalImage, setModalImage] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Firebase Auth & LMS state
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);

  const [courses, setCourses] = useState([]);
  const [freeVideos, setFreeVideos] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [enrollmentsMap, setEnrollmentsMap] = useState({});
  const [pendingCourseIds, setPendingCourseIds] = useState(new Set());

  const [activeCourse, setActiveCourse] = useState(null);
  const [checkoutCourse, setCheckoutCourse] = useState(null);
  const [pendingBuyAfterLogin, setPendingBuyAfterLogin] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    exam: 'ACADEMIC (HINDI MEDIUM)',
    mode: 'Free Demo Class',
    message: '',
  });
  const [formError, setFormError] = useState('');

  const isAdmin = isAdminUser(user);
  const videoSrc = isMobileView ? '/mobile.mp4' : '/Desktop.mp4';

  const loadCatalog = useCallback(async () => {
    try {
      const [cSnap, fSnap, pSnap] = await Promise.all([
        getDocs(query(collection(db, 'courses'), where('isPublished', '==', true))),
        getDocs(collection(db, 'freeVideos')),
        getDoc(doc(db, 'settings', 'payment')),
      ]);
      const cList = cSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      const fList = fSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setCourses(cList);
      setFreeVideos(fList);
      if (pSnap.exists()) setPaymentSettings(pSnap.data());
    } catch {
      // Firestore rules or empty collection fallback
    }
  }, []);

  const loadUserAccess = useCallback(async (uid) => {
    if (!uid) {
      setEnrollmentsMap({});
      setPendingCourseIds(new Set());
      return;
    }
    try {
      const [eSnap, rSnap] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where('uid', '==', uid))),
        getDocs(query(collection(db, 'paymentRequests'), where('uid', '==', uid))),
      ]);
      const eMap = {};
      eSnap.forEach((d) => {
        const data = d.data();
        if (data.courseId) eMap[data.courseId] = data;
      });
      const pending = new Set();
      rSnap.forEach((d) => {
        const data = d.data();
        if (data.status === 'pending' && data.courseId) pending.add(data.courseId);
      });
      setEnrollmentsMap(eMap);
      setPendingCourseIds(pending);
    } catch {
      setEnrollmentsMap({});
      setPendingCourseIds(new Set());
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      loadUserAccess(currentUser?.uid || null);
      if (currentUser && pendingBuyAfterLogin) {
        setCheckoutCourse(pendingBuyAfterLogin);
        setPendingBuyAfterLogin(null);
      }
    });
    return () => unsub();
  }, [loadCatalog, loadUserAccess, pendingBuyAfterLogin]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const handleMediaChange = (ev) => setIsMobileView(ev.matches);
    setIsMobileView(mq.matches);
    mq.addEventListener('change', handleMediaChange);
    return () => mq.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.load();
    vid.play().catch(() => {});
  }, [videoSrc]);

  useEffect(() => {
    if (!introActive) return undefined;
    const timer = setTimeout(() => {
      setIntroActive(false);
    }, INTRO_DURATION_MS);
    return () => clearTimeout(timer);
  }, [introActive]);

  useEffect(() => {
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape') {
        setModalImage(null);
        setMobileMenuOpen(false);
        setAuthModalOpen(false);
        setActiveCourse(null);
        setCheckoutCourse(null);
        setAdminOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const replayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
    setIntroActive(true);
  };

  const handleBuyCourse = (course) => {
    setActiveCourse(null);
    if (!user) {
      setPendingBuyAfterLogin(course);
      setAuthReason(`Sign in or create a free student account to purchase "${course.title}".`);
      setAuthModalOpen(true);
      return;
    }
    setCheckoutCourse(course);
  };

  const handlePaymentSubmitted = (courseId) => {
    setPendingCourseIds((prev) => new Set(prev).add(courseId));
  };

  const activeExam =
    EXAM_CATEGORIES.find((e) => e.id === activeExamId) || EXAM_CATEGORIES[0];

  const scrollToAdmissionWith = (updates) => {
    setFormData((prev) => ({ ...prev, ...updates }));
    setIntroActive(false);
    const el = document.getElementById('join-us');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const buildWhatsAppUrl = (ticket) => {
    const lines = [
      `*Medhavi Tutorial — New Registration*`,
      `Ref ID: ${ticket.id}`,
      `Student Name: ${ticket.name}`,
      `Mobile Number: ${ticket.phone}`,
      `Target Exam: ${ticket.exam}`,
      `Registration For: ${ticket.mode}`,
      ticket.message?.trim() ? `Message / Timing: ${ticket.message.trim()}` : null,
      `Submitted: ${ticket.submittedAt}`,
    ].filter(Boolean);

    return `https://wa.me/91${INSTITUTE_INFO.phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedPhone = formData.phone.replace(/\D/g, '');
    if (!formData.name.trim()) {
      setFormError('Please enter student full name.');
      return;
    }
    if (cleanedPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setFormError('');

    const ticket = {
      id: `MT-${Math.floor(1000 + Math.random() * 9000)}`,
      name: formData.name.trim(),
      phone: cleanedPhone,
      exam: formData.exam,
      mode: formData.mode,
      message: formData.message.trim(),
      submittedAt: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };
    const waUrl = buildWhatsAppUrl(ticket);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={`app-shell ${introActive ? 'is-intro' : 'is-ready'}`}>
      {/* GLOBAL FIXED DARK AMBIENT VIDEO BACKGROUND (NO ZOOM / NO STRETCH) */}
      <div className="global-video-stage" aria-hidden="true">
        <div className="video-ambient-halo" />
        <video
          ref={videoRef}
          className="global-video-el"
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="global-video-veil" />
      </div>

      {/* SINGLE SLEEK MATTE BLACK NAVBAR */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-lockup" onClick={() => setIntroActive(false)}>
            <MtLogo size={44} />
            <div>
              <div className="brand-title">
                <span>MEDHAVI</span> <span className="saffron">TUTORIAL</span>
              </div>
              <div className="brand-sub hindi-text">
                {INSTITUTE_INFO.hindiMotto} • {INSTITUTE_INFO.location}
              </div>
            </div>
          </a>

          <nav className={`main-nav ${mobileMenuOpen ? 'open' : ''}`} aria-label="Main Navigation">
            <a href="#top" onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}>
              Home
            </a>
            <a href="#courses-hub" onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}>
              Courses
            </a>
            <a href="#courses" onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}>
              Batches
            </a>
            <a href="#sunday-test" onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}>
              Sunday Test
            </a>
            <a href="#mock-test" onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}>
              Live Quiz
            </a>
            <a
              href="#join-us"
              className="nav-cta"
              onClick={() => { setIntroActive(false); setMobileMenuOpen(false); }}
            >
              Register
            </a>

            {/* Mobile Auth actions inside drawer */}
            <div className="mobile-auth-row">
              {user ? (
                <>
                  <div className="mobile-user-badge">
                    <UserCheck size={15} />
                    <span>{user.displayName || user.email}</span>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-saffron btn-sm"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setAdminOpen(true);
                      }}
                    >
                      <Shield size={15} /> Admin Panel
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-dark-outline btn-sm"
                    onClick={() => {
                      signOut(auth);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-saffron btn-sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthReason('');
                    setAuthModalOpen(true);
                  }}
                >
                  <LogIn size={15} /> Student Login
                </button>
              )}
            </div>
          </nav>

          <div className="header-actions">
            {isAdmin && (
              <button
                type="button"
                className="btn btn-saffron btn-sm desktop-only-btn"
                onClick={() => setAdminOpen(true)}
              >
                <Shield size={14} />
                <span>Admin</span>
              </button>
            )}

            {user ? (
              <button
                type="button"
                className="dark-pill-btn desktop-only-btn"
                onClick={() => signOut(auth)}
                title={`Signed in as ${user.email} (Click to Sign Out)`}
              >
                <UserCheck size={14} />
                <span>{user.displayName?.split(' ')[0] || 'Account'}</span>
                <LogOut size={13} />
              </button>
            ) : (
              <button
                type="button"
                className="dark-pill-btn desktop-only-btn"
                onClick={() => {
                  setAuthReason('');
                  setAuthModalOpen(true);
                }}
              >
                <LogIn size={14} />
                <span>Login</span>
              </button>
            )}

            <a href={INSTITUTE_INFO.phoneHref} className="btn btn-saffron btn-sm header-call">
              <Phone size={14} />
              <span>{INSTITUTE_INFO.phone}</span>
            </a>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN SITE CONTENT OVER DARK VIDEO BACKGROUND */}
      <main id="top" className="site-content">
        {/* HERO SECTION */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-badge-row">
                <span className="hero-pill">
                  <GraduationCap size={14} />
                  {INSTITUTE_INFO.bannerTitle}
                </span>
                <span className="hero-triad">LEARN • UNDERSTAND • ACHIEVE</span>
              </div>

              <h1 className="hero-title">
                MEDHAVI <span className="accent">TUTORIAL</span>
              </h1>

              <div className="hero-subline">
                <span className="hindi-text gold-text">{INSTITUTE_INFO.hindiMotto}</span>
                <span className="dot-sep">•</span>
                <span className="green-tagline">{INSTITUTE_INFO.englishTagline}</span>
              </div>

              <div className="hero-mentor-chip">
                <img
                  src="/images/director.jpg"
                  alt="CK Jha Sir"
                  className="mentor-avatar"
                />
                <div>
                  <div className="mentor-name">By {INSTITUTE_INFO.directorName}</div>
                  <div className="mentor-loc hindi-text">
                    {INSTITUTE_INFO.hindiName}, {INSTITUTE_INFO.location}
                  </div>
                </div>
                <span className="mentor-focus-tag">FOCUS | DISCIPLINE | SUCCESS</span>
              </div>

              <p className="hero-desc">
                Target <strong>SSC, Bank, Railway, Defence, State Exams</strong> &amp;{' '}
                <strong>Academic Classes (Hindi &amp; English Medium)</strong> with{' '}
                <strong>Digital Board Teaching</strong>, online{' '}
                <strong>Free &amp; Paid Courses</strong>, daily <strong>Doubt Clearing</strong>, and{' '}
                <strong>Free Sunday Mega Test Series</strong> at Baghwa High School Ground.
              </p>

              <div className="hero-pillars">
                {TOP_PILLARS.map((p) => {
                  const Icon = PILLAR_ICONS[p.id];
                  return (
                    <div key={p.id} className="hero-pillar-chip">
                      <Icon size={15} />
                      <span>{p.title}</span>
                    </div>
                  );
                })}
              </div>

              <div className="hero-cta-row">
                <a href="#courses-hub" className="btn btn-saffron btn-lg">
                  Explore Courses (Free &amp; Paid)
                  <ArrowRight size={18} />
                </a>
                <a href="#sunday-test" className="btn btn-dark-glass btn-lg">
                  <Megaphone size={17} />
                  Sunday Free Test
                </a>
              </div>
            </div>

            {/* Right Dark Glass Spotlight Bento Card */}
            <div className="hero-card-col">
              <div className="dark-bento-card">
                <div className="bento-head">
                  <div className="bento-brand">
                    <MtLogo size={48} />
                    <div>
                      <span className="bento-eyebrow">Official Institute Hub</span>
                      <h3>{INSTITUTE_INFO.hindiName} • {INSTITUTE_INFO.location}</h3>
                    </div>
                  </div>
                  <span className="bento-live-pill">Admission Open</span>
                </div>

                <div className="bento-director-row">
                  <img
                    src="/images/director.jpg"
                    alt="CK Jha Sir — Director"
                    className="bento-director-photo"
                  />
                  <div>
                    <div className="bento-role">Director &amp; Lead Faculty</div>
                    <div className="bento-name">{INSTITUTE_INFO.directorName}</div>
                    <p className="bento-quote">
                      “Basic से Advanced तक — हर विद्यार्थी पर व्यक्तिगत ध्यान और नियमित अभ्यास।”
                    </p>
                  </div>
                </div>

                <div className="bento-sunday-box">
                  <div className="bento-sunday-title hindi-text">
                    📢 निःशुल्क टेस्ट सीरीज — प्रत्येक रविवार
                  </div>
                  <div className="bento-sunday-meta hindi-text">
                    <span><Clock size={14} /> सुबह 10:00 – 12:00 बजे</span>
                    <span><MapPin size={14} /> बघवा हाई स्कूल मैदान</span>
                  </div>
                </div>

                <div className="bento-footer">
                  <a href={INSTITUTE_INFO.phoneHref} className="bento-phone">
                    <Phone size={15} />
                    <span>{INSTITUTE_INFO.phone}</span>
                  </a>
                  <div className="bento-video-actions">
                    <button type="button" className="dark-pill-btn" onClick={replayIntro}>
                      <RotateCcw size={14} />
                      <span>Replay Intro</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DARK EXAM MARQUEE BAR */}
        <div className="exam-marquee-bar">
          <div className="exam-marquee-track">
            {[...Array(2)].map((_, dup) => (
              <div key={dup} className="exam-marquee-items">
                <span>★ COMPETITION &amp; ACADEMIC CLASSES ★</span>
                <span>BY CK JHA SIR • BAGHWA</span>
                <span>ACADEMIC (HINDI MEDIUM • CLASS 6–12)</span>
                <span>ACADEMIC (ENGLISH MEDIUM • CBSE/BOARD)</span>
                <span>SSC • BANK • RAILWAY • DEFENCE • STATE EXAMS</span>
                <span>FREE &amp; PAID COURSES • UPI QR SCREENSHOT UNLOCK</span>
                <span>FREE SUNDAY TEST SERIES • 10 AM – 12 PM</span>
              </div>
            ))}
          </div>
        </div>

        {/* UNIFIED COURSES LIBRARY (FREE & PAID WITH FILTERS) */}
        <CoursesSection
          courses={courses}
          freeVideos={freeVideos}
          enrollmentsMap={enrollmentsMap}
          pendingCourseIds={pendingCourseIds}
          isAdmin={isAdmin}
          onOpenCourse={(course) => setActiveCourse(course)}
          onBuyCourse={handleBuyCourse}
          onOpenAdmin={() => setAdminOpen(true)}
        />

        {/* FREE SUNDAY TEST SERIES (निःशुल्क टेस्ट सीरीज) */}
        <section id="sunday-test" className="section">
          <div className="container">
            <div className="sunday-dark-card">
              <div className="sunday-left">
                <div className="sunday-badge-row">
                  <span className="section-tag gold">
                    <Megaphone size={13} />
                    {SUNDAY_TEST_SERIES.byLine}
                  </span>
                  <span className="sunday-free-pill">100% FREE ENTRY</span>
                </div>

                <h2 className="hindi-text sunday-title">
                  {SUNDAY_TEST_SERIES.hindiTitle} — <span>{SUNDAY_TEST_SERIES.headline}</span>
                </h2>
                <p className="sunday-subtitle">{SUNDAY_TEST_SERIES.englishSubtitle}</p>

                <div className="sunday-info-grid">
                  <div className="sunday-tile">
                    <div className="tile-icon red">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <span className="tile-label">दिन (Day)</span>
                      <strong className="hindi-text">{SUNDAY_TEST_SERIES.frequency}</strong>
                    </div>
                  </div>

                  <div className="sunday-tile">
                    <div className="tile-icon blue">
                      <Clock size={18} />
                    </div>
                    <div>
                      <span className="tile-label">समय (Timing)</span>
                      <strong className="hindi-text">{SUNDAY_TEST_SERIES.timing}</strong>
                    </div>
                  </div>

                  <div className="sunday-tile full">
                    <div className="tile-icon gold">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <span className="tile-label">स्थान (Venue)</span>
                      <strong className="hindi-text">{SUNDAY_TEST_SERIES.venue}</strong>
                    </div>
                  </div>
                </div>

                <div className="sunday-invite hindi-text">{SUNDAY_TEST_SERIES.invitation}</div>

                <div className="sunday-checkpoints">
                  {SUNDAY_TEST_SERIES.highlights.map((item) => (
                    <div key={item} className="sunday-check hindi-text">
                      <CheckCircle2 size={16} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="sunday-actions">
                  <button
                    type="button"
                    className="btn btn-saffron btn-lg"
                    onClick={() =>
                      scrollToAdmissionWith({
                        mode: 'Free Sunday Test Series (Baghwa)',
                        message:
                          'Joining Free Sunday Test Series at Baghwa High School Ground (10 AM - 12 PM)',
                      })
                    }
                  >
                    Book Seat for Sunday Free Test
                    <ArrowRight size={17} />
                  </button>
                  <span className="sunday-loc-tag hindi-text">
                    📍 {SUNDAY_TEST_SERIES.footerLocation}
                  </span>
                </div>
              </div>

              <div className="sunday-right">
                <button
                  type="button"
                  className="banner-zoom-card"
                  onClick={() =>
                    setModalImage({
                      src: '/images/sunday-test-banner.jpg',
                      alt: 'मेधावी ट्यूटोरियल — निःशुल्क टेस्ट सीरीज (प्रत्येक रविवार)',
                    })
                  }
                >
                  <img
                    src="/images/sunday-test-banner.jpg"
                    alt="Medhavi Tutorial Free Sunday Test Series Banner by CK Jha Sir"
                  />
                  <span className="zoom-chip">
                    <ZoomIn size={14} />
                    Click to Zoom Banner
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* CORE TEACHING FEATURES & DARK SMART-BOARD */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head center">
              <span className="section-tag">Why Choose Medhavi Tutorial</span>
              <h2>Built for Clarity, Speed &amp; Selection</h2>
              <p>
                Structured Digital Board classes, dedicated 1-on-1 doubt clearing with CK Jha Sir,
                and weekly Sunday evaluation tests.
              </p>
            </div>

            <div className="features-grid">
              {CORE_FEATURES.map((feat) => {
                const Icon = FEATURE_ICONS[feat.id];
                return (
                  <article key={feat.id} className={`feature-dark-card accent-${feat.accent}`}>
                    <div className="feature-icon-box">
                      <Icon size={24} />
                    </div>
                    <div className="feature-sub">{feat.subtitle}</div>
                    <h3>{feat.title}</h3>
                    <p>{feat.description}</p>
                    <ul className="feature-list">
                      {feat.highlights.map((h) => (
                        <li key={h}>
                          <CheckCircle2 size={15} />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <div className="smart-board-card">
              <div className="board-top">
                <div>
                  <span className="section-tag gold">Interactive Smart-Board Method</span>
                  <h3>From Basic to Advanced in 3 Steps</h3>
                </div>
                <div className="board-steps">
                  {DIGITAL_BOARD_LEVELS.map((lv, idx) => (
                    <button
                      key={lv.level}
                      type="button"
                      className={`board-step-btn ${boardStep === idx ? 'active' : ''}`}
                      onClick={() => setBoardStep(idx)}
                    >
                      {lv.level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="board-screen">
                <div className="board-screen-header">
                  <span className="dot red" />
                  <span className="dot yellow" />
                  <span className="dot green" />
                  <span className="board-screen-title">
                    MT Smart Board — {DIGITAL_BOARD_LEVELS[boardStep].title}
                  </span>
                </div>
                <div className="board-screen-content">
                  <div className="board-formula">{DIGITAL_BOARD_LEVELS[boardStep].boardText}</div>
                  <p className="board-note">{DIGITAL_BOARD_LEVELS[boardStep].note}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COMPETITION & ACADEMIC BATCHES EXPLORER */}
        <section id="courses" className="section">
          <div className="container">
            <div className="section-head center">
              <span className="section-tag gold">★ Competition &amp; Academic Batches ★</span>
              <h2>Targeted Batches for Competition &amp; School Boards</h2>
              <p>
                Select any Competition or Academic (Hindi Medium / English Medium) track below to
                view covered exams, subjects, and batch timings.
              </p>
            </div>

            <div className="exam-selector-grid">
              {EXAM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`exam-tile ${activeExamId === cat.id ? 'active' : ''}`}
                  onClick={() => setActiveExamId(cat.id)}
                >
                  <span className="exam-tile-badge">{cat.badge}</span>
                  <div className="exam-tile-short">{cat.short}</div>
                  <div className="exam-tile-title">{cat.title}</div>
                </button>
              ))}
            </div>

            <div className="exam-detail-dark-panel">
              <div className="exam-detail-left">
                <span className="section-tag">{activeExam.badge}</span>
                <h3>{activeExam.title}</h3>
                <p>{activeExam.description}</p>
                <div className="detail-meta">
                  <div>
                    <Clock size={16} />
                    <span>{activeExam.batchTime}</span>
                  </div>
                  <div>
                    <Calendar size={16} />
                    <span>{activeExam.duration}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-saffron"
                  onClick={() => scrollToAdmissionWith({ exam: activeExam.short })}
                >
                  Enroll in {activeExam.short} Batch
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="exam-detail-right">
                <div className="detail-dark-box">
                  <h4>Exams Covered</h4>
                  <ul>
                    {activeExam.exams.map((ex) => (
                      <li key={ex}>
                        <CheckCircle2 size={15} />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="detail-dark-box">
                  <h4>Core Subjects Taught</h4>
                  <ul>
                    {activeExam.subjects.map((sub) => (
                      <li key={sub}>
                        <Award size={15} />
                        <span>{sub}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LIVE MOCK PRACTICE QUIZ */}
        <section id="mock-test" className="section">
          <div className="container">
            <MockPracticeWidget
              onBookDemo={(examLabel) =>
                scrollToAdmissionWith({ exam: examLabel, mode: 'Weekly Test Series' })
              }
            />
          </div>
        </section>

        {/* DIRECTOR CK JHA SIR & OFFICIAL POSTER */}
        <section id="director" className="section">
          <div className="container director-grid">
            <div className="director-dark-card">
              <div className="director-photo-wrap">
                <img
                  src="/images/director.jpg"
                  alt="CK Jha Sir — Director & Lead Faculty at Medhavi Tutorial"
                  className="director-photo"
                />
                <div className="director-photo-badge">
                  <Sparkles size={14} />
                  CK Jha Sir
                </div>
              </div>
              <div className="director-info">
                <span className="section-tag">Director &amp; Lead Mentor</span>
                <h3>By CK Jha Sir — Focus, Discipline &amp; Success</h3>
                <p>
                  At <strong>Medhavi Tutorial, Baghwa</strong>, <strong>CK Jha Sir</strong> mentors
                  every aspirant personally — from building rock-solid fundamentals on Digital Boards
                  to solving daily doubts and evaluating performance every Sunday.
                </p>
                <div className="triad-boxes">
                  <div className="triad-box">
                    <strong>LEARN</strong>
                    <span>Clear Basics</span>
                  </div>
                  <div className="triad-box">
                    <strong>UNDERSTAND</strong>
                    <span>Deep Logic</span>
                  </div>
                  <div className="triad-box">
                    <strong>ACHIEVE</strong>
                    <span>Top Results</span>
                  </div>
                </div>
                <a href={INSTITUTE_INFO.phoneHref} className="btn btn-saffron">
                  <Phone size={16} />
                  Call CK Jha Sir: {INSTITUTE_INFO.phone}
                </a>
              </div>
            </div>

            <div className="poster-dark-card">
              <div className="poster-showcase-head">
                <div>
                  <span className="section-tag">Official Institute Banner</span>
                  <h3>Medhavi Tutorial Poster</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-dark-outline btn-sm"
                  onClick={() =>
                    setModalImage({
                      src: '/images/poster.png',
                      alt: 'Medhavi Tutorial Official Poster',
                    })
                  }
                >
                  <ZoomIn size={15} />
                  Full View
                </button>
              </div>
              <button
                type="button"
                className="banner-zoom-card"
                onClick={() =>
                  setModalImage({
                    src: '/images/poster.png',
                    alt: 'Medhavi Tutorial Official Poster',
                  })
                }
                aria-label="Open full poster preview"
              >
                <img
                  src="/images/poster.png"
                  alt="Medhavi Tutorial Official Poster"
                />
              </button>
              <p className="poster-caption">
                Tap the poster to inspect batch details, teaching pillars, and helpline{' '}
                <strong>{INSTITUTE_INFO.phone}</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* JOIN US TODAY — DIRECT WHATSAPP REGISTRATION */}
        <section id="join-us" className="section">
          <div className="container join-dark-card">
            <div className="join-left">
              <span className="section-tag gold">Join Us Today</span>
              <h2>Start Your Journey: ज्ञान से सफलता तक</h2>
              <p>
                Fill in your details and tap <strong>Submit Registration</strong> — your complete
                application message will be formatted and sent directly to{' '}
                <strong>CK Jha Sir on WhatsApp</strong>.
              </p>

              <div className="contact-highlight-card">
                <img
                  src="/images/director.jpg"
                  alt="CK Jha Sir"
                  className="contact-director-thumb"
                />
                <div>
                  <div className="contact-label">CK JHA SIR • DIRECT HELPLINE &amp; WHATSAPP</div>
                  <a href={INSTITUTE_INFO.phoneHref} className="contact-number">
                    {INSTITUTE_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="join-promises">
                <div>
                  <CheckCircle2 size={17} />
                  <span>Digital Board Teaching (Basic to Advanced)</span>
                </div>
                <div>
                  <CheckCircle2 size={17} />
                  <span>Personal Attention &amp; Daily Doubt Sessions</span>
                </div>
                <div>
                  <CheckCircle2 size={17} />
                  <span>Free Sunday Test Series at Baghwa High School Ground</span>
                </div>
              </div>
            </div>

            <div className="join-form-panel">
              <h3>Admission &amp; Free Test Registration</h3>
              <form onSubmit={handleSubmit} noValidate>
                <div className="form-row">
                  <label>
                    Student Full Name *
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </label>
                  <label>
                    Mobile Number *
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label>
                    Target Exam / Academic Stream
                    <select
                      value={formData.exam}
                      onChange={(e) => setFormData({ ...formData, exam: e.target.value })}
                    >
                      <option value="ACADEMIC (HINDI MEDIUM)">
                        ACADEMIC (HINDI MEDIUM • Class 6–12)
                      </option>
                      <option value="ACADEMIC (ENGLISH MEDIUM)">
                        ACADEMIC (ENGLISH MEDIUM • CBSE/Board)
                      </option>
                      <option value="SSC">SSC (CGL / CHSL / MTS / GD)</option>
                      <option value="BANK">BANK (IBPS / SBI / RRB)</option>
                      <option value="RAILWAY">RAILWAY (NTPC / Group D / ALP)</option>
                      <option value="DEFENCE">DEFENCE (NDA / CDS / Agniveer)</option>
                      <option value="STATE EXAMS">STATE EXAMS (BSSC / Police / SI)</option>
                      <option value="OTHER EXAMS">OTHER COMPETITIVE EXAMS</option>
                    </select>
                  </label>

                  <label>
                    Registration For
                    <select
                      value={formData.mode}
                      onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                    >
                      <option value="Free Demo Class">Free Demo Class</option>
                      <option value="Free Sunday Test Series (Baghwa)">
                        Free Sunday Test Series (Baghwa)
                      </option>
                      <option value="New Batch Admission">New Batch Admission</option>
                      <option value="Doubt Clearing Session">Doubt Clearing Session</option>
                      <option value="Weekly Test Series">Weekly Test Series</option>
                    </select>
                  </label>
                </div>

                <label>
                  Message / Preferred Batch Timing (Optional)
                  <textarea
                    rows={3}
                    placeholder="e.g., Morning batch, Baghwa Sunday Test, Maths/Reasoning..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </label>

                {formError && <div className="form-error">{formError}</div>}

                <button type="submit" className="btn btn-saffron btn-lg btn-submit-full">
                  <Send size={17} />
                  Submit Registration
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* DARK FOOTER */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <MtLogo size={50} />
            <div>
              <h4>MEDHAVI TUTORIAL</h4>
              <div className="hindi-text footer-hindi">
                {INSTITUTE_INFO.hindiMotto} • By {INSTITUTE_INFO.directorName}
              </div>
              <div className="footer-sub">
                {INSTITUTE_INFO.englishTagline} • {INSTITUTE_INFO.location}
              </div>
            </div>
          </div>

          <div className="footer-links">
            <a href="#top" onClick={() => setIntroActive(false)}>Home</a>
            <a href="#courses-hub">Courses</a>
            <a href="#courses">Batches</a>
            <a href="#sunday-test">Sunday Test</a>
            <a href="#join-us">Register</a>
          </div>

          <div className="footer-contact">
            <span>JOIN US TODAY</span>
            <a href={INSTITUTE_INFO.phoneHref}>{INSTITUTE_INFO.phone}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container">
            <div>
              © {new Date().getFullYear()} Medhavi Tutorial, Baghwa (By CK Jha Sir) • Competition
              &amp; Academic Classes
            </div>
            <div className="footer-credit">@ Shri Abhinav</div>
          </div>
        </div>
      </footer>

      {/* FLOATING QUICK ACTION BAR */}
      <div className={`floating-cta ${introActive ? 'intro-hidden' : ''}`}>
        <a
          href={INSTITUTE_INFO.whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="float-btn whatsapp"
          aria-label="WhatsApp Medhavi Tutorial"
        >
          <MessageSquare size={18} />
          <span>WhatsApp</span>
        </a>
        <a
          href={INSTITUTE_INFO.phoneHref}
          className="float-btn call"
          aria-label="Call 9279914292"
        >
          <Phone size={18} />
          <span>Call {INSTITUTE_INFO.phone}</span>
        </a>
      </div>

      {/* FULLSCREEN IMAGE MODAL */}
      {modalImage && (
        <div
          className="poster-modal-backdrop"
          onClick={() => setModalImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={modalImage.alt}
        >
          <div className="poster-modal-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="poster-modal-close"
              onClick={() => setModalImage(null)}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
            <img src={modalImage.src} alt={modalImage.alt} />
          </div>
        </div>
      )}

      {/* LMS MODALS */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        reason={authReason}
      />

      {(() => {
        const activeEnrollStatus = activeCourse
          ? getEnrollmentStatus(enrollmentsMap[activeCourse.id])
          : { active: false, expired: false, expiresDate: null };
        const activeIsFree =
          activeCourse && (activeCourse.isFree || Number(activeCourse.price) === 0);
        return (
          <CoursePlayerModal
            course={activeCourse}
            user={user}
            isEnrolled={Boolean(
              activeCourse && (activeIsFree || isAdmin || activeEnrollStatus.active)
            )}
            isExpired={Boolean(activeCourse && !activeIsFree && !isAdmin && activeEnrollStatus.expired)}
            expiresDate={activeEnrollStatus.expiresDate}
            isPending={Boolean(activeCourse && pendingCourseIds.has(activeCourse.id))}
            onClose={() => setActiveCourse(null)}
            onBuyCourse={handleBuyCourse}
          />
        );
      })()}

      <CheckoutModal
        course={checkoutCourse}
        user={user}
        paymentSettings={paymentSettings}
        onClose={() => setCheckoutCourse(null)}
        onSubmitted={handlePaymentSubmitted}
      />

      <AdminPanel
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        courses={courses}
        freeVideos={freeVideos}
        paymentSettings={paymentSettings}
        onRefreshData={loadCatalog}
      />
    </div>
  );
}
