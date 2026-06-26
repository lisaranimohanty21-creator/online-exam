import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  ShieldAlert, Clock, Flag, ChevronLeft, ChevronRight, CheckCircle, 
  HelpCircle, AlertOctagon, Maximize, Play, CheckSquare, Square
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ExamTaker() {
  const { testid } = useParams();
  const navigate = useNavigate();

  // Core Exam States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answersheet, setAnswersheet] = useState(null);

  // Exam Progress States
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [flagged, setFlagged] = useState([]); // Array of booleans matching questions length
  const [visited, setVisited] = useState([]); // Array of booleans

  // Anti-Cheating & Settings
  const [warningsCount, setWarningsCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [showStartOverlay, setShowStartOverlay] = useState(true);
  const [testCompleted, setTestCompleted] = useState(false);

  // Timer
  const [timeLeft, setTimeLeft] = useState(0); // seconds

  // Fetch Test & Initial Start
  const startExamFlow = async () => {
    try {
      // 1. Check if test registration exists and trigger startTest
      const startRes = await axios.post('/api/v1/user/startTest', { testid });
      if (!startRes.data.success) {
        setError(startRes.data.message || 'Unable to start examination');
        setLoading(false);
        return;
      }

      const returnedSheet = startRes.data.answersheet;
      const returnedQuestionsList = startRes.data.questions; // array of question IDs

      // 2. Fetch full question objects
      // Check if startTime is already populated to see if it is a resumed attempt
      const shouldAddStartTime = !returnedSheet.startTime;
      
      const qRes = await axios.post('/api/v1/user/getQuenStarttime', {
        answersheetid: returnedSheet._id,
        addStartTime: shouldAddStartTime,
        questionid: returnedQuestionsList
      });

      if (!qRes.data.success) {
        setError(qRes.data.message || 'Unable to load examination questions');
        setLoading(false);
        return;
      }

      setTest({
        title: startRes.data.testTitle || 'Active Examination',
        duration: returnedSheet.duration || 3600,
        maxmarks: startRes.data.testMaxMarks || 100,
      });

      setAnswersheet(returnedSheet);
      setQuestions(qRes.data.questions);

      const qLength = qRes.data.questions.length;
      
      // Initialize states or load from answersheet if resuming
      const loadedAnswers = returnedSheet.answers || new Array(qLength).fill('');
      setAnswers(loadedAnswers);
      setFlagged(new Array(qLength).fill(false));
      
      const initialVisited = new Array(qLength).fill(false);
      initialVisited[0] = true;
      setVisited(initialVisited);

      // Set warnings count from database
      setWarningsCount(returnedSheet.warningsCount || 0);

      // Compute time left
      const startTimestamp = new Date(qRes.data.startTime).getTime();
      const durationSeconds = startRes.data.duration || 3600; // in seconds
      const elapsedSeconds = Math.floor((Date.now() - startTimestamp) / 1000);
      const remaining = durationSeconds - elapsedSeconds;
      
      setTimeLeft(remaining > 0 ? remaining : 0);
      
      setLoading(false);
    } catch (err) {
      setError('Failed to contact examination server');
      setLoading(false);
    }
  };

  // Anti-cheating trigger: log tab switch/blur
  const triggerTabSwitchWarning = async () => {
    if (showStartOverlay || testCompleted) return;
    
    try {
      const res = await axios.post('/api/v1/extended/exam/warn', {
        answersheetid: answersheet._id
      });
      if (res.data.success) {
        const count = res.data.warningsCount;
        setWarningsCount(count);
        setShowWarningModal(true);
        if (count >= 5) {
          // Auto submit
          handleSubmitExam(true);
        }
      }
    } catch (e) {
      console.log('Error logging warning:', e);
    }
  };

  // Listeners for Anti-cheating
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerTabSwitchWarning();
      }
    };

    const handleWindowBlur = () => {
      triggerTabSwitchWarning();
    };

    const handleFullscreenChange = () => {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (!fs && !showStartOverlay && !testCompleted) {
        triggerTabSwitchWarning();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [answersheet, showStartOverlay, testCompleted]);

  // Countdown timer effect
  useEffect(() => {
    if (showStartOverlay || testCompleted || timeLeft <= 0) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam(true); // Auto submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, showStartOverlay, testCompleted]);

  const enterFullscreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
          setShowStartOverlay(false);
          startExamFlow();
        })
        .catch(() => {
          // Browser blocked or denied, start anyway but show warning
          setShowStartOverlay(false);
          startExamFlow();
        });
    } else {
      setShowStartOverlay(false);
      startExamFlow();
    }
  };

  // Save current progress to backend
  const handleSaveProgress = async (updatedAnswers) => {
    if (!answersheet) return;
    try {
      await axios.post('/api/v1/user/saveAnswer', {
        answersheetid: answersheet._id,
        answers: updatedAnswers
      });
    } catch (e) {
      console.log('Autosave failed:', e);
    }
  };

  const handleSelectOption = (optionVal) => {
    const updated = [...answers];
    const currentQuestion = questions[currentIdx];

    if (currentQuestion.type === 'MSQ') {
      // Multiple Select: toggle checkmark
      let selectedList = updated[currentIdx] ? updated[currentIdx].split(',').map(x => x.trim()).filter(Boolean) : [];
      if (selectedList.includes(optionVal)) {
        selectedList = selectedList.filter(x => x !== optionVal);
      } else {
        selectedList.push(optionVal);
      }
      updated[currentIdx] = selectedList.join(', ');
    } else {
      // MCQ, TF, FIB, SA: standard update
      updated[currentIdx] = optionVal;
    }

    setAnswers(updated);
    handleSaveProgress(updated);
  };

  const handleTextAnswerChange = (e) => {
    const updated = [...answers];
    updated[currentIdx] = e.target.value;
    setAnswers(updated);
    handleSaveProgress(updated);
  };

  const handleToggleFlag = () => {
    const updated = [...flagged];
    updated[currentIdx] = !updated[currentIdx];
    setFlagged(updated);
  };

  const handleNavigateQuestion = (index) => {
    setCurrentIdx(index);
    const updatedVisited = [...visited];
    updatedVisited[index] = true;
    setVisited(updatedVisited);
  };

  const handleSubmitExam = async (force = false) => {
    if (!force) {
      const confirmSubmit = window.confirm("Are you sure you want to submit your exam sheet? You cannot modify answers after submission.");
      if (!confirmSubmit) return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/v1/user/endTest', {
        answersheetid: answersheet._id,
        answers: answers
      });

      if (res.data.success) {
        setTestCompleted(true);
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        // Exit fullscreen if active
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } else {
        alert(res.data.message || 'Submission error');
      }
    } catch (e) {
      alert('Error connecting to submit');
    } finally {
      setLoading(false);
    }
  };

  // Helper format time
  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Helper option status for styling
  const isOptionChecked = (optionVal) => {
    const studentAns = answers[currentIdx] || '';
    if (questions[currentIdx]?.type === 'MSQ') {
      return studentAns.split(',').map(x => x.trim()).includes(optionVal);
    }
    return studentAns === optionVal;
  };

  if (showStartOverlay) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-4">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-xl w-full bg-slate-800 border border-slate-700 rounded-3xl p-8 shadow-2xl space-y-6 text-center"
        >
          <ShieldAlert className="w-16 h-16 text-yellow-500 mx-auto animate-pulse" />
          <h2 className="text-2xl font-bold">Secure Exam Lockdown Required</h2>
          <div className="text-left space-y-3 text-xs text-slate-350 bg-slate-900/50 p-5 rounded-2xl border border-slate-700/50 leading-relaxed font-light">
            <p className="font-semibold text-white">Please follow these security guidelines:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>The exam must be taken in <span className="font-bold text-white">Full Screen Mode</span>.</li>
              <li>Exiting full screen will trigger a warning.</li>
              <li>Switching browser tabs or opening other applications will be flagged.</li>
              <li>Exceeding <span className="font-bold text-red-400">5 warnings</span> results in automatic exam submission.</li>
            </ul>
          </div>

          <button
            onClick={enterFullscreen}
            className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-650 hover:from-brand-700 hover:to-indigo-750 text-white font-semibold rounded-2xl flex items-center justify-center gap-2 shadow-lg"
          >
            <Play className="w-4 h-4" /> Enter Lock Screen & Start Test
          </button>
        </motion.div>
      </div>
    );
  }

  if (testCompleted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white dark:bg-slate-900 border rounded-3xl p-8 shadow-xl text-center space-y-6"
        >
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
          <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white">Exam Sheet Submitted</h2>
          <p className="text-slate-500 dark:text-slate-400 font-light text-sm leading-relaxed">
            Your answers have been securely logged and processed. You can close this tab and check the results on your main dashboard calendar when results are published.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
          >
            Return to Dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <RefreshCw className="w-10 h-10 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4">
          <AlertOctagon className="w-12 h-12 text-red-500 mx-auto" />
          <h3 className="text-xl font-bold">Access Terminated</h3>
          <p className="text-slate-400 text-xs">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="px-5 py-2.5 bg-slate-800 text-white rounded-xl text-xs">
            Return Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQue = questions[currentIdx];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-250 select-none">
      
      {/* Warnings Alert Overlay */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-red-900/40 p-8 rounded-3xl text-center space-y-4 shadow-2xl">
            <ShieldAlert className="w-14 h-14 text-red-500 mx-auto animate-bounce" />
            <h3 className="text-lg font-bold text-white">Security Violation Warning</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-light">
              You left the exam screen, switched tabs, or exited full-screen mode. This activity has been recorded in the audit database.
            </p>
            <p className="text-sm font-semibold text-yellow-500">
              Warnings Count: {warningsCount} / 5
            </p>
            <button
              onClick={() => {
                setShowWarningModal(false);
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch(() => {});
                }
              }}
              className="px-6 py-3 bg-red-650 hover:bg-red-750 text-white font-semibold rounded-xl text-xs transition-all w-full"
            >
              Resume Lock Screen Mode
            </button>
          </div>
        </div>
      )}

      {/* Top Lock Header */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 flex items-center justify-between px-6 transition-colors shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-brand-500 flex items-center justify-center text-white font-extrabold text-sm">
            <span>E</span>
          </div>
          <span className="font-bold text-sm truncate max-w-[200px]">{test?.title}</span>
        </div>

        {/* Timer & Submit */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-mono text-sm font-bold border border-red-100 dark:border-red-900/40">
            <Clock className="w-4 h-4" />
            <span>{formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={() => handleSubmitExam(false)}
            className="px-5 py-2 bg-brand-650 hover:bg-brand-750 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
          >
            Submit Exam
          </button>
        </div>
      </header>

      {/* Main Exam Work Area */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Side: Question Pane */}
        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          
          <div className="bg-white dark:bg-slate-900 p-8 border border-slate-200 dark:border-slate-850 rounded-3xl shadow-sm space-y-6">
            
            {/* Question title and header */}
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-850 pb-4">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 text-[10px] font-semibold font-mono uppercase">
                  {currentQue?.type || 'MCQ'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold text-slate-500 block">Marks: +{currentQue?.marks || 1}</span>
                {currentQue?.negativeMarks > 0 && (
                  <span className="text-[10px] font-semibold text-red-500">- {currentQue.negativeMarks} Negative</span>
                )}
              </div>
            </div>

            {/* Question body text */}
            <p className="text-base font-semibold leading-relaxed text-slate-950 dark:text-white">
              {currentQue?.body}
            </p>

            {/* Answer Options Input Area */}
            <div className="space-y-3 pt-2">
              
              {/* If MCQ / MSQ / TF */}
              {(currentQue?.type === 'MCQ' || currentQue?.type === 'MSQ' || currentQue?.type === 'TF') && (
                currentQue?.options?.map((opt, oIdx) => (
                  <div
                    key={oIdx}
                    onClick={() => handleSelectOption(opt)}
                    className={`p-4 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                      isOptionChecked(opt)
                        ? 'bg-brand-50/50 border-brand-500 text-brand-950 dark:bg-brand-950/20 dark:border-brand-500 dark:text-white font-medium'
                        : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50 dark:bg-slate-950/40 dark:border-slate-850 dark:hover:bg-slate-900/60 text-slate-700 dark:text-slate-350'
                    }`}
                  >
                    <span className="text-sm font-light leading-relaxed">{opt}</span>
                    {isOptionChecked(opt) ? (
                      <CheckSquare className="w-4 h-4 text-brand-500" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                ))
              )}

              {/* If FIB or SA (Text Answer) */}
              {(currentQue?.type === 'FIB' || currentQue?.type === 'SA') && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase">Your Answer Response</label>
                  <input
                    type="text"
                    value={answers[currentIdx] || ''}
                    onChange={handleTextAnswerChange}
                    placeholder="Type your response here (case-insensitive exact match)..."
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
              )}

            </div>
          </div>

          {/* Action Row */}
          <div className="flex justify-between items-center">
            <button
              onClick={handleToggleFlag}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                flagged[currentIdx] 
                  ? 'bg-yellow-50 border-yellow-350 text-yellow-600 dark:bg-yellow-950/20' 
                  : 'bg-white hover:bg-slate-50 border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-850'
              }`}
            >
              <Flag className="w-4 h-4" /> 
              {flagged[currentIdx] ? 'Flagged for Review' : 'Mark for Review'}
            </button>

            <div className="flex gap-2">
              <button
                disabled={currentIdx === 0}
                onClick={() => handleNavigateQuestion(currentIdx - 1)}
                className="p-2.5 border rounded-xl hover:bg-slate-50 bg-white dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-850 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                disabled={currentIdx === questions.length - 1}
                onClick={() => handleNavigateQuestion(currentIdx + 1)}
                className="p-2.5 border rounded-xl hover:bg-slate-50 bg-white dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-850 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </main>

        {/* Right Side: Navigation Palette */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between flex-shrink-0 transition-colors">
          
          <div className="space-y-6">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-4">Question Navigation</h3>

            {/* Grid of question buttons */}
            <div className="grid grid-cols-5 gap-2.5">
              {questions.map((q, idx) => {
                const isAnswered = !!answers[idx];
                const isFlagged = flagged[idx];
                const isCurrent = currentIdx === idx;

                let btnBg = 'bg-slate-100 text-slate-700 dark:bg-slate-950 dark:text-slate-400';
                if (isAnswered) btnBg = 'bg-green-500 text-white';
                if (isFlagged) btnBg = 'bg-yellow-500 text-white';

                return (
                  <button
                    key={idx}
                    onClick={() => handleNavigateQuestion(idx)}
                    className={`w-10 h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${btnBg} ${
                      isCurrent ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-900' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Palette info footer */}
          <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-850 mt-6 text-xs font-light text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-md bg-green-500" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-md bg-yellow-500" />
              <span>Flagged for Review</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-md bg-slate-200 dark:bg-slate-950" />
              <span>Unvisited / Unanswered</span>
            </div>
            
            {/* Warnings indicator */}
            {warningsCount > 0 && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 text-yellow-700 dark:bg-yellow-950/20 dark:border-yellow-900 rounded-xl flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>Security Warnings: {warningsCount} / 5</span>
              </div>
            )}
          </div>
        </aside>

      </div>
    </div>
  );
}
