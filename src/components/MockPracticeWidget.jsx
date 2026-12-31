import React, { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Award, ArrowRight, BookOpenCheck } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/instituteData';

const TABS = [
  { id: 'academic-hindi', label: 'HINDI MED.' },
  { id: 'academic-english', label: 'ENG. MED.' },
  { id: 'ssc', label: 'SSC' },
  { id: 'bank', label: 'BANK' },
  { id: 'railway', label: 'RAILWAY' },
  { id: 'defence', label: 'DEFENCE' },
];

export default function MockPracticeWidget({ onBookDemo }) {
  const [category, setCategory] = useState('academic-hindi');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = QUIZ_QUESTIONS[category];
  const currentQ = questions[qIndex];

  const handleCategoryChange = (catId) => {
    setCategory(catId);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setAnsweredCount(0);
    setFinished(false);
  };

  const handleSelectOption = (idx) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    setAnsweredCount((c) => c + 1);
    if (idx === currentQ.answer) {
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
    setScore(0);
    setAnsweredCount(0);
    setFinished(false);
  };

  const getRegisterLabel = (tabId) => {
    if (tabId === 'academic-hindi') return 'ACADEMIC (HINDI MEDIUM)';
    if (tabId === 'academic-english') return 'ACADEMIC (ENGLISH MEDIUM)';
    return tabId.toUpperCase();
  };

  return (
    <div className="mock-widget">
      <div className="mock-header">
        <div>
          <span className="section-tag">
            <BookOpenCheck size={13} />
            Regular Test &amp; Practice Demo
          </span>
          <h3>Test Your Competition &amp; Board Readiness Live</h3>
        </div>
        <div className="mock-tabs" role="tablist" aria-label="Mock Test Exam Category">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              className={`mock-tab ${category === tab.id ? 'active' : ''}`}
              onClick={() => handleCategoryChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!finished ? (
        <div className="mock-body">
          <div className="mock-progress-row">
            <span>
              Question <strong>{qIndex + 1}</strong> of {questions.length}
            </span>
            <span>
              Score: <strong>{score}</strong> / {answeredCount}
            </span>
          </div>
          <div className="mock-progress-bar">
            <div
              className="mock-progress-fill"
              style={{
                width: `${((qIndex + (selectedOpt !== null ? 1 : 0)) / questions.length) * 100}%`,
              }}
            />
          </div>

          <h4 className="mock-question">{currentQ.q}</h4>

          <div className="mock-options">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedOpt === idx;
              const isCorrect = idx === currentQ.answer;
              let stateClass = '';
              if (selectedOpt !== null) {
                if (isCorrect) stateClass = 'correct';
                else if (isPicked) stateClass = 'wrong';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className={`mock-option ${stateClass}`}
                  onClick={() => handleSelectOption(idx)}
                  disabled={selectedOpt !== null}
                >
                  <span className="opt-letter">{String.fromCharCode(65 + idx)}</span>
                  <span className="opt-text">{opt}</span>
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
              <div>
                <strong>Solution Note:</strong> {currentQ.explanation}
              </div>
              <button type="button" className="btn btn-saffron btn-sm" onClick={handleNext}>
                {qIndex + 1 < questions.length ? 'Next Question' : 'View Result'}
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mock-result">
          <div className="result-badge">
            <Award size={32} />
          </div>
          <h4>
            Practice Complete! You scored {score} out of {questions.length}
          </h4>
          <p>
            {score === questions.length
              ? 'Outstanding! Join Medhavi Tutorial Sunday Free Test Series to maintain top rank.'
              : 'Good effort! Our Basic-to-Advanced Digital Board & Doubt Clearing classes will boost your speed & accuracy.'}
          </p>
          <div className="result-actions">
            <button type="button" className="btn btn-dark-outline" onClick={handleRestart}>
              <RotateCcw size={15} />
              Retry Set
            </button>
            <button
              type="button"
              className="btn btn-saffron"
              onClick={() => onBookDemo(getRegisterLabel(category))}
            >
              Join Weekly Test Series
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
