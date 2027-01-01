import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { getDownloadURL, ref } from 'firebase/storage';
import {
  X,
  Lock,
  Play,
  FileText,
  CheckCircle2,
  Clock,
  Youtube,
  ShieldCheck,
  CalendarClock,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import {
  formatRupees,
  formatShortDate,
  formatValidityLabel,
  getYouTubeEmbedUrl,
} from '../lib/mediaUtils';

export default function CoursePlayerModal({
  course,
  user,
  isEnrolled,
  isExpired,
  expiresDate,
  isPending,
  onClose,
  onBuyCourse,
}) {
  const [lessons, setLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [notesUrl, setNotesUrl] = useState('');
  const [loadingLessons, setLoadingLessons] = useState(true);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [videoError, setVideoError] = useState('');

  useEffect(() => {
    if (!course) return;
    let cancelled = false;
    setLoadingLessons(true);
    setLessons([]);
    setActiveLesson(null);
    setVideoUrl('');
    setNotesUrl('');

    (async () => {
      try {
        const q = query(
          collection(db, 'courses', course.id, 'lessons'),
          orderBy('order', 'asc')
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLessons(list);

        const firstPlayable = list.find((l) => l.isFree || isEnrolled) || list[0] || null;
        if (firstPlayable) setActiveLesson(firstPlayable);
      } catch {
        if (!cancelled) setLessons([]);
      } finally {
        if (!cancelled) setLoadingLessons(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [course, isEnrolled]);

  useEffect(() => {
    if (!course || !activeLesson) return;
    let cancelled = false;
    setVideoUrl('');
    setNotesUrl('');
    setVideoError('');

    const canAccess = activeLesson.isFree || isEnrolled;
    if (!canAccess) return;

    if (activeLesson.videoType === 'youtube' && activeLesson.youtubeUrl) {
      setVideoUrl(getYouTubeEmbedUrl(activeLesson.youtubeUrl) || '');
      return;
    }

    setLoadingVideo(true);
    (async () => {
      try {
        const privSnap = await getDoc(
          doc(db, 'courses', course.id, 'lessons', activeLesson.id, 'private', 'media')
        );
        if (!privSnap.exists()) {
          throw new Error('Video source not uploaded yet.');
        }
        const priv = privSnap.data();
        let url = '';
        if (priv.storagePath) {
          try {
            url = await getDownloadURL(ref(storage, priv.storagePath));
          } catch (storageErr) {
            if (priv.downloadUrl) {
              url = priv.downloadUrl;
            } else {
              throw storageErr;
            }
          }
        } else if (priv.downloadUrl) {
          url = priv.downloadUrl;
        }
        if (!url) {
          throw new Error('Video link is missing.');
        }

        let nUrl = priv.notesDownloadUrl || '';
        if (!nUrl && priv.notesPath) {
          try {
            nUrl = await getDownloadURL(ref(storage, priv.notesPath));
          } catch {
            nUrl = '';
          }
        }
        if (!cancelled) {
          setVideoUrl(url);
          setNotesUrl(nUrl);
        }
      } catch (err) {
        if (!cancelled) {
          const code = err?.code || '';
          setVideoError(
            code === 'storage/unauthorized' || code === 'permission-denied'
              ? `Locked content (${code}). Active course purchase & approval required.`
              : err?.message || 'Unable to load lecture video.'
          );
        }
      } finally {
        if (!cancelled) setLoadingVideo(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [course, activeLesson, isEnrolled]);

  if (!course) return null;

  const canWatchActive = activeLesson && (activeLesson.isFree || isEnrolled);
  const isFreeCourse = Boolean(course.isFree) || Number(course.price) === 0;

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card course-player-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lms-modal-close" onClick={onClose} aria-label="Close course">
          <X size={19} />
        </button>

        <div className="course-modal-header">
          <div>
            <div className="modal-tags-row">
              <span className="section-tag gold">{course.category || 'Competition Batch'}</span>
              {!isFreeCourse && (
                <span className="validity-header-pill">
                  <CalendarClock size={13} />
                  {expiresDate && isEnrolled
                    ? `Valid till ${formatShortDate(expiresDate)}`
                    : formatValidityLabel(course.validityDays, false)}
                </span>
              )}
            </div>
            <h3>{course.title}</h3>
          </div>
          {!isEnrolled && (
            <div className="modal-buy-box">
              {isPending ? (
                <span className="access-status-pill pending">
                  <Clock size={14} /> Payment Approval Pending
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-saffron btn-sm"
                  onClick={() => onBuyCourse(course)}
                >
                  {isExpired ? 'Renew Course' : 'Unlock Full Course'} — {formatRupees(course.price)}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="course-player-grid">
          <div className="player-stage-col">
            {!activeLesson ? (
              <div className="player-placeholder">
                <p>{loadingLessons ? 'Loading course lessons...' : 'No lessons uploaded yet.'}</p>
              </div>
            ) : !canWatchActive ? (
              <div className="player-locked-box">
                <div className="locked-icon-circle">
                  <Lock size={30} />
                </div>
                <h4>{isExpired ? 'Course Validity Expired' : 'This Paid Lecture is Locked'}</h4>
                <p>
                  {isExpired
                    ? `Your validity for ${course.title} ended on ${formatShortDate(
                        expiresDate
                      )}. Renew to unlock all lectures again.`
                    : `Purchase ${course.title} (${formatRupees(course.price)} • ${formatValidityLabel(
                        course.validityDays
                      )}) via UPI / QR to unlock all videos and PDF notes.`}
                </p>
                {isPending ? (
                  <span className="access-status-pill pending">
                    <Clock size={14} /> Your payment is awaiting CK Jha Sir approval
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-saffron"
                    onClick={() => onBuyCourse(course)}
                  >
                    {isExpired ? 'Renew Course' : 'Buy Course'} for {formatRupees(course.price)}
                  </button>
                )}
              </div>
            ) : activeLesson.videoType === 'youtube' ? (
              <div className="responsive-embed-wrap">
                <iframe
                  src={videoUrl}
                  title={activeLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : loadingVideo ? (
              <div className="player-placeholder">
                <p>Loading secure lecture video...</p>
              </div>
            ) : videoError ? (
              <div className="player-locked-box">
                <p className="form-error">{videoError}</p>
              </div>
            ) : (
              <div
                className="secure-video-wrap"
                onContextMenu={(e) => e.preventDefault()}
              >
                <video
                  src={videoUrl}
                  controls
                  controlsList="nodownload noremoteplayback"
                  disablePictureInPicture
                  playsInline
                  className="secure-video-el"
                />
                {user?.email && (
                  <div className="video-watermark" aria-hidden="true">
                    {user.email} • Medhawi Tutorial
                  </div>
                )}
              </div>
            )}

            {activeLesson && (
              <div className="active-lesson-bar">
                <div>
                  <div className="lesson-bar-title">{activeLesson.title}</div>
                  {activeLesson.duration && (
                    <span className="lesson-bar-dur">Duration: {activeLesson.duration}</span>
                  )}
                </div>
                {notesUrl && (
                  <a
                    href={notesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-dark-outline btn-sm"
                  >
                    <FileText size={15} />
                    Class Notes PDF
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="playlist-col">
            <div className="playlist-head">
              <h4>Course Syllabus ({lessons.length})</h4>
              {isEnrolled && (
                <span className="enrolled-mini">
                  <ShieldCheck size={14} /> Enrolled
                </span>
              )}
            </div>

            <div className="playlist-items">
              {lessons.map((lesson, idx) => {
                const unlocked = lesson.isFree || isEnrolled;
                const isActive = activeLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    className={`playlist-item ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
                    onClick={() => setActiveLesson(lesson)}
                  >
                    <span className="pl-index">{idx + 1}</span>
                    <div className="pl-info">
                      <div className="pl-title">{lesson.title}</div>
                      <div className="pl-meta">
                        {lesson.isFree ? (
                          <span className="tag-free">
                            <Youtube size={12} /> Free Demo
                          </span>
                        ) : unlocked ? (
                          <span className="tag-unlocked">
                            <CheckCircle2 size={12} /> Unlocked
                          </span>
                        ) : (
                          <span className="tag-locked">
                            <Lock size={12} /> Paid Lecture
                          </span>
                        )}
                        {lesson.duration && <span>• {lesson.duration}</span>}
                      </div>
                    </div>
                    <span className="pl-icon">
                      {unlocked ? <Play size={15} /> : <Lock size={15} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
