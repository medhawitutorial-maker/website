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
  Filter,
  CalendarClock,
} from 'lucide-react';
import { COURSE_STREAM_CATEGORIES } from '../data/instituteData';
import {
  formatRupees,
  formatShortDate,
  formatValidityLabel,
  getEnrollmentStatus,
  getYouTubeEmbedUrl,
  getYouTubeThumbnail,
} from '../lib/mediaUtils';

const TYPE_FILTERS = [
  { id: 'all', label: 'All Courses' },
  { id: 'free', label: 'Free Courses' },
  { id: 'paid', label: 'Paid Courses' },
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
}) {
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'free' | 'paid'
  const [catFilter, setCatFilter] = useState('ALL');
  const [activeFreeVideo, setActiveFreeVideo] = useState(null);

  const unifiedItems = useMemo(() => {
    const courseItems = (courses || []).map((c) => {
      const priceNum = Number(c.price) || 0;
      const isFreeCourse = Boolean(c.isFree) || priceNum === 0;
      return {
        kind: 'course',
        id: `course_${c.id}`,
        raw: c,
        title: c.title || '',
        description: c.description || '',
        category: (c.category || 'SSC').toUpperCase(),
        isFree: isFreeCourse,
        price: priceNum,
        mrp: Number(c.mrp) || 0,
        validityDays: c.validityDays ?? 0,
        thumbnailUrl: c.thumbnailUrl || '',
        createdSec: c.createdAt?.seconds || 0,
      };
    });

    const ytItems = (freeVideos || []).map((v) => ({
      kind: 'youtube',
      id: `yt_${v.id}`,
      raw: v,
      title: v.title || '',
      description: v.description || '',
      category: (v.category || v.subject || 'FREE DEMO').toUpperCase(),
      subjectLabel: v.subject || v.category || 'Free Lecture',
      youtubeUrl: v.youtubeUrl || '',
      isFree: true,
      price: 0,
      mrp: 0,
      validityDays: 0,
      thumbnailUrl: getYouTubeThumbnail(v.youtubeUrl) || '',
      createdSec: v.createdAt?.seconds || 0,
    }));

    return [...courseItems, ...ytItems].sort((a, b) => b.createdSec - a.createdSec);
  }, [courses, freeVideos]);

  const filteredItems = useMemo(() => {
    return unifiedItems.filter((item) => {
      if (typeFilter === 'free' && !item.isFree) return false;
      if (typeFilter === 'paid' && item.isFree) return false;
      if (catFilter !== 'ALL') {
        const itemCat = item.category;
        if (itemCat !== catFilter && !itemCat.includes(catFilter)) return false;
      }
      return true;
    });
  }, [unifiedItems, typeFilter, catFilter]);

  const freeCount = unifiedItems.filter((i) => i.isFree).length;
  const paidCount = unifiedItems.filter((i) => !i.isFree).length;

  return (
    <section id="courses-hub" className="section">
      <div className="container">
        <div className="section-head center">
          <span className="section-tag gold">
            <ShoppingBag size={13} />
            Courses &amp; Video Library
          </span>
          <h2>Free &amp; Paid Courses for Academic &amp; Competition</h2>
          <p>
            Filter between <strong>Free Courses</strong> and <strong>Paid Courses</strong> across
            Academic (Hindi &amp; English Medium), SSC, Bank, Railway, Defence &amp; State Exams.
          </p>
        </div>

        {/* Filter Bar: Free/Paid + Stream Categories */}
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

          <div className="cat-filter-scroll" role="group" aria-label="Stream Filter">
            <span className="cat-filter-icon">
              <Filter size={13} />
            </span>
            <button
              type="button"
              className={`cat-chip ${catFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setCatFilter('ALL')}
            >
              All Streams
            </button>
            {COURSE_STREAM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-chip ${catFilter === cat ? 'active' : ''}`}
                onClick={() => setCatFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Course Cards Grid */}
        {filteredItems.length === 0 ? (
          <div className="empty-lms-card">
            <BookOpen size={34} />
            <h4>
              {unifiedItems.length === 0
                ? 'Courses & Demo Classes Launching Soon'
                : 'No Courses Match This Filter'}
            </h4>
            <p>
              {unifiedItems.length === 0
                ? 'CK Jha Sir can publish Free YouTube courses and Paid recorded courses with price and validity from the Admin Panel.'
                : 'Try switching back to "All Courses" or "All Streams" to browse available batches.'}
            </p>
            {unifiedItems.length > 0 ? (
              <button
                type="button"
                className="btn btn-dark-outline btn-sm"
                onClick={() => {
                  setTypeFilter('all');
                  setCatFilter('ALL');
                }}
              >
                Reset Filters
              </button>
            ) : (
              isAdmin && (
                <button type="button" className="btn btn-saffron btn-sm" onClick={onOpenAdmin}>
                  <Sparkles size={15} />
                  Add Course / Video
                </button>
              )
            )}
          </div>
        ) : (
          <div className="paid-courses-grid">
            {filteredItems.map((item) => {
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
                      <span className="course-cat-pill right">{item.subjectLabel}</span>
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
                  className={`paid-course-card ${item.isFree ? 'is-free-card' : ''}`}
                >
                  <div className="course-thumb-wrap" onClick={() => onOpenCourse(course)}>
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt={course.title} loading="lazy" />
                    ) : (
                      <div className="course-thumb-placeholder">
                        <PlayCircle size={40} />
                        <span>{item.category}</span>
                      </div>
                    )}
                    <span className="course-cat-pill">{item.category}</span>
                    {item.isFree ? (
                      <span className="free-badge-pill right-top">FREE COURSE</span>
                    ) : (
                      discountPct > 0 && (
                        <span className="course-discount-pill">{discountPct}% OFF</span>
                      )
                    )}
                  </div>

                  <div className="course-card-body">
                    <h3>{course.title}</h3>
                    <p>{course.description}</p>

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
                        <PlayCircle size={15} />
                        {isEnrolled ? 'Watch Course' : 'View Syllabus'}
                      </button>

                      {!isEnrolled && !isPending && (
                        <button
                          type="button"
                          className="btn btn-saffron btn-sm"
                          onClick={() => onBuyCourse(course)}
                        >
                          {isExpired ? `Renew ${formatRupees(item.price)}` : `Buy ${formatRupees(item.price)}`}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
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
