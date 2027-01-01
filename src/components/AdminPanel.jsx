import React, { useEffect, useRef, useState } from 'react';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  X,
  Plus,
  Trash2,
  Upload,
  Youtube,
  CheckCircle2,
  XCircle,
  BookOpen,
  Settings,
  Users,
  Video,
  Unlock,
  ExternalLink,
  CalendarClock,
  Pencil,
  Megaphone,
  Image as ImageIcon,
  ClipboardCheck,
} from 'lucide-react';
import { db, storage } from '../lib/firebase';
import {
  ACADEMIC_CLASSES,
  COMPETITIVE_STREAMS,
  COURSE_TRACKS,
} from '../data/instituteData';
import {
  VALIDITY_PRESETS,
  computeExpiryDate,
  extractYouTubeId,
  formatRupees,
  formatShortDate,
  formatValidityLabel,
  getEnrollmentStatus,
} from '../lib/mediaUtils';

export default function AdminPanel({
  isOpen,
  initialTab = 'courses',
  onClose,
  courses,
  freeVideos,
  comingSoonItems = [],
  paymentSettings,
  onRefreshData,
  onApprovalsChanged,
}) {
  const [tab, setTab] = useState(initialTab); // 'courses' | 'free' | 'approvals' | 'upi'
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fileResetKey, setFileResetKey] = useState(0);

  // Course creation state
  const [courseTitle, setCourseTitle] = useState('');
  const [courseTrack, setCourseTrack] = useState('ACADEMIC_HINDI');
  const [courseSubCat, setCourseSubCat] = useState('Class 6');
  const [courseType, setCourseType] = useState('paid'); // 'paid' | 'free'
  const [coursePrice, setCoursePrice] = useState('499');
  const [courseMrp, setCourseMrp] = useState('999');
  const [validityPreset, setValidityPreset] = useState('180');
  const [customValidityDays, setCustomValidityDays] = useState('120');
  const [courseDesc, setCourseDesc] = useState('');
  const [thumbFile, setThumbFile] = useState(null);
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Edit selected course state
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [editingCourse, setEditingCourse] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('0');
  const [editMrp, setEditMrp] = useState('0');
  const [editValidityDays, setEditValidityDays] = useState('180');
  const [savingEdit, setSavingEdit] = useState(false);

  // Lessons manager
  const [lessons, setLessons] = useState([]);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('');
  const [lessonMode, setLessonMode] = useState('paid'); // 'paid' | 'youtube'
  const [lessonYoutubeUrl, setLessonYoutubeUrl] = useState('');
  const [lessonVideoFile, setLessonVideoFile] = useState(null);
  const [lessonNotesFile, setLessonNotesFile] = useState(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadingLesson, setUploadingLesson] = useState(false);
  const lessonUploadTaskRef = useRef(null);
  const lessonUploadCancelledRef = useRef(false);

  // Free YouTube video state
  const [ytTitle, setYtTitle] = useState('');
  const [ytTrack, setYtTrack] = useState('ACADEMIC_HINDI');
  const [ytSubCat, setYtSubCat] = useState('Class 6');
  const [ytSubject, setYtSubject] = useState('Maths / Science');
  const [ytUrl, setYtUrl] = useState('');
  const [ytDesc, setYtDesc] = useState('');
  const [savingYt, setSavingYt] = useState(false);

  // Test Series creation & Question upload state
  const [testTitle, setTestTitle] = useState('');
  const [testTrack, setTestTrack] = useState('ACADEMIC_HINDI');
  const [testSubCat, setTestSubCat] = useState('Class 6');
  const [testType, setTestType] = useState('paid');
  const [testPrice, setTestPrice] = useState('199');
  const [testMrp, setTestMrp] = useState('499');
  const [testValidityPreset, setTestValidityPreset] = useState('180');
  const [testCustomValidityDays, setTestCustomValidityDays] = useState('90');
  const [testDurationMins, setTestDurationMins] = useState('30');
  const [testDesc, setTestDesc] = useState('');
  const [testThumbFile, setTestThumbFile] = useState(null);
  const [creatingTest, setCreatingTest] = useState(false);

  const [selectedTestId, setSelectedTestId] = useState('');
  const [editingTest, setEditingTest] = useState(false);
  const [editTestTitle, setEditTestTitle] = useState('');
  const [editTestPrice, setEditTestPrice] = useState('0');
  const [editTestMrp, setEditTestMrp] = useState('0');
  const [editTestValidityDays, setEditTestValidityDays] = useState('180');
  const [savingTestEdit, setSavingTestEdit] = useState(false);

  const [testQuestions, setTestQuestions] = useState([]);
  const [editingQuestionId, setEditingQuestionId] = useState('');
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState('A');
  const [qExplanation, setQExplanation] = useState('');
  const [savingQ, setSavingQ] = useState(false);
  const [paperPdfFile, setPaperPdfFile] = useState(null);
  const [uploadingPaper, setUploadingPaper] = useState(false);

  // Coming Soon Launch (Poster / Video) state
  const [csTitle, setCsTitle] = useState('');
  const [csBadge, setCsBadge] = useState('COMING SOON');
  const [csTarget, setCsTarget] = useState('Academic & Competition');
  const [csLaunchDate, setCsLaunchDate] = useState('');
  const [csDesc, setCsDesc] = useState('');
  const [csMediaType, setCsMediaType] = useState('poster'); // 'poster' | 'video' | 'youtube'
  const [csPosterFile, setCsPosterFile] = useState(null);
  const [csVideoFile, setCsVideoFile] = useState(null);
  const [csYoutubeUrl, setCsYoutubeUrl] = useState('');
  const [csUploadPct, setCsUploadPct] = useState(0);
  const [savingCs, setSavingCs] = useState(false);
  const csUploadTaskRef = useRef(null);
  const csUploadCancelledRef = useRef(false);

  // Approvals, Enrolled Students & Manual Unlock state
  const [requests, setRequests] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loadingReqs, setLoadingReqs] = useState(false);
  const [manualEmail, setManualEmail] = useState('');
  const [manualCourseId, setManualCourseId] = useState('');

  // UPI Settings state
  const [upiId, setUpiId] = useState(paymentSettings?.upiId || '');
  const [payeeName, setPayeeName] = useState(
    paymentSettings?.payeeName || 'CK Jha - Medhawi Tutorial'
  );
  const [upiNote, setUpiNote] = useState(
    paymentSettings?.instructions ||
      'Pay via PhonePe / GPay / Paytm and upload your payment screenshot with your name.'
  );
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);

  useEffect(() => {
    if (isOpen && initialTab) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const videoCourses = courses.filter((c) => c.contentType !== 'test');
  const testCourses = courses.filter((c) => c.contentType === 'test');

  useEffect(() => {
    if (!selectedCourseId && videoCourses.length > 0) {
      setSelectedCourseId(videoCourses[0].id);
    }
    if (!manualCourseId && courses.length > 0) {
      setManualCourseId(courses[0].id);
    }
  }, [courses, videoCourses, selectedCourseId, manualCourseId]);

  useEffect(() => {
    if (!selectedTestId && testCourses.length > 0) {
      setSelectedTestId(testCourses[0].id);
    }
  }, [testCourses, selectedTestId]);

  useEffect(() => {
    const selectedTest = testCourses.find((c) => c.id === selectedTestId);
    if (selectedTest) {
      setEditTestTitle(selectedTest.title || '');
      setEditTestPrice(String(selectedTest.price ?? 0));
      setEditTestMrp(String(selectedTest.mrp ?? 0));
      setEditTestValidityDays(String(selectedTest.validityDays ?? 0));
    }
  }, [testCourses, selectedTestId]);

  useEffect(() => {
    const selected = courses.find((c) => c.id === selectedCourseId);
    if (selected) {
      setEditTitle(selected.title || '');
      setEditPrice(String(selected.price ?? 0));
      setEditMrp(String(selected.mrp ?? 0));
      setEditValidityDays(String(selected.validityDays ?? 0));
    }
  }, [courses, selectedCourseId]);

  useEffect(() => {
    if (paymentSettings) {
      setUpiId(paymentSettings.upiId || '');
      setPayeeName(paymentSettings.payeeName || 'CK Jha - Medhawi Tutorial');
      setUpiNote(paymentSettings.instructions || '');
    }
  }, [paymentSettings]);

  useEffect(() => {
    return () => {
      if (qrPreview) URL.revokeObjectURL(qrPreview);
    };
  }, [qrPreview]);

  const loadLessonsForCourse = async (cId) => {
    if (!cId) {
      setLessons([]);
      return;
    }
    try {
      const q = query(collection(db, 'courses', cId, 'lessons'), orderBy('order', 'asc'));
      const snap = await getDocs(q);
      setLessons(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      setLessons([]);
    }
  };

  const loadQuestionsForTest = async (tId) => {
    if (!tId) {
      setTestQuestions([]);
      return;
    }
    try {
      const q = query(collection(db, 'courses', tId, 'questions'), orderBy('order', 'asc'));
      const snap = await getDocs(q);
      setTestQuestions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      setTestQuestions([]);
    }
  };

  useEffect(() => {
    if (isOpen && selectedCourseId) {
      loadLessonsForCourse(selectedCourseId);
    }
  }, [isOpen, selectedCourseId]);

  useEffect(() => {
    if (isOpen && selectedTestId) {
      loadQuestionsForTest(selectedTestId);
    }
  }, [isOpen, selectedTestId]);

  const loadApprovalsAndEnrollments = async () => {
    setLoadingReqs(true);
    try {
      const [reqResult, enrResult] = await Promise.allSettled([
        getDocs(collection(db, 'paymentRequests')),
        getDocs(collection(db, 'enrollments')),
      ]);

      if (reqResult.status === 'fulfilled') {
        const list = reqResult.value.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const aPend = a.status === 'pending' ? 0 : 1;
            const bPend = b.status === 'pending' ? 0 : 1;
            if (aPend !== bPend) return aPend - bPend;
            return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
          });
        setRequests(list);
      } else {
        setRequests([]);
        setErrorMsg(
          reqResult.reason?.message || 'Could not load payment requests. Check admin login or rules.'
        );
      }

      if (enrResult.status === 'fulfilled') {
        const eList = enrResult.value.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.approvedAt?.seconds || 0) - (a.approvedAt?.seconds || 0));
        setEnrollments(eList);
      } else {
        setEnrollments([]);
      }
    } finally {
      setLoadingReqs(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadApprovalsAndEnrollments();
    } else {
      if (lessonUploadTaskRef.current) {
        lessonUploadCancelledRef.current = true;
        lessonUploadTaskRef.current.cancel();
        lessonUploadTaskRef.current = null;
      }
      if (csUploadTaskRef.current) {
        csUploadCancelledRef.current = true;
        csUploadTaskRef.current.cancel();
        csUploadTaskRef.current = null;
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const notify = (msg) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const getResolvedValidityDays = () => {
    if (courseType === 'free') return 0;
    if (validityPreset === 'custom') {
      return Math.max(1, Number(customValidityDays) || 30);
    }
    return Math.max(0, Number(validityPreset) || 0);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!courseTitle.trim()) {
      setErrorMsg('Course title is required.');
      return;
    }
    const validityDays = getResolvedValidityDays();
    setCreatingCourse(true);
    try {
      let thumbnailUrl = '';
      if (thumbFile) {
        const clean = thumbFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const tRef = ref(storage, `course-thumbnails/${Date.now()}_${clean}`);
        await uploadBytes(tRef, thumbFile);
        thumbnailUrl = await getDownloadURL(tRef);
      }
      const isFreeCourse = courseType === 'free';
      const trackObj = COURSE_TRACKS.find((t) => t.id === courseTrack);
      const created = await addDoc(collection(db, 'courses'), {
        title: courseTitle.trim(),
        contentType: 'course',
        track: courseTrack,
        subCategory: courseSubCat,
        category: `${trackObj?.shortLabel || courseTrack} • ${courseSubCat}`,
        isFree: isFreeCourse,
        price: isFreeCourse ? 0 : Number(coursePrice) || 0,
        mrp: isFreeCourse ? 0 : Number(courseMrp) || 0,
        validityDays,
        description: courseDesc.trim(),
        thumbnailUrl,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      setCourseTitle('');
      setCourseDesc('');
      setThumbFile(null);
      setFileResetKey((k) => k + 1);
      setSelectedCourseId(created.id);
      notify(
        `Course launched (${formatValidityLabel(validityDays, isFreeCourse)})! Now upload its videos on the right / below.`
      );
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not create course.');
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleSaveCourseEdit = async (e) => {
    e.preventDefault();
    if (!selectedCourseId || !editTitle.trim()) return;
    setSavingEdit(true);
    setErrorMsg('');
    try {
      const priceVal = Math.max(0, Number(editPrice) || 0);
      const mrpVal = Math.max(0, Number(editMrp) || 0);
      const valDays = priceVal === 0 ? 0 : Math.max(0, Number(editValidityDays) || 0);
      await updateDoc(doc(db, 'courses', selectedCourseId), {
        title: editTitle.trim(),
        price: priceVal,
        mrp: mrpVal,
        isFree: priceVal === 0,
        validityDays: valDays,
      });
      setEditingCourse(false);
      notify('Course price & validity updated!');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not update course.');
    } finally {
      setSavingEdit(false);
    }
  };

  const safeDeleteStorageFile = async (pathOrUrl) => {
    if (!pathOrUrl) return;
    try {
      await deleteObject(ref(storage, pathOrUrl));
    } catch {
      // Ignore if already deleted or external URL
    }
  };

  const deleteLessonDocAndMedia = async (courseId, lessonId) => {
    try {
      const mediaRef = doc(db, 'courses', courseId, 'lessons', lessonId, 'private', 'media');
      const mediaSnap = await getDoc(mediaRef);
      if (mediaSnap.exists()) {
        const m = mediaSnap.data();
        await Promise.all([
          safeDeleteStorageFile(m.storagePath),
          safeDeleteStorageFile(m.notesPath),
        ]);
        await deleteDoc(mediaRef);
      }
    } catch {
      // Continue deleting lesson doc
    }
    await deleteDoc(doc(db, 'courses', courseId, 'lessons', lessonId));
  };

  const handleDeleteCourse = async (courseId) => {
    const target = courses.find((c) => c.id === courseId);
    if (
      !window.confirm(
        `Delete "${target?.title || 'this course'}" and all its uploaded videos & notes permanently?`
      )
    ) {
      return;
    }
    setErrorMsg('');
    try {
      const [lSnap, qSnap] = await Promise.all([
        getDocs(collection(db, 'courses', courseId, 'lessons')),
        getDocs(collection(db, 'courses', courseId, 'questions')),
      ]);
      await Promise.all([
        ...lSnap.docs.map((d) => deleteLessonDocAndMedia(courseId, d.id)),
        ...qSnap.docs.map((d) => deleteDoc(doc(db, 'courses', courseId, 'questions', d.id))),
      ]);
      if (target?.thumbnailUrl) {
        await safeDeleteStorageFile(target.thumbnailUrl);
      }
      await deleteDoc(doc(db, 'courses', courseId));
      notify('Deleted permanently along with all uploaded content.');
      if (selectedCourseId === courseId) {
        setSelectedCourseId('');
        setLessons([]);
      }
      if (selectedTestId === courseId) {
        setSelectedTestId('');
        setTestQuestions([]);
      }
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Delete failed.');
    }
  };

  const getResolvedTestValidityDays = () => {
    if (testType === 'free') return 0;
    if (testValidityPreset === 'custom') {
      return Math.max(1, Number(testCustomValidityDays) || 30);
    }
    return Math.max(0, Number(testValidityPreset) || 0);
  };

  const handleCreateTestSeries = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!testTitle.trim()) {
      setErrorMsg('Test Series title is required.');
      return;
    }
    const validityDays = getResolvedTestValidityDays();
    setCreatingTest(true);
    try {
      let thumbnailUrl = '';
      if (testThumbFile) {
        const clean = testThumbFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const tRef = ref(storage, `course-thumbnails/${Date.now()}_${clean}`);
        await uploadBytes(tRef, testThumbFile);
        thumbnailUrl = await getDownloadURL(tRef);
      }
      const isFreeTest = testType === 'free';
      const trackObj = COURSE_TRACKS.find((t) => t.id === testTrack);
      const created = await addDoc(collection(db, 'courses'), {
        title: testTitle.trim(),
        contentType: 'test',
        track: testTrack,
        subCategory: testSubCat,
        category: `${trackObj?.shortLabel || testTrack} • ${testSubCat}`,
        isFree: isFreeTest,
        price: isFreeTest ? 0 : Number(testPrice) || 0,
        mrp: isFreeTest ? 0 : Number(testMrp) || 0,
        validityDays,
        durationMinutes: Math.max(0, Number(testDurationMins) || 0),
        questionCount: 0,
        description: testDesc.trim(),
        thumbnailUrl,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      setTestTitle('');
      setTestDesc('');
      setTestThumbFile(null);
      setFileResetKey((k) => k + 1);
      setSelectedTestId(created.id);
      notify(
        `Test Series launched (${formatValidityLabel(validityDays, isFreeTest)})! Now add test questions on the right / below.`
      );
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not create Test Series.');
    } finally {
      setCreatingTest(false);
    }
  };

  const handleSaveTestEdit = async (e) => {
    e.preventDefault();
    if (!selectedTestId || !editTestTitle.trim()) return;
    setSavingTestEdit(true);
    setErrorMsg('');
    try {
      const priceVal = Math.max(0, Number(editTestPrice) || 0);
      const mrpVal = Math.max(0, Number(editTestMrp) || 0);
      const valDays = priceVal === 0 ? 0 : Math.max(0, Number(editTestValidityDays) || 0);
      await updateDoc(doc(db, 'courses', selectedTestId), {
        title: editTestTitle.trim(),
        price: priceVal,
        mrp: mrpVal,
        isFree: priceVal === 0,
        validityDays: valDays,
      });
      setEditingTest(false);
      notify('Test Series price & validity updated!');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not update Test Series.');
    } finally {
      setSavingTestEdit(false);
    }
  };

  const handleAddTestQuestion = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!selectedTestId) {
      setErrorMsg('Launch or select a Test Series first.');
      return;
    }
    if (!qText.trim() || !qOptA.trim() || !qOptB.trim() || !qOptC.trim() || !qOptD.trim()) {
      setErrorMsg('Please enter Question and all 4 Options (A, B, C, D).');
      return;
    }
    setSavingQ(true);
    try {
      if (editingQuestionId) {
        await updateDoc(doc(db, 'courses', selectedTestId, 'questions', editingQuestionId), {
          questionText: qText.trim(),
          optionA: qOptA.trim(),
          optionB: qOptB.trim(),
          optionC: qOptC.trim(),
          optionD: qOptD.trim(),
          correctOption: qCorrect,
          explanation: qExplanation.trim(),
        });
        setEditingQuestionId('');
        notify('Test question updated!');
      } else {
        await addDoc(collection(db, 'courses', selectedTestId, 'questions'), {
          questionText: qText.trim(),
          optionA: qOptA.trim(),
          optionB: qOptB.trim(),
          optionC: qOptC.trim(),
          optionD: qOptD.trim(),
          correctOption: qCorrect,
          explanation: qExplanation.trim(),
          order: testQuestions.length + 1,
          createdAt: serverTimestamp(),
        });
        const nextCount = testQuestions.length + 1;
        await updateDoc(doc(db, 'courses', selectedTestId), { questionCount: nextCount });
        notify(`Question #${nextCount} added to Test Series!`);
      }
      setQText('');
      setQOptA('');
      setQOptB('');
      setQOptC('');
      setQOptD('');
      setQCorrect('A');
      setQExplanation('');
      await loadQuestionsForTest(selectedTestId);
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not save question.');
    } finally {
      setSavingQ(false);
    }
  };

  const handleStartEditQuestion = (qItem) => {
    setEditingQuestionId(qItem.id);
    setQText(qItem.questionText || '');
    setQOptA(qItem.optionA || '');
    setQOptB(qItem.optionB || '');
    setQOptC(qItem.optionC || '');
    setQOptD(qItem.optionD || '');
    setQCorrect(qItem.correctOption || 'A');
    setQExplanation(qItem.explanation || '');
  };

  const handleCancelEditQuestion = () => {
    setEditingQuestionId('');
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect('A');
    setQExplanation('');
  };

  const handleDeleteTestQuestion = async (qItem) => {
    if (!window.confirm('Delete this question from the test series?')) return;
    try {
      await deleteDoc(doc(db, 'courses', selectedTestId, 'questions', qItem.id));
      const nextCount = Math.max(0, testQuestions.length - 1);
      await updateDoc(doc(db, 'courses', selectedTestId), { questionCount: nextCount });
      await loadQuestionsForTest(selectedTestId);
      if (onRefreshData) await onRefreshData();
      notify('Question deleted.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not delete question.');
    }
  };

  const handleUploadTestPaperPdf = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!selectedTestId || !paperPdfFile) {
      setErrorMsg('Select a Test Series and choose a PDF question paper first.');
      return;
    }
    setUploadingPaper(true);
    try {
      const cleanName = paperPdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const randSlug = Math.random().toString(36).slice(2, 10);
      const storagePath = `test-papers/${selectedTestId}/${Date.now()}_${randSlug}_${cleanName}`;
      const pRef = ref(storage, storagePath);
      await uploadBytes(pRef, paperPdfFile);
      const downloadUrl = await getDownloadURL(pRef);
      await setDoc(
        doc(db, 'courses', selectedTestId, 'lessons', 'paper', 'private', 'media'),
        {
          storagePath,
          notesPath: storagePath,
          downloadUrl,
          notesDownloadUrl: downloadUrl,
          fileName: cleanName,
          updatedAt: serverTimestamp(),
        }
      );
      setPaperPdfFile(null);
      setFileResetKey((k) => k + 1);
      notify('Question Paper PDF uploaded & locked for enrolled students!');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not upload PDF paper.');
    } finally {
      setUploadingPaper(false);
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!selectedCourseId) {
      setErrorMsg('Select a course first.');
      return;
    }
    if (!lessonTitle.trim()) {
      setErrorMsg('Enter lesson title.');
      return;
    }

    const selectedCourseObj = courses.find((c) => c.id === selectedCourseId);
    const lessonIsFree =
      lessonMode === 'youtube' ||
      Boolean(selectedCourseObj?.isFree) ||
      Number(selectedCourseObj?.price) === 0;

    if (lessonMode === 'youtube') {
      if (!extractYouTubeId(lessonYoutubeUrl)) {
        setErrorMsg('Enter a valid YouTube video URL.');
        return;
      }
      setUploadingLesson(true);
      try {
        await addDoc(collection(db, 'courses', selectedCourseId, 'lessons'), {
          title: lessonTitle.trim(),
          duration: lessonDuration.trim(),
          order: lessons.length + 1,
          isFree: true,
          videoType: 'youtube',
          youtubeUrl: lessonYoutubeUrl.trim(),
          createdAt: serverTimestamp(),
        });
        setLessonTitle('');
        setLessonDuration('');
        setLessonYoutubeUrl('');
        await loadLessonsForCourse(selectedCourseId);
        notify('Free YouTube lesson added!');
      } catch (err) {
        setErrorMsg(err?.message || 'Failed to add YouTube lesson.');
      } finally {
        setUploadingLesson(false);
      }
      return;
    }

    if (!lessonVideoFile) {
      setErrorMsg('Select a video file (.mp4 / .mov / .webm) to upload.');
      return;
    }

    setUploadingLesson(true);
    setUploadPct(0);
    lessonUploadCancelledRef.current = false;
    let videoStoragePath = '';
    try {
      const cleanVideoName = lessonVideoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const randSlug = Math.random().toString(36).slice(2, 10);
      const folderPrefix = lessonIsFree ? 'free-videos' : 'paid-videos';
      videoStoragePath = `${folderPrefix}/${selectedCourseId}/${Date.now()}_${randSlug}_${cleanVideoName}`;
      const videoRef = ref(storage, videoStoragePath);

      await new Promise((resolve, reject) => {
        const task = uploadBytesResumable(videoRef, lessonVideoFile);
        lessonUploadTaskRef.current = task;
        task.on(
          'state_changed',
          (snap) => {
            const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
            setUploadPct(pct);
          },
          (err) => {
            lessonUploadTaskRef.current = null;
            reject(err);
          },
          () => {
            lessonUploadTaskRef.current = null;
            resolve();
          }
        );
      });

      if (lessonUploadCancelledRef.current) {
        await safeDeleteStorageFile(videoStoragePath);
        return;
      }

      const downloadUrl = await getDownloadURL(videoRef);

      let notesPath = '';
      let notesDownloadUrl = '';
      if (lessonNotesFile) {
        const cleanNotes = lessonNotesFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        notesPath = `course-notes/${selectedCourseId}/${Date.now()}_${randSlug}_${cleanNotes}`;
        const notesRef = ref(storage, notesPath);
        await uploadBytes(notesRef, lessonNotesFile);
        notesDownloadUrl = await getDownloadURL(notesRef);
      }

      if (lessonUploadCancelledRef.current) {
        await Promise.all([
          safeDeleteStorageFile(videoStoragePath),
          safeDeleteStorageFile(notesPath),
        ]);
        return;
      }

      const lessonRef = await addDoc(collection(db, 'courses', selectedCourseId, 'lessons'), {
        title: lessonTitle.trim(),
        duration: lessonDuration.trim(),
        order: lessons.length + 1,
        isFree: lessonIsFree,
        videoType: 'storage',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'courses', selectedCourseId, 'lessons', lessonRef.id, 'private', 'media'), {
        storagePath: videoStoragePath,
        downloadUrl,
        fileName: cleanVideoName,
        notesPath,
        notesDownloadUrl,
        updatedAt: serverTimestamp(),
      });

      setLessonTitle('');
      setLessonDuration('');
      setLessonVideoFile(null);
      setLessonNotesFile(null);
      setUploadPct(0);
      setFileResetKey((k) => k + 1);
      await loadLessonsForCourse(selectedCourseId);
      notify('Paid video uploaded & locked securely in Firebase Storage!');
    } catch (err) {
      if (err?.code === 'storage/canceled' || lessonUploadCancelledRef.current) {
        await safeDeleteStorageFile(videoStoragePath);
        setLessonVideoFile(null);
        setUploadPct(0);
        setFileResetKey((k) => k + 1);
        notify('Video upload cancelled — not uploaded to server.');
      } else {
        const code = err?.code ? ` (${err.code})` : '';
        setErrorMsg(
          `${err?.message || 'Video upload failed.'}${code} — Make sure you are signed in as ${
            'medhawitutorial@gmail.com'
          } and Firebase Storage is active.`
        );
      }
    } finally {
      lessonUploadTaskRef.current = null;
      setUploadingLesson(false);
    }
  };

  const handleCancelLessonUpload = () => {
    lessonUploadCancelledRef.current = true;
    if (lessonUploadTaskRef.current) {
      lessonUploadTaskRef.current.cancel();
    }
  };

  const handleDeleteLesson = async (lesson) => {
    if (!window.confirm(`Delete lesson "${lesson.title}"?`)) return;
    try {
      await deleteLessonDocAndMedia(selectedCourseId, lesson.id);
      await loadLessonsForCourse(selectedCourseId);
      notify('Lesson and video file deleted.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not delete lesson.');
    }
  };

  const handleAddFreeVideo = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!ytTitle.trim() || !extractYouTubeId(ytUrl)) {
      setErrorMsg('Please enter a video title and valid YouTube link.');
      return;
    }
    setSavingYt(true);
    try {
      const trackObj = COURSE_TRACKS.find((t) => t.id === ytTrack);
      await addDoc(collection(db, 'freeVideos'), {
        title: ytTitle.trim(),
        track: ytTrack,
        subCategory: ytSubCat,
        category: `${trackObj?.shortLabel || ytTrack} • ${ytSubCat}`,
        subject: ytSubject.trim() || ytSubCat,
        youtubeUrl: ytUrl.trim(),
        description: ytDesc.trim(),
        createdAt: serverTimestamp(),
      });
      setYtTitle('');
      setYtUrl('');
      setYtDesc('');
      notify('Free YouTube video published!');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save YouTube video.');
    } finally {
      setSavingYt(false);
    }
  };

  const handleDeleteFreeVideo = async (id) => {
    try {
      await deleteDoc(doc(db, 'freeVideos', id));
      notify('Free video removed.');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Delete failed.');
    }
  };

  const handlePublishComingSoon = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!csTitle.trim()) {
      setErrorMsg('Please enter a title for the Coming Soon launch.');
      return;
    }
    if (csMediaType === 'poster' && !csPosterFile) {
      setErrorMsg('Please select a Launch Poster image to upload.');
      return;
    }
    if (csMediaType === 'video' && !csVideoFile) {
      setErrorMsg('Please select a Coming Soon video file (.mp4 / .mov / .webm).');
      return;
    }
    if (csMediaType === 'youtube' && !extractYouTubeId(csYoutubeUrl)) {
      setErrorMsg('Please enter a valid YouTube promo video link.');
      return;
    }

    setSavingCs(true);
    setCsUploadPct(0);
    csUploadCancelledRef.current = false;
    let uploadedVideoPath = '';
    try {
      let posterUrl = '';
      let videoUrl = '';

      if (csMediaType === 'video' && csVideoFile) {
        const cleanVideo = csVideoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        uploadedVideoPath = `coming-soon/videos/${Date.now()}_${cleanVideo}`;
        const vRef = ref(storage, uploadedVideoPath);
        await new Promise((resolve, reject) => {
          const task = uploadBytesResumable(vRef, csVideoFile);
          csUploadTaskRef.current = task;
          task.on(
            'state_changed',
            (snap) => {
              const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
              setCsUploadPct(pct);
            },
            (err) => {
              csUploadTaskRef.current = null;
              reject(err);
            },
            () => {
              csUploadTaskRef.current = null;
              resolve();
            }
          );
        });
        if (csUploadCancelledRef.current) {
          await safeDeleteStorageFile(uploadedVideoPath);
          return;
        }
        videoUrl = await getDownloadURL(vRef);
      }

      if (csPosterFile) {
        const cleanPoster = csPosterFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const pRef = ref(storage, `coming-soon/posters/${Date.now()}_${cleanPoster}`);
        await uploadBytes(pRef, csPosterFile);
        posterUrl = await getDownloadURL(pRef);
      }

      await addDoc(collection(db, 'comingSoon'), {
        title: csTitle.trim(),
        badge: csBadge.trim() || 'COMING SOON',
        targetLabel: csTarget.trim(),
        launchDate: csLaunchDate.trim(),
        description: csDesc.trim(),
        mediaType: csMediaType,
        posterUrl,
        videoUrl,
        youtubeUrl: csMediaType === 'youtube' ? csYoutubeUrl.trim() : '',
        createdAt: serverTimestamp(),
      });

      setCsTitle('');
      setCsLaunchDate('');
      setCsDesc('');
      setCsPosterFile(null);
      setCsVideoFile(null);
      setCsYoutubeUrl('');
      setCsUploadPct(0);
      setFileResetKey((k) => k + 1);
      notify('Coming Soon launch published to Home Page!');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      if (err?.code === 'storage/canceled' || csUploadCancelledRef.current) {
        await safeDeleteStorageFile(uploadedVideoPath);
        setCsVideoFile(null);
        setCsUploadPct(0);
        setFileResetKey((k) => k + 1);
        notify('Coming Soon video upload cancelled — not uploaded to server.');
      } else {
        setErrorMsg(err?.message || 'Could not publish Coming Soon item.');
      }
    } finally {
      csUploadTaskRef.current = null;
      setSavingCs(false);
    }
  };

  const handleCancelCsUpload = () => {
    csUploadCancelledRef.current = true;
    if (csUploadTaskRef.current) {
      csUploadTaskRef.current.cancel();
    }
  };

  const handleDeleteComingSoon = async (id) => {
    if (!window.confirm('Remove this Coming Soon item from the Home page?')) return;
    try {
      const target = comingSoonItems.find((item) => item.id === id);
      if (target) {
        await Promise.all([
          safeDeleteStorageFile(target.posterUrl),
          safeDeleteStorageFile(target.videoUrl),
        ]);
      }
      await deleteDoc(doc(db, 'comingSoon', id));
      notify('Coming Soon launch removed from Home Page.');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Delete failed.');
    }
  };

  const getCourseValidityDays = (courseId, fallbackDays) => {
    const found = courses.find((c) => c.id === courseId);
    if (found && found.validityDays !== undefined) return Number(found.validityDays) || 0;
    if (fallbackDays !== undefined) return Number(fallbackDays) || 0;
    return 0;
  };

  const handleApproveRequest = async (reqItem) => {
    try {
      const validityDays = getCourseValidityDays(reqItem.courseId, reqItem.validityDays);
      const expiryDate = computeExpiryDate(validityDays);
      const enrollId = `${reqItem.uid}_${reqItem.courseId}`;
      await setDoc(doc(db, 'enrollments', enrollId), {
        uid: reqItem.uid,
        courseId: reqItem.courseId,
        courseTitle: reqItem.courseTitle,
        studentName: reqItem.studentName || '',
        studentEmail: reqItem.studentEmail || '',
        studentPhone: reqItem.studentPhone || '',
        proofUrl: reqItem.proofUrl || '',
        validityDays,
        expiresAt: expiryDate ? Timestamp.fromDate(expiryDate) : null,
        approvedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'paymentRequests', reqItem.id), {
        status: 'approved',
        reviewedAt: serverTimestamp(),
      });
      await loadApprovalsAndEnrollments();
      if (onApprovalsChanged) onApprovalsChanged();
      if (onRefreshData) onRefreshData();
      const validText = expiryDate ? `Valid till ${formatShortDate(expiryDate)}` : 'Lifetime';
      notify(
        `Unlocked "${reqItem.courseTitle}" for ${reqItem.studentName || reqItem.studentEmail} (${validText})!`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Approval failed.');
    }
  };

  const handleRejectRequest = async (reqItem) => {
    try {
      await updateDoc(doc(db, 'paymentRequests', reqItem.id), {
        status: 'rejected',
        reviewedAt: serverTimestamp(),
      });
      await loadApprovalsAndEnrollments();
      if (onApprovalsChanged) onApprovalsChanged();
      notify('Payment request marked rejected.');
    } catch (err) {
      setErrorMsg(err?.message || 'Reject failed.');
    }
  };

  const handleManualUnlock = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const rawEmail = manualEmail.trim();
    if (!rawEmail || !manualCourseId) {
      setErrorMsg('Enter student registered email and select a course.');
      return;
    }
    try {
      const targetEmailLower = rawEmail.toLowerCase();
      let userDoc = null;
      const exactSnap = await getDocs(
        query(collection(db, 'users'), where('email', '==', rawEmail))
      );
      if (!exactSnap.empty) {
        userDoc = exactSnap.docs[0].data();
      } else {
        const allUsersSnap = await getDocs(collection(db, 'users'));
        const matched = allUsersSnap.docs.find(
          (d) => (d.data().email || '').trim().toLowerCase() === targetEmailLower
        );
        if (matched) userDoc = matched.data();
      }
      if (!userDoc) {
        setErrorMsg('No student account found with that email. Ask student to sign in once first.');
        return;
      }
      const targetCourse = courses.find((c) => c.id === manualCourseId);
      const validityDays = getCourseValidityDays(manualCourseId);
      const expiryDate = computeExpiryDate(validityDays);
      const enrollId = `${userDoc.uid}_${manualCourseId}`;
      await setDoc(doc(db, 'enrollments', enrollId), {
        uid: userDoc.uid,
        courseId: manualCourseId,
        courseTitle: targetCourse?.title || 'Course',
        studentName: userDoc.name || '',
        studentEmail: userDoc.email,
        studentPhone: userDoc.phone || '',
        validityDays,
        expiresAt: expiryDate ? Timestamp.fromDate(expiryDate) : null,
        approvedAt: serverTimestamp(),
      });
      setManualEmail('');
      await loadApprovalsAndEnrollments();
      if (onApprovalsChanged) onApprovalsChanged();
      const validText = expiryDate ? `Valid till ${formatShortDate(expiryDate)}` : 'Lifetime';
      notify(`Course unlocked manually for ${userDoc.email} (${validText})!`);
    } catch (err) {
      setErrorMsg(err?.message || 'Manual unlock failed.');
    }
  };

  const handleExtendEnrollment = async (enrollItem, extraDays) => {
    try {
      const status = getEnrollmentStatus(enrollItem);
      const base =
        status.expiresDate && status.expiresDate.getTime() > Date.now()
          ? status.expiresDate
          : new Date();
      const nextDate = computeExpiryDate(extraDays, base);
      await updateDoc(doc(db, 'enrollments', enrollItem.id), {
        expiresAt: Timestamp.fromDate(nextDate),
      });
      await loadApprovalsAndEnrollments();
      notify(`Extended ${enrollItem.studentEmail || enrollItem.studentName} till ${formatShortDate(nextDate)}.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not extend validity.');
    }
  };

  const handleRevokeEnrollment = async (enrollItem) => {
    if (!window.confirm(`Revoke access to "${enrollItem.courseTitle}" for ${enrollItem.studentEmail || enrollItem.studentName}?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'enrollments', enrollItem.id));
      await loadApprovalsAndEnrollments();
      notify('Enrollment revoked and locked.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not revoke access.');
    }
  };

  const handleSaveUpiSettings = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!upiId.trim() && !qrFile && !paymentSettings?.qrImageUrl) {
      setErrorMsg('Please enter an Official UPI ID or attach a Payment QR Code image.');
      return;
    }
    setSavingUpi(true);
    try {
      let qrImageUrl = paymentSettings?.qrImageUrl || '';
      if (qrFile) {
        const clean = qrFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const qRef = ref(storage, `payment-qr/qr_${Date.now()}_${clean}`);
        await uploadBytes(qRef, qrFile);
        qrImageUrl = await getDownloadURL(qRef);
      }
      await setDoc(
        doc(db, 'settings', 'payment'),
        {
          upiId: upiId.trim(),
          payeeName: payeeName.trim(),
          instructions: upiNote.trim(),
          qrImageUrl,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      if (qrPreview) URL.revokeObjectURL(qrPreview);
      setQrPreview('');
      setQrFile(null);
      setFileResetKey((k) => k + 1);
      notify('UPI ID & QR Code settings saved live for students!');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not save UPI settings.');
    } finally {
      setSavingUpi(false);
    }
  };

  const clearCustomQr = async () => {
    try {
      await setDoc(doc(db, 'settings', 'payment'), { qrImageUrl: '' }, { merge: true });
      if (qrPreview) URL.revokeObjectURL(qrPreview);
      setQrPreview('');
      setQrFile(null);
      notify('Removed uploaded QR image.');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not remove QR image.');
    }
  };

  const pendingRequestsCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="lms-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lms-modal-card admin-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lms-modal-close" onClick={onClose} aria-label="Close admin">
          <X size={19} />
        </button>

        <div className="admin-head">
          <div>
            <span className="section-tag gold">CK Jha Sir • Admin Dashboard</span>
            <h3>Manage Courses, Price, Validity &amp; Student Approvals</h3>
          </div>
          <div className="admin-tabs">
            <button
              type="button"
              className={`mock-tab ${tab === 'courses' ? 'active' : ''}`}
              onClick={() => setTab('courses')}
            >
              <BookOpen size={14} /> Courses &amp; Videos
            </button>
            <button
              type="button"
              className={`mock-tab ${tab === 'tests' ? 'active' : ''}`}
              onClick={() => setTab('tests')}
            >
              <ClipboardCheck size={14} /> Test Series
            </button>
            <button
              type="button"
              className={`mock-tab ${tab === 'free' ? 'active' : ''}`}
              onClick={() => setTab('free')}
            >
              <Youtube size={14} /> Free YouTube
            </button>
            <button
              type="button"
              className={`mock-tab ${tab === 'comingsoon' ? 'active' : ''}`}
              onClick={() => setTab('comingsoon')}
            >
              <Megaphone size={14} /> Coming Soon
            </button>
            <button
              type="button"
              className={`mock-tab ${tab === 'approvals' ? 'active' : ''}`}
              onClick={() => setTab('approvals')}
            >
              <Users size={14} /> Approvals{' '}
              {pendingRequestsCount > 0 && (
                <span className="tab-pending-dot">{pendingRequestsCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`mock-tab ${tab === 'upi' ? 'active' : ''}`}
              onClick={() => setTab('upi')}
            >
              <Settings size={14} /> UPI &amp; QR
            </button>
          </div>
        </div>

        <div className="admin-flow-strip">
          <span><strong>Paid Video:</strong> 1) Launch/Select Course → 2) Upload MP4 Video → Auto-locked for buyers</span>
          <span>•</span>
          <span><strong>Free Video:</strong> Use <em>Free YouTube</em> tab</span>
          <span>•</span>
          <span><strong>Approve Payment:</strong> Open <em>Approvals</em> tab → Check screenshot → Click <em>Approve &amp; Unlock</em></span>
        </div>

        {statusMsg && <div className="admin-status-ok">{statusMsg}</div>}
        {errorMsg && <div className="form-error">{errorMsg}</div>}

        {/* TAB 1: COURSES, PRICE, VALIDITY & VIDEO UPLOAD */}
        {tab === 'courses' && (
          <div className="admin-two-col">
            <div className="admin-panel-box">
              <h4><Plus size={16} /> Launch New Course (Price + Validity)</h4>
              <form onSubmit={handleCreateCourse} className="admin-form">
                <label>
                  Course Title *
                  <input
                    type="text"
                    placeholder="e.g., Class 10 Bihar Board Full Batch / SSC CGL Maths"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                  />
                </label>

                <div className="form-row">
                  <label>
                    Course Section
                    <select
                      value={courseTrack}
                      onChange={(e) => {
                        const nextTrack = e.target.value;
                        setCourseTrack(nextTrack);
                        setCourseSubCat(
                          nextTrack === 'COMPETITION' ? 'SSC' : ACADEMIC_CLASSES[0]
                        );
                      }}
                    >
                      {COURSE_TRACKS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {courseTrack === 'COMPETITION' ? 'Exam Stream' : 'Class / Stream'}
                    <select
                      value={courseSubCat}
                      onChange={(e) => setCourseSubCat(e.target.value)}
                    >
                      {(courseTrack === 'COMPETITION'
                        ? COMPETITIVE_STREAMS
                        : ACADEMIC_CLASSES
                      ).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label>
                  Course Type
                  <select
                    value={courseType}
                    onChange={(e) => setCourseType(e.target.value)}
                  >
                    <option value="paid">Paid Course (₹ Price)</option>
                    <option value="free">Free Course (₹0)</option>
                  </select>
                </label>

                {courseType === 'paid' && (
                  <>
                    <div className="form-row">
                      <label>
                        Selling Price (₹) *
                        <input
                          type="number"
                          min="1"
                          value={coursePrice}
                          onChange={(e) => setCoursePrice(e.target.value)}
                        />
                      </label>
                      <label>
                        Original MRP (₹)
                        <input
                          type="number"
                          min="0"
                          value={courseMrp}
                          onChange={(e) => setCourseMrp(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        Course Validity *
                        <select
                          value={validityPreset}
                          onChange={(e) => setValidityPreset(e.target.value)}
                        >
                          {VALIDITY_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {validityPreset === 'custom' && (
                        <label>
                          Custom Days *
                          <input
                            type="number"
                            min="1"
                            placeholder="e.g., 120"
                            value={customValidityDays}
                            onChange={(e) => setCustomValidityDays(e.target.value)}
                          />
                        </label>
                      )}
                    </div>
                  </>
                )}

                <label>
                  Course Thumbnail (Optional)
                  <input
                    key={`thumb-${fileResetKey}`}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
                  />
                </label>

                <label>
                  Description
                  <textarea
                    rows={2}
                    placeholder="Topics covered, notes, exam target..."
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                  />
                </label>

                <button type="submit" className="btn btn-saffron" disabled={creatingCourse}>
                  {creatingCourse ? 'Launching...' : 'Launch & Publish Course'}
                </button>
              </form>

              <div className="admin-list-block">
                <h5>Existing Video Courses ({videoCourses.length})</h5>
                {videoCourses.map((c) => {
                  const isCSelected = selectedCourseId === c.id;
                  const cFree = c.isFree || Number(c.price) === 0;
                  return (
                    <div key={c.id} className="course-admin-item">
                      <div className={`admin-list-row ${isCSelected ? 'selected' : ''}`}>
                        <button
                          type="button"
                          className="row-select-btn"
                          onClick={() => {
                            setSelectedCourseId(c.id);
                            setEditingCourse(false);
                          }}
                        >
                          <strong>{c.title}</strong>
                          <span>
                            {c.category} • {cFree ? 'FREE' : formatRupees(c.price)} •{' '}
                            {formatValidityLabel(c.validityDays, cFree)}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="icon-edit-btn"
                          onClick={() => {
                            setSelectedCourseId(c.id);
                            setEditingCourse((prev) => (isCSelected ? !prev : true));
                          }}
                          title="Edit Price & Validity"
                          aria-label="Edit course"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-danger-btn"
                          onClick={() => handleDeleteCourse(c.id)}
                          aria-label="Delete course"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {isCSelected && editingCourse && (
                        <form onSubmit={handleSaveCourseEdit} className="inline-edit-box">
                          <label>
                            Course Title
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                            />
                          </label>
                          <div className="form-row">
                            <label>
                              Price (₹, 0 = Free)
                              <input
                                type="number"
                                min="0"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                              />
                            </label>
                            <label>
                              MRP (₹)
                              <input
                                type="number"
                                min="0"
                                value={editMrp}
                                onChange={(e) => setEditMrp(e.target.value)}
                              />
                            </label>
                            <label>
                              Validity (Days, 0 = Lifetime)
                              <input
                                type="number"
                                min="0"
                                value={editValidityDays}
                                onChange={(e) => setEditValidityDays(e.target.value)}
                              />
                            </label>
                          </div>
                          <div className="upi-btn-row">
                            <button type="submit" className="btn btn-saffron btn-sm" disabled={savingEdit}>
                              {savingEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-dark-outline btn-sm"
                              onClick={() => setEditingCourse(false)}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Upload Paid Video / Free Preview to Selected Course */}
            <div className="admin-panel-box">
              <h4><Video size={16} /> Upload Videos to Selected Course</h4>
              {videoCourses.length === 0 ? (
                <p className="muted-p">Launch a course on the left first, then upload its video lectures here.</p>
              ) : (
                <>
                  <form onSubmit={handleAddLesson} className="admin-form">
                    <label>
                      Uploading Into Course *
                      <select
                        value={selectedCourseId}
                        onChange={(e) => {
                          setSelectedCourseId(e.target.value);
                          setEditingCourse(false);
                        }}
                      >
                        {videoCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.isFree || Number(c.price) === 0 ? 'FREE' : formatRupees(c.price)})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="lesson-mode-switch">
                      <button
                        type="button"
                        className={`mock-tab ${lessonMode === 'paid' ? 'active' : ''}`}
                        onClick={() => setLessonMode('paid')}
                      >
                        <Upload size={14} /> Paid Video (Firebase)
                      </button>
                      <button
                        type="button"
                        className={`mock-tab ${lessonMode === 'youtube' ? 'active' : ''}`}
                        onClick={() => setLessonMode('youtube')}
                      >
                        <Youtube size={14} /> Free Demo (YouTube)
                      </button>
                    </div>

                    <div className="form-row">
                      <label>
                        Lesson Title *
                        <input
                          type="text"
                          placeholder="e.g., Class 01 - Chapter Basics"
                          value={lessonTitle}
                          onChange={(e) => setLessonTitle(e.target.value)}
                        />
                      </label>
                      <label>
                        Duration (Optional)
                        <input
                          type="text"
                          placeholder="e.g., 42 min"
                          value={lessonDuration}
                          onChange={(e) => setLessonDuration(e.target.value)}
                        />
                      </label>
                    </div>

                    {lessonMode === 'youtube' ? (
                      <label>
                        YouTube Video Link *
                        <input
                          type="url"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={lessonYoutubeUrl}
                          onChange={(e) => setLessonYoutubeUrl(e.target.value)}
                        />
                      </label>
                    ) : (
                      <>
                        <label>
                          Select Paid Video File (.mp4 / .mov / .webm) *
                          <input
                            key={`vid-${fileResetKey}`}
                            type="file"
                            accept="video/*"
                            onChange={(e) => setLessonVideoFile(e.target.files?.[0] || null)}
                          />
                        </label>
                        <label>
                          PDF Class Notes (Optional)
                          <input
                            key={`pdf-${fileResetKey}`}
                            type="file"
                            accept="application/pdf"
                            onChange={(e) => setLessonNotesFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </>
                    )}

                    {uploadingLesson && lessonMode === 'paid' && (
                      <div className="upload-progress-box">
                        <div className="mock-progress-bar">
                          <div
                            className="mock-progress-fill"
                            style={{ width: `${uploadPct}%` }}
                          />
                        </div>
                        <div className="upload-progress-row">
                          <span>Uploading to Firebase Storage: {uploadPct}%</span>
                          <button
                            type="button"
                            className="btn-cancel-upload"
                            onClick={handleCancelLessonUpload}
                          >
                            <XCircle size={14} /> Cancel Upload
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="upi-btn-row">
                      <button type="submit" className="btn btn-saffron" disabled={uploadingLesson}>
                        {uploadingLesson
                          ? `Uploading (${uploadPct}%)...`
                          : lessonMode === 'paid'
                          ? 'Upload Paid Video'
                          : 'Add Free YouTube Preview'}
                      </button>
                      {uploadingLesson && lessonMode === 'paid' && (
                        <button
                          type="button"
                          className="btn btn-dark-outline"
                          onClick={handleCancelLessonUpload}
                        >
                          <XCircle size={15} /> Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="admin-list-block">
                    <h5>Lessons in Course ({lessons.length})</h5>
                    {lessons.map((l, idx) => (
                      <div key={l.id} className="admin-list-row">
                        <div className="row-info">
                          <strong>{idx + 1}. {l.title}</strong>
                          <span>{l.isFree ? 'Free Preview' : 'Paid Locked Video'}</span>
                        </div>
                        <button
                          type="button"
                          className="icon-danger-btn"
                          onClick={() => handleDeleteLesson(l)}
                          aria-label="Delete lesson"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 1B: TEST SERIES & MCQ QUESTIONS UPLOAD */}
        {tab === 'tests' && (
          <div className="admin-two-col">
            <div className="admin-panel-box">
              <h4><Plus size={16} /> Launch New Test Series (Free / Paid)</h4>
              <form onSubmit={handleCreateTestSeries} className="admin-form">
                <label>
                  Test Series Title *
                  <input
                    type="text"
                    placeholder="e.g., Class 10 Science Chapter-wise Test / SSC CGL Mock"
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                  />
                </label>

                <div className="form-row">
                  <label>
                    Section
                    <select
                      value={testTrack}
                      onChange={(e) => {
                        const nextTrack = e.target.value;
                        setTestTrack(nextTrack);
                        setTestSubCat(
                          nextTrack === 'COMPETITION' ? 'SSC' : ACADEMIC_CLASSES[0]
                        );
                      }}
                    >
                      {COURSE_TRACKS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {testTrack === 'COMPETITION' ? 'Exam Stream' : 'Class / Stream'}
                    <select
                      value={testSubCat}
                      onChange={(e) => setTestSubCat(e.target.value)}
                    >
                      {(testTrack === 'COMPETITION'
                        ? COMPETITIVE_STREAMS
                        : ACADEMIC_CLASSES
                      ).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="form-row">
                  <label>
                    Test Series Type
                    <select
                      value={testType}
                      onChange={(e) => setTestType(e.target.value)}
                    >
                      <option value="paid">Paid Test Series (₹ Price)</option>
                      <option value="free">Free Test Series (₹0)</option>
                    </select>
                  </label>
                  <label>
                    Duration (Minutes, 0 = No Timer)
                    <input
                      type="number"
                      min="0"
                      value={testDurationMins}
                      onChange={(e) => setTestDurationMins(e.target.value)}
                    />
                  </label>
                </div>

                {testType === 'paid' && (
                  <>
                    <div className="form-row">
                      <label>
                        Selling Price (₹) *
                        <input
                          type="number"
                          min="1"
                          value={testPrice}
                          onChange={(e) => setTestPrice(e.target.value)}
                        />
                      </label>
                      <label>
                        Original MRP (₹)
                        <input
                          type="number"
                          min="0"
                          value={testMrp}
                          onChange={(e) => setTestMrp(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        Test Series Validity *
                        <select
                          value={testValidityPreset}
                          onChange={(e) => setTestValidityPreset(e.target.value)}
                        >
                          {VALIDITY_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {testValidityPreset === 'custom' && (
                        <label>
                          Custom Days *
                          <input
                            type="number"
                            min="1"
                            value={testCustomValidityDays}
                            onChange={(e) => setTestCustomValidityDays(e.target.value)}
                          />
                        </label>
                      )}
                    </div>
                  </>
                )}

                <label>
                  Cover Image (Optional)
                  <input
                    key={`tthumb-${fileResetKey}`}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setTestThumbFile(e.target.files?.[0] || null)}
                  />
                </label>

                <label>
                  Description (Topics / Pattern)
                  <textarea
                    rows={2}
                    placeholder="Chapters covered, number of sets, solution details..."
                    value={testDesc}
                    onChange={(e) => setTestDesc(e.target.value)}
                  />
                </label>

                <button type="submit" className="btn btn-saffron" disabled={creatingTest}>
                  {creatingTest ? 'Launching...' : 'Launch & Publish Test Series'}
                </button>
              </form>

              <div className="admin-list-block">
                <h5>Existing Test Series ({testCourses.length})</h5>
                {testCourses.map((c) => {
                  const isTSelected = selectedTestId === c.id;
                  const cFree = c.isFree || Number(c.price) === 0;
                  return (
                    <div key={c.id} className="course-admin-item">
                      <div className={`admin-list-row ${isTSelected ? 'selected' : ''}`}>
                        <button
                          type="button"
                          className="row-select-btn"
                          onClick={() => {
                            setSelectedTestId(c.id);
                            setEditingTest(false);
                          }}
                        >
                          <strong>{c.title}</strong>
                          <span>
                            {c.category} • {cFree ? 'FREE' : formatRupees(c.price)} •{' '}
                            {formatValidityLabel(c.validityDays, cFree)} •{' '}
                            {Number(c.questionCount) || 0} Qs
                          </span>
                        </button>
                        <button
                          type="button"
                          className="icon-edit-btn"
                          onClick={() => {
                            setSelectedTestId(c.id);
                            setEditingTest((prev) => (isTSelected ? !prev : true));
                          }}
                          title="Edit Price & Validity"
                          aria-label="Edit test series"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-danger-btn"
                          onClick={() => handleDeleteCourse(c.id)}
                          aria-label="Delete test series"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {isTSelected && editingTest && (
                        <form onSubmit={handleSaveTestEdit} className="inline-edit-box">
                          <label>
                            Test Series Title
                            <input
                              type="text"
                              value={editTestTitle}
                              onChange={(e) => setEditTestTitle(e.target.value)}
                            />
                          </label>
                          <div className="form-row">
                            <label>
                              Price (₹, 0 = Free)
                              <input
                                type="number"
                                min="0"
                                value={editTestPrice}
                                onChange={(e) => setEditTestPrice(e.target.value)}
                              />
                            </label>
                            <label>
                              MRP (₹)
                              <input
                                type="number"
                                min="0"
                                value={editTestMrp}
                                onChange={(e) => setEditTestMrp(e.target.value)}
                              />
                            </label>
                            <label>
                              Validity (Days, 0 = Lifetime)
                              <input
                                type="number"
                                min="0"
                                value={editTestValidityDays}
                                onChange={(e) => setEditTestValidityDays(e.target.value)}
                              />
                            </label>
                          </div>
                          <div className="upi-btn-row">
                            <button
                              type="submit"
                              className="btn btn-saffron btn-sm"
                              disabled={savingTestEdit}
                            >
                              {savingTestEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-dark-outline btn-sm"
                              onClick={() => setEditingTest(false)}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Upload MCQ Test Questions & Question Paper PDF */}
            <div className="admin-panel-box">
              <h4><ClipboardCheck size={16} /> Upload Test Questions &amp; Paper PDF</h4>
              {testCourses.length === 0 ? (
                <p className="muted-p">
                  Launch a Test Series on the left first, then add MCQ questions or a PDF test paper here.
                </p>
              ) : (
                <>
                  <form onSubmit={handleAddTestQuestion} className="admin-form">
                    <label>
                      Adding Questions Into Test Series *
                      <select
                        value={selectedTestId}
                        onChange={(e) => {
                          setSelectedTestId(e.target.value);
                          setEditingTest(false);
                        }}
                      >
                        {testCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.isFree || Number(c.price) === 0 ? 'FREE' : formatRupees(c.price)})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Question Text *
                      <textarea
                        rows={2}
                        placeholder="Write the MCQ question here (Hindi or English)..."
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                      />
                    </label>

                    <div className="form-row">
                      <label>
                        Option A *
                        <input
                          type="text"
                          value={qOptA}
                          onChange={(e) => setQOptA(e.target.value)}
                        />
                      </label>
                      <label>
                        Option B *
                        <input
                          type="text"
                          value={qOptB}
                          onChange={(e) => setQOptB(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        Option C *
                        <input
                          type="text"
                          value={qOptC}
                          onChange={(e) => setQOptC(e.target.value)}
                        />
                      </label>
                      <label>
                        Option D *
                        <input
                          type="text"
                          value={qOptD}
                          onChange={(e) => setQOptD(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        Correct Answer *
                        <select
                          value={qCorrect}
                          onChange={(e) => setQCorrect(e.target.value)}
                        >
                          <option value="A">Option A</option>
                          <option value="B">Option B</option>
                          <option value="C">Option C</option>
                          <option value="D">Option D</option>
                        </select>
                      </label>
                      <label>
                        Solution / Explanation (Shown immediately on answer)
                        <input
                          type="text"
                          placeholder="Short explanation shown immediately when student picks an option"
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="upi-btn-row">
                      <button type="submit" className="btn btn-saffron" disabled={savingQ}>
                        {savingQ
                          ? 'Saving Question...'
                          : editingQuestionId
                          ? 'Update Question'
                          : 'Add Question to Test'}
                      </button>
                      {editingQuestionId && (
                        <button
                          type="button"
                          className="btn btn-dark-outline"
                          onClick={handleCancelEditQuestion}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  <form onSubmit={handleUploadTestPaperPdf} className="admin-form paper-pdf-form">
                    <label>
                      Or Attach Question Paper / Answer PDF (Optional)
                      <input
                        key={`tpdf-${fileResetKey}`}
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => setPaperPdfFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <button
                      type="submit"
                      className="btn btn-dark-outline btn-sm"
                      disabled={uploadingPaper}
                    >
                      {uploadingPaper ? 'Uploading PDF...' : 'Upload Question Paper PDF'}
                    </button>
                  </form>

                  <div className="admin-list-block">
                    <h5>Questions in Test Series ({testQuestions.length})</h5>
                    {testQuestions.map((qItem, idx) => (
                      <div key={qItem.id} className="admin-list-row">
                        <div className="row-info">
                          <strong>
                            Q{idx + 1}. {qItem.questionText}
                          </strong>
                          <span>
                            Ans: {qItem.correctOption} ({qItem[`option${qItem.correctOption}`]})
                            {qItem.explanation ? ` • Sol: ${qItem.explanation}` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="icon-edit-btn"
                          onClick={() => handleStartEditQuestion(qItem)}
                          title="Edit Question & Solution"
                          aria-label="Edit question"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-danger-btn"
                          onClick={() => handleDeleteTestQuestion(qItem)}
                          aria-label="Delete question"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: FREE YOUTUBE VIDEOS */}
        {tab === 'free' && (
          <div className="admin-two-col">
            <div className="admin-panel-box">
              <h4><Youtube size={16} /> Add Free YouTube Video</h4>
              <form onSubmit={handleAddFreeVideo} className="admin-form">
                <label>
                  Video Title *
                  <input
                    type="text"
                    placeholder="e.g., Class 10 Trigonometry Full Chapter"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                  />
                </label>
                <div className="form-row">
                  <label>
                    Section
                    <select
                      value={ytTrack}
                      onChange={(e) => {
                        const nextTrack = e.target.value;
                        setYtTrack(nextTrack);
                        setYtSubCat(
                          nextTrack === 'COMPETITION' ? 'SSC' : ACADEMIC_CLASSES[0]
                        );
                      }}
                    >
                      {COURSE_TRACKS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ytTrack === 'COMPETITION' ? 'Exam Stream' : 'Class / Stream'}
                    <select
                      value={ytSubCat}
                      onChange={(e) => setYtSubCat(e.target.value)}
                    >
                      {(ytTrack === 'COMPETITION'
                        ? COMPETITIVE_STREAMS
                        : ACADEMIC_CLASSES
                      ).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Subject / Topic Label
                  <input
                    type="text"
                    placeholder="e.g., Class 10 Maths / SSC GK"
                    value={ytSubject}
                    onChange={(e) => setYtSubject(e.target.value)}
                  />
                </label>
                <label>
                  YouTube Link *
                  <input
                    type="url"
                    placeholder="https://youtu.be/... or youtube.com/watch?v=..."
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                  />
                </label>
                <label>
                  Short Description (Optional)
                  <textarea
                    rows={2}
                    value={ytDesc}
                    onChange={(e) => setYtDesc(e.target.value)}
                  />
                </label>
                <button type="submit" className="btn btn-saffron" disabled={savingYt}>
                  {savingYt ? 'Publishing...' : 'Publish Free Video'}
                </button>
              </form>
            </div>

            <div className="admin-panel-box">
              <h4>Published Free Videos ({freeVideos.length})</h4>
              <div className="admin-list-block">
                {freeVideos.map((v) => (
                  <div key={v.id} className="admin-list-row">
                    <div className="row-info">
                      <strong>{v.title}</strong>
                      <span>{v.subject}</span>
                    </div>
                    <button
                      type="button"
                      className="icon-danger-btn"
                      onClick={() => handleDeleteFreeVideo(v.id)}
                      aria-label="Delete free video"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2B: COMING SOON LAUNCH POSTERS & PROMO VIDEOS */}
        {tab === 'comingsoon' && (
          <div className="admin-two-col">
            <div className="admin-panel-box">
              <h4><Megaphone size={16} /> Publish Coming Soon Video / Poster (Shows on Home)</h4>
              <form onSubmit={handlePublishComingSoon} className="admin-form">
                <label>
                  Launch Title *
                  <input
                    type="text"
                    placeholder="e.g., Class 10 Mission Board 2027 Batch Starting Soon!"
                    value={csTitle}
                    onChange={(e) => setCsTitle(e.target.value)}
                  />
                </label>

                <div className="form-row">
                  <label>
                    Badge Label
                    <input
                      type="text"
                      placeholder="COMING SOON"
                      value={csBadge}
                      onChange={(e) => setCsBadge(e.target.value)}
                    />
                  </label>
                  <label>
                    Launch Date / Timing
                    <input
                      type="text"
                      placeholder="e.g., Launching 10 Jan • 4 PM"
                      value={csLaunchDate}
                      onChange={(e) => setCsLaunchDate(e.target.value)}
                    />
                  </label>
                </div>

                <label>
                  Target Class / Exam
                  <input
                    type="text"
                    placeholder="e.g., Academic (Hindi Medium) • Class 10 / SSC"
                    value={csTarget}
                    onChange={(e) => setCsTarget(e.target.value)}
                  />
                </label>

                <div className="lesson-mode-switch">
                  <button
                    type="button"
                    className={`mock-tab ${csMediaType === 'poster' ? 'active' : ''}`}
                    onClick={() => setCsMediaType('poster')}
                  >
                    <ImageIcon size={14} /> Launch Poster
                  </button>
                  <button
                    type="button"
                    className={`mock-tab ${csMediaType === 'video' ? 'active' : ''}`}
                    onClick={() => setCsMediaType('video')}
                  >
                    <Upload size={14} /> Upload Promo Video
                  </button>
                  <button
                    type="button"
                    className={`mock-tab ${csMediaType === 'youtube' ? 'active' : ''}`}
                    onClick={() => setCsMediaType('youtube')}
                  >
                    <Youtube size={14} /> YouTube Promo
                  </button>
                </div>

                {csMediaType === 'poster' && (
                  <label>
                    Upload Launch Poster Image (JPG / PNG / WebP) *
                    <input
                      key={`cs-poster-${fileResetKey}`}
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCsPosterFile(e.target.files?.[0] || null)}
                    />
                  </label>
                )}

                {csMediaType === 'video' && (
                  <>
                    <label>
                      Upload Coming Soon Video (.mp4 / .mov / .webm) *
                      <input
                        key={`cs-vid-${fileResetKey}`}
                        type="file"
                        accept="video/*"
                        onChange={(e) => setCsVideoFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <label>
                      Video Cover Poster (Optional thumbnail image)
                      <input
                        key={`cs-vposter-${fileResetKey}`}
                        type="file"
                        accept="image/*"
                        onChange={(e) => setCsPosterFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </>
                )}

                {csMediaType === 'youtube' && (
                  <label>
                    YouTube Promo / Trailer Video Link *
                    <input
                      type="url"
                      placeholder="https://youtu.be/... or youtube.com/watch?v=..."
                      value={csYoutubeUrl}
                      onChange={(e) => setCsYoutubeUrl(e.target.value)}
                    />
                  </label>
                )}

                {savingCs && csMediaType === 'video' && (
                  <div className="upload-progress-box">
                    <div className="mock-progress-bar">
                      <div className="mock-progress-fill" style={{ width: `${csUploadPct}%` }} />
                    </div>
                    <div className="upload-progress-row">
                      <span>Uploading Coming Soon video: {csUploadPct}%</span>
                      <button
                        type="button"
                        className="btn-cancel-upload"
                        onClick={handleCancelCsUpload}
                      >
                        <XCircle size={14} /> Cancel Upload
                      </button>
                    </div>
                  </div>
                )}

                <label>
                  Short Announcement Details (Optional)
                  <textarea
                    rows={2}
                    placeholder="Highlights, early-bird offer, subjects covered..."
                    value={csDesc}
                    onChange={(e) => setCsDesc(e.target.value)}
                  />
                </label>

                <div className="upi-btn-row">
                  <button type="submit" className="btn btn-saffron" disabled={savingCs}>
                    {savingCs
                      ? csMediaType === 'video'
                        ? `Uploading (${csUploadPct}%)...`
                        : 'Publishing to Home Page...'
                      : 'Publish to Home Page'}
                  </button>
                  {savingCs && csMediaType === 'video' && (
                    <button
                      type="button"
                      className="btn btn-dark-outline"
                      onClick={handleCancelCsUpload}
                    >
                      <XCircle size={15} /> Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-panel-box">
              <h4>Published on Home Page ({comingSoonItems.length})</h4>
              <div className="admin-list-block">
                {comingSoonItems.length === 0 ? (
                  <p className="muted-p">
                    No Coming Soon videos or posters published yet. Publish one on the left and it
                    will immediately appear on the Home page.
                  </p>
                ) : (
                  comingSoonItems.map((item) => (
                    <div key={item.id} className="admin-list-row">
                      <div className="row-info">
                        <strong>{item.title}</strong>
                        <span>
                          {item.badge || 'COMING SOON'} •{' '}
                          {item.mediaType === 'video'
                            ? 'Uploaded Video'
                            : item.mediaType === 'youtube'
                            ? 'YouTube Promo'
                            : 'Launch Poster'}
                          {item.launchDate ? ` • ${item.launchDate}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-danger-btn"
                        onClick={() => handleDeleteComingSoon(item.id)}
                        aria-label="Delete coming soon item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PAYMENT APPROVALS & ENROLLED STUDENTS VALIDITY */}
        {tab === 'approvals' && (
          <div className="admin-approvals-wrap">
            <div className="admin-panel-box">
              <h4><Unlock size={16} /> Manual Unlock (Cash / Direct Offline Payment)</h4>
              <form onSubmit={handleManualUnlock} className="manual-unlock-row">
                <input
                  type="email"
                  placeholder="Student registered email (e.g., rahul@gmail.com)"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                />
                <select
                  value={manualCourseId}
                  onChange={(e) => setManualCourseId(e.target.value)}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({formatRupees(c.price)} • {formatValidityLabel(c.validityDays, c.isFree)})
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-saffron btn-sm">
                  Unlock Course
                </button>
              </form>
            </div>

            <div className="admin-panel-box">
              <div className="approvals-header">
                <h4>Student Payment Screenshot Requests ({requests.length})</h4>
                <button type="button" className="dark-pill-btn" onClick={loadApprovalsAndEnrollments}>
                  Refresh
                </button>
              </div>

              {loadingReqs ? (
                <p className="muted-p">Loading payment requests...</p>
              ) : requests.length === 0 ? (
                <p className="muted-p">No UPI payment requests submitted yet.</p>
              ) : (
                <div className="approvals-list">
                  {requests.map((r) => (
                    <div key={r.id} className="approval-card">
                      <div className="approval-info">
                        <div className="approval-top-row">
                          <strong>{r.courseTitle}</strong>
                          <span className={`req-status ${r.status}`}>{r.status}</span>
                        </div>
                        <div className="approval-meta">
                          <span>Name: <strong>{r.studentName}</strong></span>
                          <span>Email: {r.studentEmail}</span>
                          {r.studentPhone && (
                            <span>Phone: <strong>{r.studentPhone}</strong></span>
                          )}
                          <span>Amount: <strong>{formatRupees(r.amount)}</strong></span>
                          <span>
                            Validity:{' '}
                            <strong>{formatValidityLabel(getCourseValidityDays(r.courseId, r.validityDays))}</strong>
                          </span>
                        </div>
                        {r.proofUrl && (
                          <a
                            href={r.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="approval-proof-thumb"
                          >
                            <img src={r.proofUrl} alt={`Payment proof by ${r.studentName}`} />
                            <span>
                              <ExternalLink size={13} /> Open Full Screenshot
                            </span>
                          </a>
                        )}
                      </div>

                      {r.status === 'pending' && (
                        <div className="approval-actions">
                          <button
                            type="button"
                            className="btn btn-saffron btn-sm"
                            onClick={() => handleApproveRequest(r)}
                          >
                            <CheckCircle2 size={15} /> Approve &amp; Unlock
                          </button>
                          <button
                            type="button"
                            className="btn btn-dark-outline btn-sm"
                            onClick={() => handleRejectRequest(r)}
                          >
                            <XCircle size={15} /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-panel-box">
              <div className="approvals-header">
                <h4><CalendarClock size={16} /> Enrolled Students &amp; Validity ({enrollments.length})</h4>
              </div>
              {enrollments.length === 0 ? (
                <p className="muted-p">No active student enrollments yet.</p>
              ) : (
                <div className="approvals-list">
                  {enrollments.map((enr) => {
                    const st = getEnrollmentStatus(enr);
                    return (
                      <div key={enr.id} className="approval-card">
                        <div className="approval-info">
                          <div className="approval-top-row">
                            <strong>{enr.courseTitle}</strong>
                            <span
                              className={`req-status ${
                                st.expired ? 'rejected' : 'approved'
                              }`}
                            >
                              {st.expired
                                ? `Expired (${formatShortDate(st.expiresDate)})`
                                : st.expiresDate
                                ? `${st.daysLeft}d left • Till ${formatShortDate(st.expiresDate)}`
                                : 'Lifetime'}
                            </span>
                          </div>
                          <div className="approval-meta">
                            <span>Student: <strong>{enr.studentName || enr.studentEmail}</strong></span>
                            {enr.studentEmail && <span>{enr.studentEmail}</span>}
                            {enr.studentPhone && <span>Phone: {enr.studentPhone}</span>}
                          </div>
                        </div>
                        <div className="approval-actions">
                          <button
                            type="button"
                            className="btn btn-dark-outline btn-sm"
                            onClick={() => handleExtendEnrollment(enr, 30)}
                          >
                            +30 Days
                          </button>
                          <button
                            type="button"
                            className="icon-danger-btn"
                            onClick={() => handleRevokeEnrollment(enr)}
                            title="Revoke student access"
                            aria-label="Revoke student access"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: UPI & QR SETTINGS */}
        {tab === 'upi' && (
          <div className="admin-two-col">
            <div className="admin-panel-box">
              <h4><Settings size={16} /> Set Admin UPI ID &amp; Attach QR Code</h4>
              <form onSubmit={handleSaveUpiSettings} className="admin-form">
                <div className="form-row">
                  <label>
                    Official UPI ID (e.g., yourname@okicici)
                    <input
                      type="text"
                      placeholder="Enter your UPI ID (optional if QR uploaded)"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                  </label>
                  <label>
                    Payee Display Name *
                    <input
                      type="text"
                      placeholder="e.g., CK Jha - Medhawi Tutorial"
                      value={payeeName}
                      onChange={(e) => setPayeeName(e.target.value)}
                    />
                  </label>
                </div>
                <label>
                  Attach Payment QR Code Image (PhonePe / GPay / Paytm / Bank QR)
                  <input
                    key={`qr-${fileResetKey}`}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (qrPreview) URL.revokeObjectURL(qrPreview);
                      setQrFile(f);
                      setQrPreview(f ? URL.createObjectURL(f) : '');
                    }}
                  />
                </label>
                <label>
                  Payment Instructions for Students
                  <textarea
                    rows={2}
                    placeholder="Pay and upload screenshot with your name..."
                    value={upiNote}
                    onChange={(e) => setUpiNote(e.target.value)}
                  />
                </label>

                <div className="upi-btn-row">
                  <button type="submit" className="btn btn-saffron" disabled={savingUpi}>
                    {savingUpi ? 'Saving UPI & QR...' : 'Save UPI & QR Settings'}
                  </button>
                  {paymentSettings?.qrImageUrl && (
                    <button type="button" className="btn btn-dark-outline" onClick={clearCustomQr}>
                      Remove Attached QR
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-panel-box">
              <h4>Live Student Payment Preview</h4>
              {!upiId.trim() && !paymentSettings?.qrImageUrl && !qrPreview ? (
                <p className="muted-p">
                  No UPI ID or QR Code saved yet. Enter your UPI ID and/or attach your PhonePe /
                  GPay QR Code image on the left so students can make payments.
                </p>
              ) : (
                <div className="admin-qr-preview-box">
                  {(qrPreview || paymentSettings?.qrImageUrl) ? (
                    <div className="qr-frame admin-qr-frame">
                      <img
                        src={qrPreview || paymentSettings.qrImageUrl}
                        alt="Attached Payment QR Code"
                      />
                    </div>
                  ) : (
                    <p className="muted-p">
                      No custom QR attached — students will see an auto-generated dynamic QR from your UPI ID.
                    </p>
                  )}
                  <div className="admin-qr-meta">
                    <div><strong>Payee:</strong> {payeeName || 'Not set'}</div>
                    <div><strong>UPI ID:</strong> {upiId.trim() || 'Not set (QR image only)'}</div>
                    <div>
                      <strong>Status:</strong>{' '}
                      {qrPreview
                        ? 'Preview ready — click "Save UPI & QR Settings" to publish'
                        : 'Live on Checkout'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
