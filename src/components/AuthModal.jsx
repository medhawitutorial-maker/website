import React, { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { X, Mail, Lock, User, Phone, LogIn, UserPlus, Sparkles } from 'lucide-react';
import { auth, googleProvider, db, ADMIN_EMAIL } from '../lib/firebase';

export default function AuthModal({ isOpen, onClose, initialMode = 'login', reason = '' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const syncUserProfile = async (user, extra = {}) => {
    if (!user) return;
    const isAdm = user.email?.toLowerCase() === ADMIN_EMAIL;
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        email: user.email || '',
        name: extra.name || user.displayName || user.email?.split('@')[0] || 'Student',
        phone: extra.phone || '',
        role: isAdm ? 'admin' : 'student',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserProfile(cred.user);
      onClose();
    } catch (err) {
      setError(err?.message?.replace('Firebase: ', '') || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter email and password.');
      return;
    }
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await syncUserProfile(cred.user);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        await syncUserProfile(cred.user, { name: name.trim(), phone: phone.trim() });
      }
      onClose();
    } catch (err) {
      const msg = err?.code
        ? err.code.replace('auth/', '').replace(/-/g, ' ')
        : 'Authentication failed.';
      setError(msg.charAt(0).toUpperCase() + msg.slice(1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card auth-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lms-modal-close" onClick={onClose} aria-label="Close login">
          <X size={19} />
        </button>

        <div className="auth-head">
          <span className="section-tag gold">
            <Sparkles size={13} />
            Medhavi Student Portal
          </span>
          <h3>{mode === 'login' ? 'Sign In to Your Account' : 'Create Student Account'}</h3>
          {reason && <p className="auth-reason">{reason}</p>}
        </div>

        <button
          type="button"
          className="btn-google"
          onClick={handleGoogleSignIn}
          disabled={loading}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.25 2.69 1.28 6.61l3.67 2.85C5.81 6.89 8.65 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"
            />
            <path
              fill="#FBBC05"
              d="M4.95 14.54A7.19 7.19 0 0 1 4.58 12c0-.88.15-1.74.37-2.54L1.28 6.61A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.28 5.39l3.67-2.85z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.35 0-6.19-1.89-7.05-4.46l-3.67 2.85C3.25 21.31 7.31 24 12 24z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="auth-divider">
          <span>OR WITH EMAIL</span>
        </div>

        <form onSubmit={handleEmailSubmit} className="auth-form">
          {mode === 'signup' && (
            <>
              <label>
                <span><User size={14} /> Full Name *</span>
                <input
                  type="text"
                  placeholder="Enter student name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                <span><Phone size={14} /> Mobile Number</span>
                <input
                  type="tel"
                  placeholder="10-digit WhatsApp / mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </>
          )}

          <label>
            <span><Mail size={14} /> Email Address *</span>
            <input
              type="email"
              placeholder="student@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            <span><Lock size={14} /> Password *</span>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-saffron btn-lg btn-submit-full" disabled={loading}>
            {mode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
            <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <>
              New student?{' '}
              <button type="button" onClick={() => { setMode('signup'); setError(''); }}>
                Create free account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button type="button" onClick={() => { setMode('login'); setError(''); }}>
                Sign in here
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
