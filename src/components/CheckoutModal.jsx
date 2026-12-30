import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  X,
  Copy,
  Check,
  QrCode,
  Send,
  Upload,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import { formatRupees } from '../lib/mediaUtils';
import { INSTITUTE_INFO } from '../data/instituteData';

export default function CheckoutModal({
  course,
  user,
  paymentSettings,
  onClose,
  onSubmitted,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [utr, setUtr] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [doneRequest, setDoneRequest] = useState(null);

  const upiId = paymentSettings?.upiId || '9279914292@ybl';
  const payeeName = paymentSettings?.payeeName || 'CK Jha - Medhavi Tutorial';
  const customQrUrl = paymentSettings?.qrImageUrl || '';
  const price = Number(course?.price) || 0;

  useEffect(() => {
    if (!course || customQrUrl) return;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${price}&cu=INR&tn=${encodeURIComponent(course.title)}`;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#050505', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [course, upiId, payeeName, price, customQrUrl]);

  if (!course) return null;

  const copyUpi = () => {
    navigator.clipboard?.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setError('');
    if (!utr.trim() || utr.trim().length < 6) {
      setError('Please enter your 12-digit UTR / UPI Transaction ID.');
      return;
    }
    if (!studentPhone.trim() || studentPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter your 10-digit WhatsApp / mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      let proofUrl = '';
      if (proofFile && user) {
        const cleanName = proofFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const proofRef = ref(storage, `payment-proofs/${user.uid}/${Date.now()}_${cleanName}`);
        await uploadBytes(proofRef, proofFile);
        proofUrl = await getDownloadURL(proofRef);
      }

      const payload = {
        uid: user.uid,
        studentEmail: user.email || '',
        studentName: user.displayName || user.email?.split('@')[0] || 'Student',
        studentPhone: studentPhone.replace(/\D/g, ''),
        courseId: course.id,
        courseTitle: course.title,
        amount: price,
        utr: utr.trim(),
        proofUrl,
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'paymentRequests'), payload);
      setDoneRequest({ id: docRef.id, ...payload });
      if (onSubmitted) onSubmitted(course.id);
    } catch (err) {
      setError(err?.message || 'Failed to submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl = doneRequest
    ? `https://wa.me/91${INSTITUTE_INFO.phone}?text=${encodeURIComponent(
        `*Medhavi Tutorial — Course Payment Proof*\nCourse: ${course.title}\nAmount: ${formatRupees(
          price
        )}\nStudent Name: ${doneRequest.studentName}\nEmail: ${doneRequest.studentEmail}\nPhone: ${
          doneRequest.studentPhone
        }\nUTR / Ref ID: ${doneRequest.utr}\nPlease approve my course access.`
      )}`
    : '';

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card checkout-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lms-modal-close" onClick={onClose} aria-label="Close">
          <X size={19} />
        </button>

        {!doneRequest ? (
          <>
            <div className="checkout-head">
              <span className="section-tag gold">
                <QrCode size={13} /> Zero-Fee UPI Payment
              </span>
              <h3>Pay {formatRupees(price)} for {course.title}</h3>
              <p>Scan QR or pay via PhonePe / GPay / Paytm, then enter your UTR ID below.</p>
            </div>

            <div className="checkout-upi-box">
              <div className="qr-frame">
                {customQrUrl || qrDataUrl ? (
                  <img src={customQrUrl || qrDataUrl} alt="Medhavi Tutorial UPI QR Code" />
                ) : (
                  <span>Generating QR...</span>
                )}
              </div>

              <div className="upi-details">
                <div className="upi-label">Payee Name</div>
                <div className="upi-val">{payeeName}</div>

                <div className="upi-label">Official UPI ID</div>
                <div className="upi-copy-row">
                  <code>{upiId}</code>
                  <button type="button" className="dark-pill-btn" onClick={copyUpi}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {paymentSettings?.instructions && (
                  <p className="upi-note">{paymentSettings.instructions}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmitProof} className="checkout-form">
              <div className="form-row">
                <label>
                  UTR / Transaction ID *
                  <input
                    type="text"
                    placeholder="e.g., 436120981234"
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                  />
                </label>
                <label>
                  Your WhatsApp Number *
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                  />
                </label>
              </div>

              <label className="file-upload-label">
                <span>
                  <Upload size={14} /> Upload Payment Screenshot (Optional)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                />
              </label>

              {error && <div className="form-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-saffron btn-lg btn-submit-full"
                disabled={submitting}
              >
                <Send size={16} />
                <span>{submitting ? 'Submitting Proof...' : 'Submit Payment for Approval'}</span>
              </button>
            </form>
          </>
        ) : (
          <div className="checkout-done-box">
            <div className="done-icon">
              <CheckCircle2 size={36} />
            </div>
            <h3>Payment Proof Submitted!</h3>
            <p>
              Your UTR (<strong>{doneRequest.utr}</strong>) for <strong>{course.title}</strong> is
              now in CK Jha Sir&apos;s approval queue. Once approved, all paid videos will unlock
              automatically on your account.
            </p>
            <div className="done-actions">
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-saffron"
              >
                <MessageSquare size={16} />
                Notify CK Jha Sir on WhatsApp
              </a>
              <button type="button" className="btn btn-dark-outline" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
