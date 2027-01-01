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
  Eye,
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

  // Mirror Home Page MockPracticeWidget state machine
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null); // 'A' | 'B' | 'C' | 'D' | null
  const [answersMap, setAnswersMap] = useState({});
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showAllReview, setShowAllReview] = useState(false);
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
    setQIndex(0);
    setSelectedOpt(null);
    setAnswersMap({});
    setScore(0);
    setAnsweredCount(0);
    setFinished(false);
    setShowAllReview(false);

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
        const list = qSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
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
    if (!canAttempt || finished || loading || questions.length === 0) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [canAttempt, finished, loading, questions.length, secondsLeft]);

  if (!testSeries) return null;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectOption = (key) => {
    if (selectedOpt !== null) return;
    const q = questions[qIndex];
    setSelectedOpt(key);
    setAnswersMap((prev) => ({ ...prev, [qIndex]: key }));
    setAnsweredCount((c) => c + 1);
    if (q && key === q.correctOption) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setQIndex(0);
    setSelectedOpt(null);
    setAnswersMap({});
    setScore(0);
    setAnsweredCount(0);
    setFinished(false);
    setShowAllReview(false);
    const mins = Number(testSeries.durationMinutes) || 0;
    setSecondsLeft(mins > 0 ? mins * 60 : 0);
  };

  const totalQ = questions.length;
  const currentQ = questions[qIndex];
  const accuracy = totalQ > 0 ? Math.round((score / totalQ) * 100) : 0;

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
              {Number(testSeries.durationMinutes) > 0 && canAttempt && totalQ > 0 && (
                <span className="validity-header-pill timer-pill">
                  <Clock size={13} />
                  {finished ? 'Completed' : formatTimer(secondsLeft)}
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
                  )}. Renew to attempt questions and view solutions again.`
                : `Purchase ${testSeries.title} (${formatRupees(
                    testSeries.price
                  )} • ${formatValidityLabel(
                    testSeries.validityDays
                  )}) via UPI / QR to unlock all test questions & instant solutions.`}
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
        ) : !finished && totalQ > 0 && currentQ ? (
          <div className="mock-body test-modal-quiz-body">
            {paperUrl && (
              <div className="paper-pdf-bar">
                <a
                  href={paperUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-dark-outline btn-sm"
                >
                  <FileText size={15} /> Question Paper PDF
                </a>
              </div>
            )}

            <div className="mock-progress-row">
              <span>
                Question <strong>{qIndex + 1}</strong> of {totalQ}
              </span>
              <span>
                Score: <strong>{score}</strong> / {answeredCount}
              </span>
            </div>

            <div className="mock-progress-bar">
              <div
                className="mock-progress-fill"
                style={{
                  width: `${((qIndex + (selectedOpt !== null ? 1 : 0)) / totalQ) * 100}%`,
                }}
              />
            </div>

            <h4 className="mock-question">{currentQ.questionText}</h4>

            <div className="mock-options">
              {OPTION_KEYS.map((key) => {
                const optText = currentQ[`option${key}`];
                if (!optText) return null;
                const isPicked = selectedOpt === key;
                const isCorrect = key === currentQ.correctOption;
                let stateClass = '';
                if (selectedOpt !== null) {
                  if (isCorrect) stateClass = 'correct';
                  else if (isPicked) stateClass = 'wrong';
                }
                return (
                  <button
                    key={key}
                    type="button"
                    className={`mock-option ${stateClass}`}
                    onClick={() => handleSelectOption(key)}
                    disabled={selectedOpt !== null}
                  >
                    <span className="opt-letter">{key}</span>
                    <span className="opt-text">{optText}</span>
                    {selectedOpt !== null && isCorrect && (
                      <CheckCircle2 size={18} className="opt-icon" />
                    )}
                    {selectedOpt !== null && isPicked && !isCorrect && (
                      <XCircle size={18} className="opt-icon" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="mock-explanation">
                <div className="test-instant-sol">
                  <div className="instant-ans-line">
                    <CheckCircle2 size={15} />
                    <span>
                      <strong>Correct Answer:</strong> Option {currentQ.correctOption} (
                      {currentQ[`option${currentQ.correctOption}`]})
                    </span>
                  </div>
                  {currentQ.explanation && (
                    <div>
                      <strong>Solution:</strong> {currentQ.explanation}
                    </div>
                  )}
                </div>
                <button type="button" className="btn btn-saffron btn-sm" onClick={handleNext}>
                  {qIndex + 1 < totalQ ? 'Next Question' : 'View Result'}
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="test-results-wrap">
            {totalQ > 0 ? (
              <div className="mock-result test-modal-result">
                <div className="result-badge">
                  <Award size={32} />
                </div>
                <h4>
                  Test Complete! You scored {score} out of {totalQ} ({accuracy}%)
                </h4>
                <p>
                  {score === totalQ
                    ? 'Outstanding performance! Every question answered correctly.'
                    : 'Great practice! Review all questions & solutions below or retry this set.'}
                </p>
                <div className="result-actions">
                  <button type="button" className="btn btn-saffron" onClick={handleRestart}>
                    <RotateCcw size={15} />
                    Retry Set
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark-outline"
                    onClick={() => setShowAllReview((v) => !v)}
                  >
                    <Eye size={15} />
                    {showAllReview ? 'Hide Solutions' : 'Review All Solutions'}
                  </button>
                  {paperUrl && (
                    <a
                      href={paperUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-dark-outline"
                    >
                      <FileText size={15} /> Question Paper PDF
                    </a>
                  )}
                </div>
              </div>
            ) : (
              paperUrl && (
                <div className="mock-result test-modal-result">
                  <h4>Question Paper PDF Ready</h4>
                  <a
                    href={paperUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-saffron"
                  >
                    <FileText size={15} /> Open / Download Question Paper PDF
                  </a>
                </div>
              )
            )}

            {showAllReview && totalQ > 0 && (
              <div className="test-review-list">
                {questions.map((q, idx) => {
                  const chosen = answersMap[idx];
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
