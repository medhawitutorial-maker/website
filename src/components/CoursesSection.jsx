import React from 'react';
import {
  Lock,
  Unlock,
  Clock,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { formatRupees } from '../lib/mediaUtils';

export default function CoursesSection({
  courses,
  enrollmentsMap,
  pendingCourseIds,
  isAdmin,
  onOpenCourse,
  onBuyCourse,
  onOpenAdmin,
}) {
  return (
    <section id="paid-courses" className="section">
      <div className="container">
        <div className="section-head center">
          <span className="section-tag gold">
            <ShoppingBag size={13} />
            Online Recorded Batches
          </span>
          <h2>Complete Video Courses with Price Tag</h2>
          <p>
            Unlock full chapter-by-chapter recorded lectures &amp; PDF notes. Pay easily via UPI /
            QR with instant admin approval by CK Jha Sir.
          </p>
        </div>

        {courses.length === 0 ? (
          <div className="empty-lms-card">
            <BookOpen size={34} />
            <h4>New Paid Video Batches Launching Here</h4>
            <p>
              CK Jha Sir can create courses with ₹ price tags and upload recorded videos from the
              Admin Dashboard.
            </p>
            {isAdmin && (
              <button type="button" className="btn btn-saffron btn-sm" onClick={onOpenAdmin}>
                <Sparkles size={15} />
                Create First Course
              </button>
            )}
          </div>
        ) : (
          <div className="paid-courses-grid">
            {courses.map((course) => {
              const isEnrolled = isAdmin || Boolean(enrollmentsMap[course.id]);
              const isPending = !isEnrolled && pendingCourseIds.has(course.id);
              const price = Number(course.price) || 0;
              const mrp = Number(course.mrp) || 0;
              const discountPct =
                mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

              return (
                <article key={course.id} className="paid-course-card">
                  <div className="course-thumb-wrap" onClick={() => onOpenCourse(course)}>
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} loading="lazy" />
                    ) : (
                      <div className="course-thumb-placeholder">
                        <PlayCircle size={40} />
                        <span>{course.category || 'COMPETITION BATCH'}</span>
                      </div>
                    )}
                    <span className="course-cat-pill">{course.category || 'SSC / BANK'}</span>
                    {discountPct > 0 && (
                      <span className="course-discount-pill">{discountPct}% OFF</span>
                    )}
                  </div>

                  <div className="course-card-body">
                    <h3>{course.title}</h3>
                    <p>{course.description}</p>

                    <div className="course-price-row">
                      <div className="price-stack">
                        <span className="price-now">{formatRupees(price)}</span>
                        {mrp > price && <span className="price-mrp">{formatRupees(mrp)}</span>}
                      </div>
                      <span className={`access-status-pill ${isEnrolled ? 'unlocked' : isPending ? 'pending' : 'locked'}`}>
                        {isEnrolled ? (
                          <>
                            <Unlock size={13} />
                            Unlocked
                          </>
                        ) : isPending ? (
                          <>
                            <Clock size={13} />
                            Approval Pending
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
                        className="btn btn-dark-outline btn-sm"
                        onClick={() => onOpenCourse(course)}
                      >
                        <PlayCircle size={15} />
                        {isEnrolled ? 'Watch Lessons' : 'View Syllabus'}
                      </button>

                      {!isEnrolled && !isPending && (
                        <button
                          type="button"
                          className="btn btn-saffron btn-sm"
                          onClick={() => onBuyCourse(course)}
                        >
                          Buy {formatRupees(price)}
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
    </section>
  );
}
