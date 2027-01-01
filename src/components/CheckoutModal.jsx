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
  Image as ImageIcon,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import { formatRupees, formatValidityLabel } from '../lib/mediaUtils';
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
  const [studentName, setStudentName] = useState(
    user?.displayName || user?.email?.split('@')[0] || ''
  );
  const [studentPhone, setStudentPhone] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [doneRequest, setDoneRequest] = useState(null);

  const upiId = (paymentSettings?.upiId || '').trim();
  const payeeName = (paymentSettings?.payeeName || 'CK Jha - Medhawi Tutorial').trim();
  const customQrUrl = (paymentSettings?.qrImageUrl || '').trim();
  const isPaymentConfigured = Boolean(upiId || customQrUrl);
  const price = Number(course?.price) || 0;
  const validityLabel = formatValidityLabel(course?.validityDays, false);

  useEffect(() => {
    const fallbackName = user?.displayName || user?.email?.split('@')[0] || '';
    if (fallbackName && !studentName) {
      setStudentName(fallbackName);
    }
  }, [user, studentName]);

  useEffect(() => {
    if (!course || customQrUrl || !upiId) {
      setQrDataUrl('');
      return;
    }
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

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  if (!course) return null;

  const copyUpi = () => {
    navigator.clipboard?.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(file);
    setProofPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setError('');
    if (!proofFile) {
      setError('Please attach your payment screenshot before submitting.');
      return;
    }

    const finalName =
      studentName.trim() || user?.displayName || user?.email?.split('@')[0] || 'Student';
    const finalPhone = studentPhone.replace(/\D/g, '');

    setSubmitting(true);
    try {
      const cleanName = proofFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const proofRef = ref(storage, `payment-proofs/${user.uid}/${Date.now()}_${cleanName}`);
      await uploadBytes(proofRef, proofFile);
      const proofUrl = await getDownloadURL(proofRef);

      const payload = {
        uid: user.uid,
        studentEmail: user.email || '',
        studentName: finalName,
        studentPhone: finalPhone,
        courseId: course.id,
        courseTitle: course.title,
        amount: price,
        validityDays: Number(course.validityDays) || 0,
        proofUrl,
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'paymentRequests'), payload);
      setDoneRequest({ id: docRef.id, ...payload });
      if (onSubmitted) onSubmitted(course.id);
    } catch (err) {
      setError(
        err?.message ||
          'Failed to upload payment screenshot. Please ensure Firebase Storage is enabled.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl = doneRequest
    ? `https://wa.me/91${INSTITUTE_INFO.phone}?text=${encodeURIComponent(
        [
          `*Medhawi Tutorial — Course Payment Submitted*`,
          `Course: ${course.title}`,
          `Amount: ${formatRupees(price)} (${validityLabel})`,
          `Student Name: ${doneRequest.studentName}`,
          `Email: ${doneRequest.studentEmail}`,
          doneRequest.studentPhone ? `Phone: ${doneRequest.studentPhone}` : null,
          `Payment screenshot uploaded on website. Please approve my course access.`,
        ]
          .filter(Boolean)
          .join('\n')
      )}`
    : '';

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card checkout-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lms-modal-close" onClick={onClose} aria-label="Close">
          <X size={19} />
        </button>

        {!isPaymentConfigured ? (
          <div className="checkout-done-box">
            <div className="done-icon">
              <QrCode size={36} />
            </div>
            <h3>Online Payment Setup Pending</h3>
            <p>
              CK Jha Sir has not set the UPI ID or QR Code in the Admin Dashboard yet. Please check
              back shortly or message directly on WhatsApp to enroll in{' '}
              <strong>{course.title}</strong> ({formatRupees(price)}).
            </p>
            <div className="done-actions">
              <a
                href={INSTITUTE_INFO.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="btn btn-saffron"
              >
                <MessageSquare size={16} />
                Contact on WhatsApp ({INSTITUTE_INFO.phone})
              </a>
              <button type="button" className="btn btn-dark-outline" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : !doneRequest ? (
          <>
            <div className="checkout-head">
              <span className="section-tag gold">
                <QrCode size={13} /> Zero-Fee UPI Payment • {validityLabel}
              </span>
              <h3>Pay {formatRupees(price)} for {course.title}</h3>
              <p>
                Scan the QR or pay via PhonePe / GPay / Paytm, then attach your payment screenshot
                below and submit — no UTR or transaction ID needed.
              </p>
            </div>

            <div className="checkout-upi-box">
              <div className="qr-frame">
                {customQrUrl || qrDataUrl ? (
                  <img src={customQrUrl || qrDataUrl} alt="Medhawi Tutorial UPI QR Code" />
                ) : (
                  <span>Generating QR...</span>
                )}
              </div>

              <div className="upi-details">
                <div className="upi-label">Payee Name</div>
                <div className="upi-val">{payeeName}</div>

                {upiId && (
                  <>
                    <div className="upi-label">Official UPI ID</div>
                    <div className="upi-copy-row">
                      <code>{upiId}</code>
                      <button type="button" className="dark-pill-btn" onClick={copyUpi}>
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </>
                )}

                {paymentSettings?.instructions && (
                  <p className="upi-note">{paymentSettings.instructions}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmitProof} className="checkout-form">
              <label className="screenshot-dropzone">
                <div className="dropzone-header">
                  <Upload size={16} />
                  <span>
                    {proofFile
                      ? `Selected: ${proofFile.name}`
                      : 'Attach Payment Screenshot * (Tap to Upload)'}
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden-file-input"
                />
                {proofPreview ? (
                  <div className="proof-preview-wrap">
                    <img src={proofPreview} alt="Payment screenshot preview" />
                  </div>
                ) : (
                  <div className="dropzone-hint">
                    <ImageIcon size={20} />
                    <span>Only attach your payment screenshot (JPG / PNG) — no UTR required</span>
                  </div>
                )}
              </label>

              <div className="form-row">
                <label>
                  Your Name (Auto-filled)
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                  />
                </label>
                <label>
                  Mobile / WhatsApp (Optional)
                  <input
                    type="tel"
                    placeholder="Optional 10-digit number"
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                  />
                </label>
              </div>

              {error && <div className="form-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-saffron btn-lg btn-submit-full"
                disabled={submitting}
              >
                <Send size={16} />
                <span>{submitting ? 'Uploading Screenshot...' : 'Submit Payment Screenshot'}</span>
              </button>
            </form>
          </>
        ) : (
          <div className="checkout-done-box">
            <div className="done-icon">
              <CheckCircle2 size={36} />
            </div>
            <h3>Payment Screenshot Sent to Admin!</h3>
            <p>
              Thank you, <strong>{doneRequest.studentName}</strong>! Your payment screenshot for{' '}
              <strong>{course.title}</strong> ({validityLabel}) has been sent to CK Jha Sir. Once
              approved, your paid course videos will unlock automatically.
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
