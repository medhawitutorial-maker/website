import React, { useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Clock,
  Play,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  BookOpen,
  Youtube,
  X,
  CalendarClock,
  ArrowLeft,
  GraduationCap,
  Award,
  ClipboardCheck,
} from 'lucide-react';
import {
  ACADEMIC_CLASSES,
  COMPETITIVE_STREAMS,
  COURSE_TRACKS,
  resolveCourseSubCategory,
  resolveCourseTrack,
} from '../data/instituteData';
import {
  formatRupees,
  formatShortDate,
  formatValidityLabel,
  getEnrollmentStatus,
  getYouTubeEmbedUrl,
  getYouTubeThumbnail,
} from '../lib/mediaUtils';

const TYPE_FILTERS = [
  { id: 'all', label: 'All (Free & Paid)' },
  { id: 'free', label: 'Free Courses & Tests' },
  { id: 'paid', label: 'Paid Courses & Tests' },
];

export default function CoursesSection({
  courses,
  freeVideos,
  enrollmentsMap,
  pendingCourseIds,
  isAdmin,
  onOpenCourse,
  onBuyCourse,
  onOpenAdmin,
  onBackHome,
}) {
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'free' | 'paid'
  const [activeTrack, setActiveTrack] = useState('ALL'); // 'ALL' | 'ACADEMIC_HINDI' | 'ACADEMIC_ENGLISH' | 'COMPETITION'
  const [subFilters, setSubFilters] = useState({
    ACADEMIC_HINDI: 'ALL',
    ACADEMIC_ENGLISH: 'ALL',
    COMPETITION: 'ALL',
  });
  const [activeFreeVideo, setActiveFreeVideo] = useState(null);

  const unifiedItems = useMemo(() => {
    const courseItems = (courses || []).map((c) => {
      const priceNum = Number(c.price) || 0;
      const isFreeCourse = Boolean(c.isFree) || priceNum === 0;
      const track = resolveCourseTrack(c);
      const subCategory = resolveCourseSubCategory(c, track);
      const isTestSeries = c.contentType === 'test';
      return {
        kind: isTestSeries ? 'test' : 'course',
        id: `${isTestSeries ? 'test' : 'course'}_${c.id}`,
        raw: c,
        title: c.title || '',
        description: c.description || '',
        track,
        subCategory,
        categoryLabel: subCategory || c.category || track,
        isFree: isFreeCourse,
        price: priceNum,
        mrp: Number(c.mrp) || 0,
        validityDays: c.validityDays ?? 0,
        questionCount: Number(c.questionCount) || 0,
        durationMinutes: Number(c.durationMinutes) || 0,
        thumbnailUrl: c.thumbnailUrl || '',
        createdSec: c.createdAt?.seconds || 0,
      };
    });

    const ytItems = (freeVideos || []).map((v) => {
      const track = resolveCourseTrack(v);
      const subCategory = resolveCourseSubCategory(v, track);
      return {
        kind: 'youtube',
        id: `yt_${v.id}`,
        raw: v,
        title: v.title || '',
        description: v.description || '',
        track,
        subCategory,
        categoryLabel: v.subject || subCategory,
        youtubeUrl: v.youtubeUrl || '',
        isFree: true,
        price: 0,
        mrp: 0,
        validityDays: 0,
        thumbnailUrl: getYouTubeThumbnail(v.youtubeUrl) || '',
        createdSec: v.createdAt?.seconds || 0,
      };
    });

    return [...courseItems, ...ytItems].sort((a, b) => b.createdSec - a.createdSec);
  }, [courses, freeVideos]);

  const priceFilteredItems = useMemo(() => {
    return unifiedItems.filter((item) => {
      if (typeFilter === 'free' && !item.isFree) return false;
      if (typeFilter === 'paid' && item.isFree) return false;
      return true;
    });
  }, [unifiedItems, typeFilter]);

  const freeCount = unifiedItems.filter((i) => i.isFree).length;
  const paidCount = unifiedItems.filter((i) => !i.isFree).length;

  const visibleTracks =
    activeTrack === 'ALL'
      ? COURSE_TRACKS
      : COURSE_TRACKS.filter((t) => t.id === activeTrack);

  const setTrackSubFilter = (trackId, value) => {
    setSubFilters((prev) => ({ ...prev, [trackId]: value }));
  };

  const renderCard = (item) => {
    if (item.kind === 'youtube') {
      return (
        <article key={item.id} className="paid-course-card is-free-card">
          <button
            type="button"
            className="video-thumb-btn"
            onClick={() => setActiveFreeVideo(item.raw)}
            aria-label={`Watch ${item.title}`}
          >
            {item.thumbnailUrl ? (
              <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
            ) : (
              <div className="thumb-fallback">
                <Youtube size={36} />
              </div>
            )}
            <div className="thumb-play-overlay">
              <span className="play-circle">
                <Play size={22} fill="currentColor" />
              </span>
            </div>
            <span className="free-badge-pill">FREE</span>
            <span className="course-cat-pill right">{item.categoryLabel}</span>
          </button>

          <div className="course-card-body">
            <h3>{item.title}</h3>
            {item.description && <p>{item.description}</p>}

            <div className="course-price-row">
              <div className="price-stack">
                <span className="price-now">FREE</span>
              </div>
              <span className="access-status-pill unlocked">
                <Youtube size={13} />
                YouTube Class
              </span>
            </div>

            <div className="course-card-actions">
              <button
                type="button"
                className="btn btn-saffron btn-sm"
                onClick={() => setActiveFreeVideo(item.raw)}
              >
                <PlayCircle size={15} />
                Watch Free Now
              </button>
            </div>
          </div>
        </article>
      );
    }

    const course = item.raw;
    const isTestItem = item.kind === 'test';
    const enrollStatus = getEnrollmentStatus(enrollmentsMap[course.id]);
    const isEnrolled = item.isFree || isAdmin || enrollStatus.active;
    const isExpired = !item.isFree && !isAdmin && enrollStatus.expired;
    const isPending = !isEnrolled && pendingCourseIds.has(course.id);
    const discountPct =
      item.mrp > item.price && item.price > 0
        ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
        : 0;

    return (
      <article
        key={item.id}
        className={`paid-course-card ${item.isFree ? 'is-free-card' : ''} ${
          isTestItem ? 'is-test-card' : ''
        }`}
      >
        <div
          className="course-thumb-wrap"
          onClick={() => onOpenCourse(course)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenCourse(course)}
        >
          {item.thumbnailUrl ? (
            <img src={item.thumbnailUrl} alt={course.title} loading="lazy" />
          ) : (
            <div className="course-thumb-placeholder">
              {isTestItem ? <ClipboardCheck size={40} /> : <PlayCircle size={40} />}
              <span>{isTestItem ? `TEST SERIES • ${item.categoryLabel}` : item.categoryLabel}</span>
            </div>
          )}
          <span className="course-cat-pill">
            {isTestItem ? `Test • ${item.categoryLabel}` : item.categoryLabel}
          </span>
          {item.isFree ? (
            <span className="free-badge-pill right-top">
              {isTestItem ? 'FREE TEST' : 'FREE COURSE'}
            </span>
          ) : (
            discountPct > 0 && (
              <span className="course-discount-pill">{discountPct}% OFF</span>
            )
          )}
        </div>

        <div className="course-card-body">
          <h3>{course.title}</h3>
          <p>{course.description}</p>

          {isTestItem && (item.questionCount > 0 || item.durationMinutes > 0) && (
            <div className="test-meta-strip">
              {item.questionCount > 0 && <span>{item.questionCount} Questions</span>}
              {item.durationMinutes > 0 && <span>{item.durationMinutes} Mins</span>}
            </div>
          )}

          {!item.isFree && (
            <div className="course-validity-line">
              <CalendarClock size={13} />
              <span>
                {enrollStatus.active && enrollStatus.expiresDate
                  ? `Valid till ${formatShortDate(enrollStatus.expiresDate)} (${enrollStatus.daysLeft}d left)`
                  : formatValidityLabel(item.validityDays, false)}
              </span>
            </div>
          )}

          <div className="course-price-row">
            <div className="price-stack">
              <span className="price-now">
                {item.isFree ? 'FREE' : formatRupees(item.price)}
              </span>
              {!item.isFree && item.mrp > item.price && (
                <span className="price-mrp">{formatRupees(item.mrp)}</span>
              )}
            </div>
            <span
              className={`access-status-pill ${
                isEnrolled
                  ? 'unlocked'
                  : isPending
                  ? 'pending'
                  : isExpired
                  ? 'expired'
                  : 'locked'
              }`}
            >
              {item.isFree ? (
                <>
                  <Unlock size={13} />
                  Free Access
                </>
              ) : isEnrolled ? (
                <>
                  <Unlock size={13} />
                  {enrollStatus.daysLeft ? `${enrollStatus.daysLeft}d Left` : 'Unlocked'}
                </>
              ) : isPending ? (
                <>
                  <Clock size={13} />
                  Approval Pending
                </>
              ) : isExpired ? (
                <>
                  <Clock size={13} />
                  Expired
                </>
              ) : (
                <>
                  <Lock size={13} />
                  Locked
                </>
              )}
            </span>
          </div>

          <div className="course-card-actions">
            <button
              type="button"
              className={`btn ${isEnrolled ? 'btn-saffron' : 'btn-dark-outline'} btn-sm`}
              onClick={() => onOpenCourse(course)}
            >
              {isTestItem ? <ClipboardCheck size={15} /> : <PlayCircle size={15} />}
              {isTestItem
                ? isEnrolled
                  ? 'Start Test'
                  : 'View Test Info'
                : isEnrolled
                ? 'Watch Course'
                : 'View Syllabus'}
            </button>

            {!isEnrolled && !isPending && (
              <button
                type="button"
                className="btn btn-saffron btn-sm"
                onClick={() => onBuyCourse(course)}
              >
                {isExpired
                  ? `Renew ${formatRupees(item.price)}`
                  : `Buy ${formatRupees(item.price)}`}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section className="courses-page-wrap">
      <div className="container">
        {/* Top Back & Title Header */}
        <div className="courses-page-top">
          <button type="button" className="dark-pill-btn" onClick={onBackHome}>
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          {isAdmin && (
            <div className="upi-btn-row">
              <button
                type="button"
                className="btn btn-saffron btn-sm"
                onClick={() => onOpenAdmin('courses')}
              >
                <Sparkles size={14} />
                <span>Launch Courses</span>
              </button>
              <button
                type="button"
                className="btn btn-dark-outline btn-sm"
                onClick={() => onOpenAdmin('tests')}
              >
                <ClipboardCheck size={14} />
                <span>Launch Test Series</span>
              </button>
            </div>
          )}
        </div>

        <div className="section-head center courses-page-head">
          <span className="section-tag gold">
            <ShoppingBag size={13} />
            Courses &amp; Test Series Library
          </span>
          <h1>Academic &amp; Competitive Courses &amp; Test Series</h1>
          <p>
            Choose <strong>Free</strong> or <strong>Paid</strong> courses &amp; test series for
            every class separately under <strong>Academic (Hindi Medium)</strong>,{' '}
            <strong>Academic (English Medium)</strong>, and <strong>Competitive Exams</strong>.
          </p>
        </div>

        {/* Global Price Filter + Track Switcher */}
        <div className="courses-filter-panel">
          <div className="type-filter-row" role="tablist" aria-label="Course Price Filter">
            {TYPE_FILTERS.map((f) => {
              const count =
                f.id === 'all' ? unifiedItems.length : f.id === 'free' ? freeCount : paidCount;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === f.id}
                  className={`type-filter-btn ${typeFilter === f.id ? 'active' : ''}`}
                  onClick={() => setTypeFilter(f.id)}
                >
                  <span>{f.label}</span>
                  <span className="filter-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="track-tabs-row" role="tablist" aria-label="Course Sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'ALL'}
              className={`cat-chip ${activeTrack === 'ALL' ? 'active' : ''}`}
              onClick={() => setActiveTrack('ALL')}
            >
              All Sections
            </button>
            {COURSE_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={activeTrack === track.id}
                className={`cat-chip ${activeTrack === track.id ? 'active' : ''}`}
                onClick={() => setActiveTrack(track.id)}
              >
                {track.label}
              </button>
            ))}
          </div>
        </div>

        {/* Structured Course Sections */}
        <div className="track-sections-stack">
          {visibleTracks.map((track) => {
            const subList =
              track.id === 'COMPETITION' ? COMPETITIVE_STREAMS : ACADEMIC_CLASSES;
            const currentSub = subFilters[track.id] || 'ALL';

            const trackItems = priceFilteredItems.filter((item) => item.track === track.id);
            const filteredTrackItems = trackItems.filter((item) => {
              if (currentSub === 'ALL') return true;
              return item.subCategory === currentSub;
            });
            const videoCoursesList = filteredTrackItems.filter((item) => item.kind !== 'test');
            const testSeriesList = filteredTrackItems.filter((item) => item.kind === 'test');

            return (
              <section key={track.id} className="track-section-card">
                <div className="track-section-header">
                  <div>
                    <div className="track-badge-line">
                      {track.id === 'COMPETITION' ? (
                        <Award size={15} />
                      ) : (
                        <GraduationCap size={15} />
                      )}
                      <span>{track.label}</span>
                      <span className="track-count-pill">{filteredTrackItems.length}</span>
                    </div>
                    <p className="track-sub-desc">{track.description}</p>
                  </div>
                </div>

                {/* Sub-Category Chips inside this section (every class separately) */}
                <div className="cat-filter-scroll" role="group" aria-label={`${track.label} Filter`}>
                  <button
                    type="button"
                    className={`cat-chip ${currentSub === 'ALL' ? 'active' : ''}`}
                    onClick={() => setTrackSubFilter(track.id, 'ALL')}
                  >
                    All {track.id === 'COMPETITION' ? 'Exams' : 'Classes'}
                  </button>
                  {subList.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      className={`cat-chip ${currentSub === sub ? 'active' : ''}`}
                      onClick={() => setTrackSubFilter(track.id, sub)}
                    >
                      {sub}
                    </button>
                  ))}
                </div>

                {/* 1. Video Courses & Free Classes */}
                {videoCoursesList.length === 0 ? (
                  <div className="track-empty-box">
                    <BookOpen size={24} />
                    <div>
                      <strong>
                        {currentSub === 'ALL'
                          ? `No ${typeFilter === 'all' ? '' : typeFilter + ' '}video courses in ${track.label} yet`
                          : `No video courses under "${currentSub}" yet`}
                      </strong>
                      <p>
                        {isAdmin
                          ? 'Use "Launch Courses" above to publish a course in this class/section.'
                          : 'New classes and free lectures for this section are updated regularly by CK Jha Sir.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="paid-courses-grid">
                    {videoCoursesList.map((item) => renderCard(item))}
                  </div>
                )}

                {/* 2. Dedicated Test Series Sub-Section inside this Section */}
                <div className="track-test-subsection">
                  <div className="track-test-head">
                    <div className="track-test-title">
                      <ClipboardCheck size={16} />
                      <span>{track.label} — Test Series</span>
                      <span className="track-count-pill">{testSeriesList.length}</span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        className="dark-pill-btn"
                        onClick={() => onOpenAdmin('tests')}
                      >
                        + Add Test Series
                      </button>
                    )}
                  </div>

                  {testSeriesList.length === 0 ? (
                    <div className="track-empty-box is-test-empty">
                      <ClipboardCheck size={22} />
                      <div>
                        <strong>
                          {currentSub === 'ALL'
                            ? `No ${track.shortLabel} test series published yet`
                            : `No test series under "${currentSub}" yet`}
                        </strong>
                        <p>
                          {isAdmin
                            ? 'Click "+ Add Test Series" to launch a Free/Paid Test Series and upload MCQ questions or PDF papers.'
                            : 'Paid and free MCQ test series for this section will appear here once published by CK Jha Sir.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="paid-courses-grid">
                      {testSeriesList.map((item) => renderCard(item))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Embedded YouTube Player Modal for Standalone Free Videos */}
      {activeFreeVideo && (
        <div
          className="lms-modal-backdrop"
          onClick={() => setActiveFreeVideo(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="lms-modal-card video-player-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lms-modal-close"
              onClick={() => setActiveFreeVideo(null)}
              aria-label="Close video"
            >
              <X size={19} />
            </button>
            <div className="yt-modal-header">
              <span className="free-badge-pill inline">FREE YOUTUBE LECTURE</span>
              <h3>{activeFreeVideo.title}</h3>
            </div>
            <div className="responsive-embed-wrap">
              <iframe
                src={getYouTubeEmbedUrl(activeFreeVideo.youtubeUrl)}
                title={activeFreeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
