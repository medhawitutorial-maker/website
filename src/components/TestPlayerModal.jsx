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
  Clock,
  FileText,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  CalendarClock,
  RotateCcw,
  Award,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import {
  formatRupees,
  formatShortDate,
  formatValidityLabel,
} from '../lib/mediaUtils';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export default function TestPlayerModal({
  testSeries,
  isEnrolled,
  isExpired,
  expiresDate,
  isPending,
  onClose,
  onBuyCourse,
}) {
  const [questions, setQuestions] = useState([]);
  const [paperUrl, setPaperUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isFreeTest =
    Boolean(testSeries?.isFree) || Number(testSeries?.price) === 0;
  const canAttempt = Boolean(testSeries && (isFreeTest || isEnrolled));

  useEffect(() => {
    if (!testSeries) return;
    let cancelled = false;
    setQuestions([]);
    setPaperUrl('');
    setLoadError('');
    setCurrentIdx(0);
    setAnswers({});
    setSubmitted(false);

    const mins = Number(testSeries.durationMinutes) || 0;
    setSecondsLeft(mins > 0 ? mins * 60 : 0);

    if (!canAttempt) {
      setLoading(false);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const [qSnap, pSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'courses', testSeries.id, 'questions'),
              orderBy('order', 'asc')
            )
          ),
          getDoc(
            doc(db, 'courses', testSeries.id, 'lessons', 'paper', 'private', 'media')
          ).catch(() => null),
        ]);

        if (cancelled) return;
        const list = qSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setQuestions(list);

        if (pSnap && pSnap.exists()) {
          const pData = pSnap.data();
          if (pData.notesDownloadUrl || pData.downloadUrl) {
            setPaperUrl(pData.notesDownloadUrl || pData.downloadUrl);
          } else if (pData.notesPath || pData.storagePath) {
            try {
              const url = await getDownloadURL(
                ref(storage, pData.notesPath || pData.storagePath)
              );
              if (!cancelled) setPaperUrl(url);
            } catch {
              // Ignore missing PDF
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          const code = err?.code || '';
          setLoadError(
            code === 'permission-denied'
              ? 'Locked Test Series. Active purchase & admin approval required.'
              : err?.message || 'Unable to load test questions.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [testSeries, canAttempt]);

  useEffect(() => {
    if (!canAttempt || submitted || loading || questions.length === 0) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [canAttempt, submitted, loading, questions.length, secondsLeft]);

  if (!testSeries) return null;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setSubmitted(false);
    const mins = Number(testSeries.durationMinutes) || 0;
    setSecondsLeft(mins > 0 ? mins * 60 : 0);
  };

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  questions.forEach((q, idx) => {
    const chosen = answers[idx];
    if (!chosen) {
      skippedCount += 1;
    } else if (chosen === q.correctOption) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  });
  const totalQ = questions.length;
  const accuracy = totalQ > 0 ? Math.round((correctCount / totalQ) * 100) : 0;
  const currentQ = questions[currentIdx];

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card test-player-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lms-modal-close"
          onClick={onClose}
          aria-label="Close test series"
        >
          <X size={19} />
        </button>

        <div className="course-modal-header">
          <div>
            <div className="modal-tags-row">
              <span className="section-tag gold">
                <ClipboardCheck size={13} /> TEST SERIES • {testSeries.category}
              </span>
              {!isFreeTest && (
                <span className="validity-header-pill">
                  <CalendarClock size={13} />
                  {expiresDate && isEnrolled
                    ? `Valid till ${formatShortDate(expiresDate)}`
                    : formatValidityLabel(testSeries.validityDays, false)}
                </span>
              )}
              {Number(testSeries.durationMinutes) > 0 && canAttempt && (
                <span className="validity-header-pill timer-pill">
                  <Clock size={13} />
                  {submitted ? 'Submitted' : formatTimer(secondsLeft)}
                </span>
              )}
            </div>
            <h3>{testSeries.title}</h3>
          </div>

          {!canAttempt && (
            <div className="modal-buy-box">
              {isPending ? (
                <span className="access-status-pill pending">
                  <Clock size={14} /> Payment Approval Pending
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-saffron btn-sm"
                  onClick={() => onBuyCourse(testSeries)}
                >
                  {isExpired ? 'Renew Test Series' : 'Unlock Test Series'} —{' '}
                  {formatRupees(testSeries.price)}
                </button>
              )}
            </div>
          )}
        </div>

        {!canAttempt ? (
          <div className="player-locked-box">
            <div className="locked-icon-circle">
              <Lock size={30} />
            </div>
            <h4>{isExpired ? 'Test Series Validity Expired' : 'This Paid Test Series is Locked'}</h4>
            <p>
              {isExpired
                ? `Your validity for ${testSeries.title} ended on ${formatShortDate(
                    expiresDate
                  )}. Renew to attempt questions and download papers again.`
                : `Purchase ${testSeries.title} (${formatRupees(
                    testSeries.price
                  )} • ${formatValidityLabel(
                    testSeries.validityDays
                  )}) via UPI / QR to unlock all test questions & solutions.`}
            </p>
            {isPending ? (
              <span className="access-status-pill pending">
                <Clock size={14} /> Your payment is awaiting CK Jha Sir approval
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-saffron"
                onClick={() => onBuyCourse(testSeries)}
              >
                {isExpired ? 'Renew Test Series' : 'Buy Test Series'} for{' '}
                {formatRupees(testSeries.price)}
              </button>
            )}
          </div>
        ) : loading ? (
          <div className="player-placeholder">
            <p>Loading test questions...</p>
          </div>
        ) : loadError ? (
          <div className="player-locked-box">
            <p className="form-error">{loadError}</p>
          </div>
        ) : totalQ === 0 && !paperUrl ? (
          <div className="player-placeholder">
            <p>No questions uploaded yet by CK Jha Sir. Please check back shortly.</p>
          </div>
        ) : submitted ? (
          <div className="test-results-wrap">
            <div className="test-score-card">
              <div className="score-main">
                <Award size={28} />
                <div>
                  <span className="score-eyebrow">Test Result Summary</span>
                  <h4>
                    Score: {correctCount} / {totalQ} ({accuracy}%)
                  </h4>
                </div>
              </div>
              <div className="score-stats-row">
                <span className="stat-ok">Correct: {correctCount}</span>
                <span className="stat-bad">Wrong: {wrongCount}</span>
                <span className="stat-skip">Skipped: {skippedCount}</span>
              </div>
              <div className="upi-btn-row">
                <button type="button" className="btn btn-saffron btn-sm" onClick={handleRestart}>
                  <RotateCcw size={15} /> Re-attempt Test
                </button>
                {paperUrl && (
                  <a
                    href={paperUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-dark-outline btn-sm"
                  >
                    <FileText size={15} /> Question Paper PDF
                  </a>
                )}
              </div>
            </div>

            <div className="test-review-list">
              {questions.map((q, idx) => {
                const chosen = answers[idx];
                const isRight = chosen === q.correctOption;
                return (
                  <div key={q.id} className="test-review-item">
                    <div className="review-q-head">
                      <strong>
                        Q{idx + 1}. {q.questionText}
                      </strong>
                      <span className={`req-status ${isRight ? 'approved' : 'rejected'}`}>
                        {!chosen ? 'Skipped' : isRight ? 'Correct' : 'Wrong'}
                      </span>
                    </div>
                    <div className="review-opts-grid">
                      {OPTION_KEYS.map((key) => {
                        const text = q[`option${key}`];
                        if (!text) return null;
                        const isCorrectOpt = q.correctOption === key;
                        const isChosenOpt = chosen === key;
                        return (
                          <div
                            key={key}
                            className={`review-opt ${
                              isCorrectOpt
                                ? 'is-correct'
                                : isChosenOpt
                                ? 'is-wrong'
                                : ''
                            }`}
                          >
                            <span>{key}.</span> {text}
                            {isCorrectOpt && <CheckCircle2 size={14} />}
                            {!isCorrectOpt && isChosenOpt && <XCircle size={14} />}
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <p className="review-explanation">
                        <strong>Solution:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="test-runner-wrap">
            {paperUrl && (
              <div className="paper-pdf-bar">
                <a
                  href={paperUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-dark-outline btn-sm"
                >
                  <FileText size={15} /> Download Question Paper / PDF
                </a>
              </div>
            )}

            {totalQ > 0 && currentQ && (
              <>
                <div className="test-q-palette" role="navigation" aria-label="Question Palette">
                  {questions.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      className={`q-num-btn ${currentIdx === idx ? 'current' : ''} ${
                        answers[idx] ? 'answered' : ''
                      }`}
                      onClick={() => setCurrentIdx(idx)}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <div className="test-question-stage">
                  <div className="test-q-meta">
                    Question {currentIdx + 1} of {totalQ}
                  </div>
                  <h4 className="test-q-title">{currentQ.questionText}</h4>

                  <div className="test-options-list">
                    {OPTION_KEYS.map((key) => {
                      const val = currentQ[`option${key}`];
                      if (!val) return null;
                      const isSelected = answers[currentIdx] === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`test-option-btn ${isSelected ? 'selected' : ''}`}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [currentIdx]: key }))
                          }
                        >
                          <span className="opt-badge">{key}</span>
                          <span>{val}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="test-nav-footer">
                  <button
                    type="button"
                    className="btn btn-dark-outline btn-sm"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    <ArrowLeft size={15} /> Previous
                  </button>

                  <div className="upi-btn-row">
                    {currentIdx < totalQ - 1 && (
                      <button
                        type="button"
                        className="btn btn-dark-outline btn-sm"
                        onClick={() =>
                          setCurrentIdx((i) => Math.min(totalQ - 1, i + 1))
                        }
                      >
                        Next <ArrowRight size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-saffron btn-sm"
                      onClick={() => setSubmitted(true)}
                    >
                      <CheckCircle2 size={15} /> Submit Test
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
