import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, updateUser } from '../redux/slices/authSlice';
import { toggleTheme } from '../redux/slices/themeSlice';
import axios from 'axios';
import QRCode from 'qrcode';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  LayoutDashboard, BookOpen, FileText, BarChart3, Award, Users, Shield, 
  Bell, LogOut, Sun, Moon, Plus, Trash2, ShieldAlert, Check, RefreshCw,
  Search, UploadCloud, ChevronRight, User, Key, Megaphone, FileClock, Trophy, 
  AlertTriangle, CheckCircle, HelpCircle, X, Download
} from 'lucide-react';

export default function UnifiedDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const themeMode = useSelector((state) => state.theme.mode);

  // Set auth header globally for requests
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, [token]);

  const userRole = user?.type || user?.role || 'STUDENT'; // STUDENT, TEACHER, ADMIN, SUPER_ADMIN

  // Tab State
  const [activeTab, setActiveTab] = useState('overview');

  // Common/Data States
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('success'); // success or error
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [activeLeaderboard, setActiveLeaderboard] = useState([]);

  // Toast helper
  const showToast = (msg, type = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(null), 4000);
  };

  // Fetch initial notifications and announcements
  const fetchCommonData = async () => {
    try {
      // Announcements
      const annRes = await axios.get(`/api/v1/extended/announcements?role=${userRole}`);
      if (annRes.data.success) setAnnouncements(annRes.data.announcements);

      // Active subjects
      const subRes = await axios.get('/api/v1/public/getAllSubjects');
      // Some endpoints might be admin vs public, try public first, then fallback
      if (subRes.data.success) {
        setSubjects(subRes.data.subjectlist || []);
      } else {
        const fallbackSub = await axios.get('/api/v1/admin/getAllSubjects');
        if (fallbackSub.data.success) setSubjects(fallbackSub.data.subjectlist || []);
      }

      // Notifications (Only for students/teachers)
      if (userRole === 'STUDENT' || userRole === 'TEACHER') {
        const notRes = await axios.get('/api/v1/extended/notifications');
        if (notRes.data.success) setNotifications(notRes.data.notifications);
      }
    } catch (e) {
      console.log('Error fetching common data:', e);
    }
  };

  useEffect(() => {
    fetchCommonData();
  }, [activeTab]);

  // -------------------------------------------------------------
  // STUDENT SPECIFIC LOGIC & STATES
  // -------------------------------------------------------------
  const [studentStats, setStudentStats] = useState({ totalTests: 0, averagePercentage: 0, passedCount: 0, failedCount: 0 });
  const [studentAttempts, setStudentAttempts] = useState([]);
  const [studentExams, setStudentExams] = useState([]);
  const [selectedCertificateAttempt, setSelectedCertificateAttempt] = useState(null);
  const certCanvasRef = useRef(null);

  const fetchStudentData = async () => {
    if (userRole !== 'STUDENT') return;
    setLoading(true);
    try {
      const statsRes = await axios.get('/api/v1/extended/student/analytics');
      if (statsRes.data.success) {
        setStudentStats(statsRes.data.stats);
        setStudentAttempts(statsRes.data.attempts);
      }
      
      const examsRes = await axios.get('/api/v1/user/getAllTestStudent');
      if (examsRes.data.success) {
        setStudentExams(examsRes.data.testlist);
      }
    } catch (e) {
      showToast('Failed to load student data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'exams' || activeTab === 'attempts' || activeTab === 'certificates') {
      fetchStudentData();
    }
  }, [activeTab]);

  const handleRegisterExam = async (testid) => {
    try {
      const res = await axios.post('/api/v1/user/testRegistration', { testid });
      if (res.data.success) {
        showToast('Successfully registered for examination!');
        fetchStudentData();
      } else {
        showToast(res.data.message || 'Registration failed', 'error');
      }
    } catch (e) {
      showToast('Error registering for exam', 'error');
    }
  };

  const handleStartExam = (testid) => {
    navigate(`/exam/${testid}`);
  };

  // Certificate PDF Canvas generator
  useEffect(() => {
    if (selectedCertificateAttempt && certCanvasRef.current) {
      const canvas = certCanvasRef.current;
      const ctx = canvas.getContext('2d');
      // Set size
      canvas.width = 800;
      canvas.height = 600;

      // Draw border
      ctx.fillStyle = themeMode === 'dark' ? '#0f172a' : '#ffffff';
      ctx.fillRect(0, 0, 800, 600);
      
      ctx.lineWidth = 15;
      ctx.strokeStyle = '#8b5cf6'; // Brand purple border
      ctx.strokeRect(15, 15, 770, 570);

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#c4b5fd';
      ctx.strokeRect(25, 25, 750, 550);

      // Certificate content
      ctx.fillStyle = themeMode === 'dark' ? '#ffffff' : '#0f172a';
      ctx.textAlign = 'center';
      
      ctx.font = 'bold 36px Outfit';
      ctx.fillText('CERTIFICATE OF ACHIEVEMENT', 400, 110);

      ctx.font = '16px Inter';
      ctx.fillStyle = '#64748b';
      ctx.fillText('THIS IS PROUDLY PRESENTED TO', 400, 170);

      ctx.font = 'italic bold 32px Outfit';
      ctx.fillStyle = '#7c3aed';
      ctx.fillText(user.username.toUpperCase(), 400, 230);

      ctx.font = '15px Inter';
      ctx.fillStyle = '#64748b';
      ctx.fillText('for successfully completing the examination', 400, 280);

      ctx.font = 'bold 22px Outfit';
      ctx.fillStyle = themeMode === 'dark' ? '#f1f5f9' : '#1e293b';
      ctx.fillText(selectedCertificateAttempt.testTitle, 400, 325);

      ctx.font = '14px Inter';
      ctx.fillStyle = '#64748b';
      ctx.fillText(`with a score of ${selectedCertificateAttempt.score}/${selectedCertificateAttempt.maxmarks} (${selectedCertificateAttempt.percentage}%)`, 400, 370);
      
      ctx.fillText(`Date: ${selectedCertificateAttempt.date}`, 400, 410);

      // Draw verify QR code
      const qrDataUrl = `https://examcodex.com/verify/cert/${selectedCertificateAttempt._id}`;
      QRCode.toDataURL(qrDataUrl, { margin: 1, width: 90 }, (err, url) => {
        if (!err) {
          const img = new Image();
          img.src = url;
          img.onload = () => {
            ctx.drawImage(img, 355, 450);
            ctx.font = '10px monospace';
            ctx.fillStyle = '#94a3b8';
            ctx.fillText('Scan to Verify Certificate', 400, 560);
          };
        }
      });
    }
  }, [selectedCertificateAttempt, themeMode]);

  const downloadCertificate = () => {
    if (certCanvasRef.current) {
      const link = document.createElement('a');
      link.download = `Certificate_${selectedCertificateAttempt.testTitle.replace(/\s+/g, '_')}.png`;
      link.href = certCanvasRef.current.toDataURL();
      link.click();
    }
  };

  // -------------------------------------------------------------
  // INSTRUCTOR SPECIFIC LOGIC & STATES
  // -------------------------------------------------------------
  const [createdTests, setCreatedTests] = useState([]);
  const [createdQuestions, setCreatedQuestions] = useState([]);
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamSubjects, setNewExamSubjects] = useState([]);
  const [newExamMaxMarks, setNewExamMaxMarks] = useState(100);
  const [newExamDuration, setNewExamDuration] = useState(3600); // 1 hour in seconds
  const [newExamStart, setNewExamStart] = useState('');
  const [newExamEnd, setNewExamEnd] = useState('');
  const [newExamRegStart, setNewExamRegStart] = useState('');
  const [newExamRegEnd, setNewExamRegEnd] = useState('');
  const [newExamResultTime, setNewExamResultTime] = useState('');
  const [newExamQueTypes, setNewExamQueTypes] = useState([1, 2]); // default marks per question options
  const [newExamNegativeMarking, setNewExamNegativeMarking] = useState(false);
  const [newExamRandomize, setNewExamRandomize] = useState(false);
  
  // Question Form
  const [newQueBody, setNewQueBody] = useState('');
  const [newQueExplanation, setNewQueExplanation] = useState('');
  const [newQueOptions, setNewQueOptions] = useState(['', '', '', '']);
  const [newQueAnswer, setNewQueAnswer] = useState('');
  const [newQueSubject, setNewQueSubject] = useState('');
  const [newQueMarks, setNewQueMarks] = useState(1);
  const [newQueNegativeMarks, setNewQueNegativeMarks] = useState(0);
  const [newQueType, setNewQueType] = useState('MCQ'); // MCQ, MSQ, TF, FIB, SA

  // Question Search/Filters
  const [queSearchQuery, setQueSearchQuery] = useState('');
  const [selectedBulkFile, setSelectedBulkFile] = useState(null);

  const fetchInstructorData = async () => {
    if (userRole !== 'TEACHER') return;
    setLoading(true);
    try {
      const testsRes = await axios.get('/api/v1/user/getAllTest');
      if (testsRes.data.success) setCreatedTests(testsRes.data.testlist);

      // Fetch questions by search
      const qRes = await axios.post('/api/v1/user/searchQuestion', { query: queSearchQuery || ' ' });
      if (qRes.data.success) setCreatedQuestions(qRes.data.list);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userRole === 'TEACHER') {
      fetchInstructorData();
    }
  }, [activeTab, queSearchQuery]);

  const handleCreateExam = async (e) => {
    e.preventDefault();
    if (!newExamTitle || newExamSubjects.length === 0 || !newExamStart || !newExamEnd || !newExamResultTime) {
      showToast('Please fill in all required fields', 'error');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        title: newExamTitle,
        subjects: newExamSubjects,
        maxmarks: newExamMaxMarks,
        queTypes: newExamQueTypes,
        startTime: newExamStart,
        endTime: newExamEnd,
        duration: newExamDuration,
        regStartTime: newExamRegStart,
        regEndTime: newExamRegEnd,
        resultTime: newExamResultTime,
        negativeMarking: newExamNegativeMarking,
        randomizeQuestions: newExamRandomize
      };
      const res = await axios.post('/api/v1/user/createTest', payload);
      if (res.data.success) {
        showToast('Exam scheduled successfully!');
        setActiveTab('overview');
      } else {
        showToast(res.data.message || 'Failed to schedule exam', 'error');
      }
    } catch (err) {
      showToast('Error scheduling exam', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!newQueBody || !newQueAnswer || !newQueSubject) {
      showToast('Please fill in question body, answer, and subject', 'error');
      return;
    }

    // Adjust options for TF
    let finalOptions = newQueOptions;
    if (newQueType === 'TF') {
      finalOptions = ['True', 'False'];
    } else if (newQueType === 'FIB' || newQueType === 'SA') {
      finalOptions = [newQueAnswer]; // Single option containing correct response
    }

    setLoading(true);
    try {
      const payload = {
        body: newQueBody,
        explanation: newQueExplanation,
        options: finalOptions.filter(Boolean),
        subject: newQueSubject,
        marks: newQueMarks,
        negativeMarks: newQueNegativeMarks,
        type: newQueType,
        answer: newQueAnswer
      };
      
      const res = await axios.post('/api/v1/user/addQuestion', payload);
      if (res.data.success) {
        showToast('Question created successfully!');
        setNewQueBody('');
        setNewQueExplanation('');
        setNewQueOptions(['', '', '', '']);
        setNewQueAnswer('');
        setActiveTab('questions');
      } else {
        showToast(res.data.message || 'Failed to create question', 'error');
      }
    } catch (err) {
      showToast('Error creating question', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!selectedBulkFile) {
      showToast('Please select a file to import', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('file', selectedBulkFile);
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/extended/questions/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        showToast(res.data.message);
        if (res.data.errors && res.data.errors.length > 0) {
          console.log('Import warnings:', res.data.errors);
        }
        setSelectedBulkFile(null);
        setActiveTab('questions');
      } else {
        showToast(res.data.message || 'Bulk import failed', 'error');
      }
    } catch (err) {
      showToast('Error uploading question sheet', 'error');
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // ADMIN / SUPER ADMIN SPECIFIC LOGIC & STATES
  // -------------------------------------------------------------
  const [adminStats, setAdminStats] = useState({ totalStudents: 0, totalTeachers: 0, totalTests: 0, totalQuestions: 0, averageScore: 0, passPercentage: 0 });
  const [subjectPerformance, setSubjectPerformance] = useState([]);
  const [scoreTrend, setScoreTrend] = useState([]);
  
  // User Management
  const [usersList, setUsersList] = useState([]);
  const [userFilterRole, setUserFilterRole] = useState('TEACHER'); // TEACHER or STUDENT
  const [newInstructorName, setNewInstructorName] = useState('');
  const [newInstructorEmail, setNewInstructorEmail] = useState('');
  const [newInstructorPassword, setNewInstructorPassword] = useState('');
  
  // Subject Management
  const [newSubjectName, setNewSubjectName] = useState('');

  // Admin Management (Super Admin only)
  const [adminsList, setAdminsList] = useState([]);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('ADMIN');

  // Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annTarget, setAnnTarget] = useState('ALL');

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState([]);

  const fetchAdminData = async () => {
    if (userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') return;
    setLoading(true);
    try {
      const analRes = await axios.get('/api/v1/extended/admin/analytics');
      if (analRes.data.success) {
        setAdminStats(analRes.data.stats);
        setSubjectPerformance(analRes.data.subjectPerformance);
        setScoreTrend(analRes.data.scoreTrend);
      }

      if (activeTab === 'users') {
        const uRes = userFilterRole === 'TEACHER' 
          ? await axios.get('/api/v1/admin/getAllTeachers')
          : await axios.get('/api/v1/admin/getAllStudent');
        if (uRes.data.success) {
          // Response maps array differently
          setUsersList(userFilterRole === 'TEACHER' ? uRes.data.teacherlist : uRes.data.studentlist);
        }
      }

      if (activeTab === 'admins' && userRole === 'SUPER_ADMIN') {
        const admRes = await axios.get('/api/v1/extended/admin/admins');
        if (admRes.data.success) setAdminsList(admRes.data.admins);
      }

      if (activeTab === 'audit') {
        const logRes = await axios.get('/api/v1/extended/admin/audit-logs');
        if (logRes.data.success) setAuditLogs(logRes.data.logs);
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [activeTab, userFilterRole]);

  const handleRegisterInstructor = async (e) => {
    e.preventDefault();
    if (!newInstructorName || !newInstructorEmail || !newInstructorPassword) {
      showToast('Please fill in all credentials', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/admin/register', {
        username: newInstructorName,
        email: newInstructorEmail,
        password: newInstructorPassword
      });
      if (res.data.success) {
        showToast('Instructor registered successfully!');
        setNewInstructorName('');
        setNewInstructorEmail('');
        setNewInstructorPassword('');
        fetchAdminData();
      } else {
        showToast(res.data.message || 'Failed to register instructor', 'error');
      }
    } catch (err) {
      showToast('Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBlockUnblockUser = async (userId, currentStatus) => {
    const endpoint = currentStatus ? '/api/v1/admin/removeUser' : '/api/v1/admin/unblockUser';
    try {
      const res = await axios.post(endpoint, { _id: userId });
      if (res.data.success) {
        showToast(res.data.message);
        fetchAdminData();
      }
    } catch (err) {
      showToast('Failed to modify user status', 'error');
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName) return;
    try {
      const res = await axios.post('/api/v1/admin/addSubject', { name: newSubjectName });
      if (res.data.success) {
        showToast('Subject added!');
        setNewSubjectName('');
        fetchCommonData();
      } else {
        showToast(res.data.message || 'Failed to add subject', 'error');
      }
    } catch (err) {
      showToast('Error creating subject', 'error');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!newAdminName || !newAdminPassword) return;
    try {
      const res = await axios.post('/api/v1/extended/admin/admins/create', {
        username: newAdminName,
        password: newAdminPassword,
        role: newAdminRole
      });
      if (res.data.success) {
        showToast('Admin created!');
        setNewAdminName('');
        setNewAdminPassword('');
        fetchAdminData();
      } else {
        showToast(res.data.message || 'Failed to create admin', 'error');
      }
    } catch (err) {
      showToast('Error creating admin', 'error');
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    try {
      const res = await axios.post('/api/v1/extended/admin/admins/delete', { id: adminId });
      if (res.data.success) {
        showToast('Admin deleted');
        fetchAdminData();
      } else {
        showToast(res.data.message || 'Failed to delete admin', 'error');
      }
    } catch (err) {
      showToast('Error deleting admin', 'error');
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    if (!annTitle || !annContent) return;
    try {
      const res = await axios.post('/api/v1/extended/announcements/create', {
        title: annTitle,
        content: annContent,
        roleTarget: annTarget
      });
      if (res.data.success) {
        showToast('Announcement posted!');
        setAnnTitle('');
        setAnnContent('');
        fetchCommonData();
      }
    } catch (e) {
      showToast('Failed to post announcement', 'error');
    }
  };

  const handleDeleteAnnouncement = async (annId) => {
    try {
      const res = await axios.post('/api/v1/extended/announcements/delete', { id: annId });
      if (res.data.success) {
        showToast('Announcement deleted');
        fetchCommonData();
      }
    } catch (e) {
      showToast('Failed to delete announcement', 'error');
    }
  };

  // -------------------------------------------------------------
  // PROFILE MANAGEMENT (ALL ROLES)
  // -------------------------------------------------------------
  const [profileName, setProfileName] = useState(user?.username || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePassword, setProfilePassword] = useState('');
  
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/v1/extended/profile/update', {
        username: profileName,
        email: profileEmail,
        password: profilePassword || undefined
      });
      if (res.data.success) {
        showToast('Profile updated successfully!');
        dispatch(updateUser(res.data.user));
        setProfilePassword('');
      } else {
        showToast(res.data.message || 'Profile update failed', 'error');
      }
    } catch (err) {
      showToast('Error updating profile', 'error');
    }
  };

  // -------------------------------------------------------------
  // LEADERBOARDS
  // -------------------------------------------------------------
  const [selectedLeaderboardTest, setSelectedLeaderboardTest] = useState('');
  const [availableTestsForLeaderboard, setAvailableTestsForLeaderboard] = useState([]);

  const fetchLeaderboardData = async () => {
    try {
      // Fetch leaderboard
      const res = await axios.get(`/api/v1/extended/leaderboard?testid=${selectedLeaderboardTest}`);
      if (res.data.success) setActiveLeaderboard(res.data.rankings);

      // Fetch completed tests
      const testsRes = await axios.get('/api/v1/user/getAllTest');
      if (testsRes.data.success) {
        setAvailableTestsForLeaderboard(testsRes.data.testlist || []);
      }
    } catch (e) {
      console.log(e);
    }
  };

  useEffect(() => {
    if (activeTab === 'leaderboards') {
      fetchLeaderboardData();
    }
  }, [activeTab, selectedLeaderboardTest]);

  // Logout trigger
  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hidden md:flex flex-col justify-between flex-shrink-0 transition-colors">
        <div>
          {/* Logo */}
          <div className="h-16 flex items-center gap-2 px-6 border-b border-slate-200 dark:border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-extrabold shadow-sm">
              <span>E</span>
            </div>
            <span className="font-bold tracking-tight text-slate-900 dark:text-white">ExamCodex</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 font-mono font-bold capitalize">
              {userRole.toLowerCase().replace('_', ' ')}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            
            {/* Common Item */}
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'overview' 
                  ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Overview Dashboard
            </button>

            {/* Student Specific Items */}
            {userRole === 'STUDENT' && (
              <>
                <button
                  onClick={() => setActiveTab('exams')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'exams' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Examinations
                </button>
                <button
                  onClick={() => setActiveTab('attempts')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'attempts' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" /> Exam History
                </button>
                <button
                  onClick={() => setActiveTab('certificates')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'certificates' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Award className="w-4 h-4" /> Certifications
                </button>
              </>
            )}

            {/* Instructor Specific Items */}
            {userRole === 'TEACHER' && (
              <>
                <button
                  onClick={() => setActiveTab('create-exam')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'create-exam' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Create Exam
                </button>
                <button
                  onClick={() => setActiveTab('create-question')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'create-question' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Create Question
                </button>
                <button
                  onClick={() => setActiveTab('questions')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'questions' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" /> Question Bank
                </button>
                <button
                  onClick={() => setActiveTab('subjects')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'subjects' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Subjects
                </button>
              </>
            )}

            {/* Admin/Super Admin Specific Items */}
            {(userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
              <>
                <button
                  onClick={() => setActiveTab('users')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'users' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" /> User Management
                </button>
                {userRole === 'SUPER_ADMIN' && (
                  <button
                    onClick={() => setActiveTab('admins')}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                      activeTab === 'admins' 
                        ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Shield className="w-4 h-4" /> Admin Management
                  </button>
                )}
                <button
                  onClick={() => setActiveTab('subjects')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'subjects' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Subject Management
                </button>
                <button
                  onClick={() => setActiveTab('system-announcements')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'system-announcements' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Megaphone className="w-4 h-4" /> Announcements
                </button>
                <button
                  onClick={() => setActiveTab('audit')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'audit' 
                      ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileClock className="w-4 h-4" /> System Audit Logs
                </button>
              </>
            )}

            {/* Common Items */}
            <button
              onClick={() => setActiveTab('leaderboards')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'leaderboards' 
                  ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4" /> Rankings
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'profile' 
                  ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-4 h-4" /> Profile Details
            </button>
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-850 flex items-center justify-center text-slate-500 font-bold text-sm">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold max-w-[120px] truncate">{user?.username}</p>
              <p className="text-[10px] text-slate-500 font-light truncate max-w-[120px]">{user?.email || 'N/A'}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
          >
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        
        {/* Top Navbar */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-6 transition-colors">
          
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Portal</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="capitalize">{userRole.toLowerCase().replace('_', ' ')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-brand-600 dark:text-brand-400 capitalize">{activeTab.replace('-', ' ')}</span>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-4">
            {/* Theme toggle */}
            <button
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition-all"
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Logout (Mobile) */}
            <button
              onClick={handleLogout}
              className="md:hidden p-2 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-100 dark:border-red-900/50"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Dynamic Panels */}
        <div className="flex-1 p-6 max-w-7xl mx-auto w-full relative">
          
          {/* Toast Notification */}
          {message && (
            <div className={`fixed top-20 right-6 z-50 p-4 rounded-2xl shadow-xl flex items-center gap-3 border ${
              messageType === 'success' 
                ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950/40 dark:border-green-800' 
                : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800'
            }`}>
              {messageType === 'success' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <AlertTriangle className="w-5 h-5 text-red-500" />}
              <span className="text-xs font-semibold">{message}</span>
            </div>
          )}

          {loading && (
            <div className="absolute inset-0 bg-slate-50/50 dark:bg-slate-950/50 backdrop-blur-[1px] z-40 flex items-center justify-center">
              <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
            </div>
          )}

          {/* -------------------------------------------------------------
              TAB: OVERVIEW
             ------------------------------------------------------------- */}
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-fadeIn">
              
              {/* Welcome banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-600 to-indigo-650 text-white relative overflow-hidden shadow-lg">
                <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-24 translate-x-24 blur-3xl pointer-events-none" />
                <h1 className="text-2xl font-bold mb-1.5">Welcome back, {user?.username}!</h1>
                <p className="text-brand-100 text-sm font-light max-w-lg">
                  {userRole === 'STUDENT' 
                    ? "Check your upcoming exams, view grades, or download verified certificates."
                    : "Create examinations, manage question papers, and view live results."}
                </p>
              </div>

              {/* STATS CARDS */}
              {userRole === 'STUDENT' ? (
                // Student stats
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Exams Taken</span>
                    <span className="text-3xl font-extrabold">{studentStats.totalTests}</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Avg Percentage</span>
                    <span className="text-3xl font-extrabold">{studentStats.averagePercentage}%</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Passed Tests</span>
                    <span className="text-3xl font-extrabold text-green-600">{studentStats.passedCount}</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Failed Tests</span>
                    <span className="text-3xl font-extrabold text-red-500">{studentStats.failedCount}</span>
                  </div>
                </div>
              ) : (
                // Admin / Teacher stats
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Total Students</span>
                    <span className="text-3xl font-extrabold">{adminStats.totalStudents}</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Total Exams</span>
                    <span className="text-3xl font-extrabold">{adminStats.totalTests}</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Average Score</span>
                    <span className="text-3xl font-extrabold">{adminStats.averageScore}</span>
                  </div>
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider block mb-2">Pass Rate</span>
                    <span className="text-3xl font-extrabold text-brand-500">{adminStats.passPercentage}%</span>
                  </div>
                </div>
              )}

              {/* CHARTS FOR ADMINS / TEACHERS */}
              {(userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm lg:col-span-2 min-h-[300px]">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-6">Recent Exam Performance Trends</h3>
                    <div className="h-64">
                      {scoreTrend.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={scoreTrend}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                            <YAxis stroke="#94a3b8" fontSize={11} />
                            <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                            <Line type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6' }} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-slate-400">No attempts recorded yet</div>
                      )}
                    </div>
                  </div>

                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm min-h-[300px]">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-6">Pass vs Fail Ratio</h3>
                    <div className="h-64 flex flex-col items-center justify-center">
                      {adminStats.attemptsCount > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'Passed', value: parseFloat(adminStats.passPercentage) },
                                { name: 'Failed', value: 100 - parseFloat(adminStats.passPercentage) }
                              ]}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              <Cell fill="#10b981" />
                              <Cell fill="#ef4444" />
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-xs text-slate-400">No attempts to analyze</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ANNOUNCEMENTS & ALERTS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active announcements */}
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm lg:col-span-2">
                  <div className="flex items-center gap-2 mb-6">
                    <Megaphone className="w-5 h-5 text-brand-500" />
                    <h3 className="font-bold text-base">Active Announcements</h3>
                  </div>

                  <div className="space-y-4">
                    {announcements.length > 0 ? (
                      announcements.map((ann, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850">
                          <h4 className="font-semibold text-sm mb-1">{ann.title}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-light leading-relaxed">{ann.content}</p>
                          <span className="text-[10px] text-slate-400 mt-2 block font-light">
                            {new Date(ann.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-xs text-slate-400">No system announcements posted</div>
                    )}
                  </div>
                </div>

                {/* Notifications & Reminders (Users only) */}
                {(userRole === 'STUDENT' || userRole === 'TEACHER') && (
                  <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <Bell className="w-5 h-5 text-brand-500" />
                        <h3 className="font-bold text-base">Notifications</h3>
                      </div>
                      <button 
                        onClick={async () => {
                          await axios.post('/api/v1/extended/notifications/read', {});
                          fetchCommonData();
                        }}
                        className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>

                    <div className="space-y-3">
                      {notifications.length > 0 ? (
                        notifications.map((not, idx) => (
                          <div key={idx} className={`p-3 rounded-xl border text-xs leading-relaxed transition-colors ${
                            not.read 
                              ? 'bg-slate-50 border-slate-100 text-slate-500 dark:bg-slate-950/20 dark:border-slate-900' 
                              : 'bg-brand-50/50 border-brand-100 text-slate-800 dark:bg-brand-950/10 dark:border-brand-900/50 dark:text-slate-200 font-medium'
                          }`}>
                            <p className="font-semibold text-xs mb-0.5">{not.title}</p>
                            <p className="text-[11px] font-light">{not.message}</p>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-xs text-slate-400">No new notifications</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              STUDENT TAB: EXAMS LIST
             ------------------------------------------------------------- */}
          {activeTab === 'exams' && userRole === 'STUDENT' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Available Examinations</h2>

              <div className="space-y-4">
                {studentExams.length > 0 ? (
                  studentExams.map((test, index) => (
                    <div 
                      key={index}
                      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-brand-500/50 transition-all"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base text-slate-950 dark:text-white">{test.title}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            test.status === 'REGISTRATION_STARTED' 
                              ? 'bg-yellow-50 border-yellow-200 text-yellow-600 dark:bg-yellow-950/20 dark:border-yellow-900'
                              : test.status === 'TEST_STARTED'
                              ? 'bg-green-50 border-green-200 text-green-600 dark:bg-green-950/20 dark:border-green-900'
                              : 'bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-850 dark:border-slate-800'
                          }`}>
                            {test.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-light">
                          Duration: {Math.floor(test.duration / 60)} minutes &middot; Max Marks: {test.maxmarks}
                        </p>
                        <p className="text-[11px] text-slate-450 dark:text-slate-500">
                          Starts: {new Date(test.startTime).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {!test.isRegistered && test.status === 'REGISTRATION_STARTED' && (
                          <button
                            onClick={() => handleRegisterExam(test._id)}
                            className="px-4 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-all"
                          >
                            Register for Exam
                          </button>
                        )}
                        {test.isRegistered && test.status === 'REGISTRATION_STARTED' && (
                          <span className="px-4 py-2 text-xs font-semibold text-green-600 border border-green-200 dark:border-green-900 rounded-xl bg-green-50 dark:bg-green-950/20">
                            Registered
                          </span>
                        )}
                        {test.isRegistered && test.status === 'TEST_STARTED' && (
                          <button
                            onClick={() => handleStartExam(test._id)}
                            className="px-4 py-2 text-xs font-semibold bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all"
                          >
                            Take Exam Now
                          </button>
                        )}
                        {test.status === 'CREATED' && (
                          <span className="text-xs text-slate-400 font-light">Awaiting registration open</span>
                        )}
                        {test.status === 'TEST_COMPLETE' && (
                          <span className="text-xs text-slate-400 font-light">Exam concluded</span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 bg-white dark:bg-slate-900 border border-dashed rounded-3xl">
                    <p className="text-sm text-slate-500">No scheduled exams available at this time.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              STUDENT TAB: ATTEMPTS HISTORY
             ------------------------------------------------------------- */}
          {activeTab === 'attempts' && userRole === 'STUDENT' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Examination History</h2>

              <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                <table className="w-full border-collapse text-left text-sm text-slate-600 dark:text-slate-350">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Exam Title</th>
                      <th className="px-6 py-4">Submission Date</th>
                      <th className="px-6 py-4">Score Obtained</th>
                      <th className="px-6 py-4">Percentage</th>
                      <th className="px-6 py-4">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-light">
                    {studentAttempts.length > 0 ? (
                      studentAttempts.map((att, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{att.testTitle}</td>
                          <td className="px-6 py-4">{att.date}</td>
                          <td className="px-6 py-4 font-mono">{att.score} / {att.maxmarks}</td>
                          <td className="px-6 py-4 font-mono">{att.percentage}%</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              att.passed 
                                ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400' 
                                : 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                            }`}>
                              {att.passed ? 'PASSED' : 'FAILED'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-xs text-slate-400">No exam attempts found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              STUDENT TAB: CERTIFICATES
             ------------------------------------------------------------- */}
          {activeTab === 'certificates' && userRole === 'STUDENT' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Your Verifiable Certifications</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {studentAttempts.filter(a => a.passed).length > 0 ? (
                  studentAttempts.filter(a => a.passed).map((att, idx) => (
                    <div 
                      key={idx}
                      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm flex flex-col justify-between hover:border-brand-500 transition-all"
                    >
                      <div>
                        <Award className="w-10 h-10 text-yellow-500 mb-4" />
                        <h3 className="font-bold text-base mb-1">{att.testTitle}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-light">Passed on: {att.date}</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-350 mt-4">Score: {att.percentage}%</p>
                      </div>

                      <button
                        onClick={() => setSelectedCertificateAttempt(att)}
                        className="mt-6 w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2"
                      >
                        <Award className="w-4 h-4" /> View Certificate
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-16 bg-white dark:bg-slate-900 border border-dashed rounded-3xl">
                    <p className="text-sm text-slate-450">Complete examinations with a passing score to earn certificates.</p>
                  </div>
                )}
              </div>

              {/* Certificate Modal */}
              {selectedCertificateAttempt && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden max-w-3xl w-full p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                      <h3 className="font-bold text-lg">Download Certificate</h3>
                      <button 
                        onClick={() => setSelectedCertificateAttempt(null)}
                        className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-850"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="flex justify-center bg-slate-200/50 dark:bg-slate-900 p-4 rounded-2xl overflow-auto max-h-[350px]">
                      <canvas ref={certCanvasRef} className="max-w-full h-auto border shadow-md rounded" style={{ width: '600px', height: '450px' }}></canvas>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        onClick={() => setSelectedCertificateAttempt(null)}
                        className="px-5 py-2.5 border rounded-xl text-xs font-semibold"
                      >
                        Close
                      </button>
                      <button
                        onClick={downloadCertificate}
                        className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" /> Save PNG
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* -------------------------------------------------------------
              INSTRUCTOR TAB: CREATE EXAM
             ------------------------------------------------------------- */}
          {activeTab === 'create-exam' && userRole === 'TEACHER' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Schedule New Examination</h2>

              <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 p-8 border border-slate-200 dark:border-slate-850 rounded-3xl shadow-sm space-y-6 max-w-3xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Title */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Exam Title</label>
                    <input 
                      required
                      type="text"
                      value={newExamTitle}
                      onChange={(e) => setNewExamTitle(e.target.value)}
                      placeholder="e.g. Mid-term Software Engineering Test"
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-brand-500"
                    />
                  </div>

                  {/* Subjects selector */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Subject / Topic</label>
                    <select
                      multiple
                      value={newExamSubjects}
                      onChange={(e) => {
                        const selectedOpts = Array.from(e.target.selectedOptions, option => option.value);
                        setNewExamSubjects(selectedOpts);
                      }}
                      className="w-full min-h-[100px] px-4 py-2 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    >
                      {subjects.map((sub, i) => (
                        <option key={i} value={sub._id}>{sub.name}</option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-400 mt-1 block">Hold Ctrl (Cmd) to select multiple subjects</span>
                  </div>

                  {/* Settings */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Exam Max Marks</label>
                      <input 
                        required
                        type="number"
                        value={newExamMaxMarks}
                        onChange={(e) => setNewExamMaxMarks(parseInt(e.target.value))}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Duration (Seconds)</label>
                      <input 
                        required
                        type="number"
                        value={newExamDuration}
                        onChange={(e) => setNewExamDuration(parseInt(e.target.value))}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Dates */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Registration Starts</label>
                    <input 
                      required
                      type="datetime-local"
                      value={newExamRegStart}
                      onChange={(e) => setNewExamRegStart(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Registration Ends</label>
                    <input 
                      required
                      type="datetime-local"
                      value={newExamRegEnd}
                      onChange={(e) => setNewExamRegEnd(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Exam Start Time</label>
                    <input 
                      required
                      type="datetime-local"
                      value={newExamStart}
                      onChange={(e) => setNewExamStart(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Exam End Time</label>
                    <input 
                      required
                      type="datetime-local"
                      value={newExamEnd}
                      onChange={(e) => setNewExamEnd(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Result Release Time</label>
                    <input 
                      required
                      type="datetime-local"
                      value={newExamResultTime}
                      onChange={(e) => setNewExamResultTime(e.target.value)}
                      className="w-full max-w-sm px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  {/* Advanced settings checkboxes */}
                  <div className="md:col-span-2 flex flex-wrap gap-6 pt-4 border-t border-slate-100 dark:border-slate-850">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold">
                      <input 
                        type="checkbox"
                        checked={newExamNegativeMarking}
                        onChange={(e) => setNewExamNegativeMarking(e.target.checked)}
                        className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
                      />
                      Enable Negative Marking
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold">
                      <input 
                        type="checkbox"
                        checked={newExamRandomize}
                        onChange={(e) => setNewExamRandomize(e.target.checked)}
                        className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
                      />
                      Randomize & Shuffle Questions
                    </label>
                  </div>

                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-850">
                  <button 
                    type="submit"
                    className="px-6 py-3 bg-gradient-to-r from-brand-600 to-indigo-650 hover:from-brand-700 hover:to-indigo-750 text-white font-semibold rounded-xl text-xs transition-all"
                  >
                    Publish Exam
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* -------------------------------------------------------------
              INSTRUCTOR TAB: CREATE QUESTION
             ------------------------------------------------------------- */}
          {activeTab === 'create-question' && userRole === 'TEACHER' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Add Question to Question Bank</h2>

              <form onSubmit={handleCreateQuestion} className="bg-white dark:bg-slate-900 p-8 border border-slate-200 dark:border-slate-850 rounded-3xl shadow-sm space-y-6 max-w-3xl">
                
                {/* Question Type */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Question Type</label>
                  <select 
                    value={newQueType} 
                    onChange={(e) => setNewQueType(e.target.value)}
                    className="w-full max-w-sm px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                  >
                    <option value="MCQ">Multiple Choice Question (MCQ)</option>
                    <option value="MSQ">Multiple Select Question (MSQ)</option>
                    <option value="TF">True / False</option>
                    <option value="FIB">Fill in the blanks (FIB)</option>
                    <option value="SA">Short Answer (SA)</option>
                  </select>
                </div>

                {/* Question Body */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Question Text</label>
                  <textarea
                    required
                    rows="3"
                    value={newQueBody}
                    onChange={(e) => setNewQueBody(e.target.value)}
                    placeholder="Enter the question body..."
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>

                {/* Options (Only for MCQ/MSQ) */}
                {(newQueType === 'MCQ' || newQueType === 'MSQ') && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {newQueOptions.map((opt, i) => (
                      <div key={i}>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Option {i + 1}</label>
                        <input
                          required
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const newOpts = [...newQueOptions];
                            newOpts[i] = e.target.value;
                            setNewQueOptions(newOpts);
                          }}
                          placeholder={`Option content ${i + 1}`}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Answer */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    {newQueType === 'TF' ? 'Correct Option (True or False)' : 'Correct Answer'}
                  </label>
                  {newQueType === 'TF' ? (
                    <select
                      value={newQueAnswer}
                      onChange={(e) => setNewQueAnswer(e.target.value)}
                      className="w-full max-w-xs px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    >
                      <option value="">Select answer</option>
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </select>
                  ) : (
                    <input
                      required
                      type="text"
                      value={newQueAnswer}
                      onChange={(e) => setNewQueAnswer(e.target.value)}
                      placeholder={newQueType === 'MSQ' ? "e.g. Option A, Option B" : "Enter correct exact answer string"}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  )}
                  {newQueType === 'MSQ' && (
                    <span className="text-[10px] text-slate-400 mt-1 block">Specify comma-separated values (matching spelling exactly with options list).</span>
                  )}
                </div>

                {/* Explanation */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Explanation (Optional)</label>
                  <textarea
                    rows="2"
                    value={newQueExplanation}
                    onChange={(e) => setNewQueExplanation(e.target.value)}
                    placeholder="Provide a solution justification..."
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Subject */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Subject</label>
                    <select
                      required
                      value={newQueSubject}
                      onChange={(e) => setNewQueSubject(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    >
                      <option value="">Select Subject</option>
                      {subjects.map((sub, i) => (
                        <option key={i} value={sub._id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Marks & Negative Marks */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Marks</label>
                      <input
                        required
                        type="number"
                        min="1"
                        value={newQueMarks}
                        onChange={(e) => setNewQueMarks(parseInt(e.target.value))}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Neg Marks</label>
                      <input
                        type="number"
                        min="0"
                        step="0.25"
                        value={newQueNegativeMarks}
                        onChange={(e) => setNewQueNegativeMarks(parseFloat(e.target.value))}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-850">
                  <button 
                    type="submit"
                    className="px-6 py-3 bg-gradient-to-r from-brand-600 to-indigo-650 hover:from-brand-700 hover:to-indigo-750 text-white font-semibold rounded-xl text-xs transition-all"
                  >
                    Add Question
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* -------------------------------------------------------------
              INSTRUCTOR TAB: QUESTIONS LIST
             ------------------------------------------------------------- */}
          {activeTab === 'questions' && userRole === 'TEACHER' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Question search and import header */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="relative w-full max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  <input
                    type="text"
                    value={queSearchQuery}
                    onChange={(e) => setQueSearchQuery(e.target.value)}
                    placeholder="Search questions by body text..."
                    className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none"
                  />
                </div>

                {/* Bulk Import Form */}
                <form onSubmit={handleBulkImport} className="flex items-center gap-2 w-full md:w-auto">
                  <label className="flex items-center gap-2 border px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-all">
                    <UploadCloud className="w-4 h-4 text-brand-500" />
                    <span>{selectedBulkFile ? selectedBulkFile.name : 'Select XLSX/CSV'}</span>
                    <input 
                      type="file" 
                      accept=".xlsx, .xls, .csv"
                      onChange={(e) => setSelectedBulkFile(e.target.files[0])}
                      className="hidden" 
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!selectedBulkFile}
                    className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold transition-all"
                  >
                    Import
                  </button>
                </form>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {createdQuestions.length > 0 ? (
                  createdQuestions.map((q, idx) => (
                    <div key={idx} className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm space-y-2">
                      <div className="flex justify-between items-start gap-4">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.body}</p>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          q.status 
                            ? 'bg-green-50 border-green-200 text-green-600 dark:bg-green-950/20' 
                            : 'bg-red-50 border-red-200 text-red-500 dark:bg-red-950/20'
                        }`}>
                          {q.status ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[10px] text-slate-400 font-light">
                        <span>Subject ID: {q.subject}</span>
                        <span>Marks: {q.marks}</span>
                        {q.type && <span>Type: {q.type}</span>}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-slate-400 bg-white dark:bg-slate-900 border border-dashed rounded-3xl">
                    No questions match search. Set up questions in the 'Create Question' panel.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              ADMIN TAB: USER MANAGEMENT
             ------------------------------------------------------------- */}
          {activeTab === 'users' && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Selector tabs and action header */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
                  <button
                    onClick={() => setUserFilterRole('TEACHER')}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                      userFilterRole === 'TEACHER' 
                        ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' 
                        : 'text-slate-500'
                    }`}
                  >
                    Instructors
                  </button>
                  <button
                    onClick={() => setUserFilterRole('STUDENT')}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                      userFilterRole === 'STUDENT' 
                        ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' 
                        : 'text-slate-500'
                    }`}
                  >
                    Students
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Users List Table */}
                <div className="lg:col-span-2 overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                  <table className="w-full border-collapse text-left text-sm text-slate-600 dark:text-slate-350">
                    <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Username</th>
                        <th className="px-6 py-4">Email</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-light">
                      {usersList.length > 0 ? (
                        usersList.map((u, i) => (
                          <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                            <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{u.username}</td>
                            <td className="px-6 py-4">{u.email}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                u.status 
                                  ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400' 
                                  : 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                              }`}>
                                {u.status ? 'ACTIVE' : 'BLOCKED'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <button
                                onClick={() => handleBlockUnblockUser(u._id, u.status)}
                                className={`text-xs font-semibold ${u.status ? 'text-red-650' : 'text-green-600'} hover:underline`}
                              >
                                {u.status ? 'Block' : 'Unblock'}
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-6 py-12 text-center text-xs text-slate-400">No users found</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Add Instructor Card (Visible only when filtering instructors) */}
                {userFilterRole === 'TEACHER' && (
                  <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm space-y-4">
                    <h3 className="font-bold text-base">Register Instructor</h3>
                    
                    <form onSubmit={handleRegisterInstructor} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Instructor Name</label>
                        <input
                          required
                          type="text"
                          value={newInstructorName}
                          onChange={(e) => setNewInstructorName(e.target.value)}
                          placeholder="e.g. Prof. Alan Turing"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Email address</label>
                        <input
                          required
                          type="email"
                          value={newInstructorEmail}
                          onChange={(e) => setNewInstructorEmail(e.target.value)}
                          placeholder="alan@exam.edu"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Temporary password</label>
                        <input
                          required
                          type="password"
                          value={newInstructorPassword}
                          onChange={(e) => setNewInstructorPassword(e.target.value)}
                          placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all"
                      >
                        Register Instructor
                      </button>
                    </form>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              ADMIN TAB: SUBJECTS
             ------------------------------------------------------------- */}
          {activeTab === 'subjects' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Subject & Course Configuration</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* List subjects */}
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                  <h3 className="font-bold text-base mb-4">Course Subjects</h3>
                  <div className="space-y-3">
                    {subjects.map((sub, i) => (
                      <div key={i} className="flex justify-between items-center p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl">
                        <span className="text-sm font-semibold">{sub.name}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${sub.status ? 'bg-green-100 text-green-700 dark:bg-green-950/40' : 'bg-red-100 text-red-700 dark:bg-red-950/40'}`}>
                          {sub.status ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add subject form */}
                {userRole !== 'STUDENT' && (
                  <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm h-fit">
                    <h3 className="font-bold text-base mb-4">Create Course Subject</h3>
                    <form onSubmit={handleCreateSubject} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Subject Name</label>
                        <input
                          required
                          type="text"
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          placeholder="e.g. Advanced Algorithms"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all"
                      >
                        Add Subject
                      </button>
                    </form>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              SUPER ADMIN TAB: ADMIN MANAGEMENT
             ------------------------------------------------------------- */}
          {activeTab === 'admins' && userRole === 'SUPER_ADMIN' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Administrator Roles</h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Admins Table */}
                <div className="lg:col-span-2 overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                  <table className="w-full border-collapse text-left text-sm text-slate-600 dark:text-slate-350">
                    <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Username</th>
                        <th className="px-6 py-4">Role</th>
                        <th className="px-6 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-light">
                      {adminsList.map((adm, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{adm.username}</td>
                          <td className="px-6 py-4 font-mono text-xs">{adm.role}</td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => handleDeleteAdmin(adm._id)}
                              className="text-xs font-semibold text-red-650 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Add admin */}
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4">Create Admin Profile</h3>
                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Username</label>
                      <input
                        required
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="e.g. secondary_admin"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Password</label>
                      <input
                        required
                        type="password"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Admin Level</label>
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      >
                        <option value="ADMIN">Regular Admin</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all"
                    >
                      Create Admin
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              ADMIN TAB: ANNOUNCEMENTS MANAGEMENT
             ------------------------------------------------------------- */}
          {activeTab === 'system-announcements' && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Platform Announcements</h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Announcements Table */}
                <div className="lg:col-span-2 space-y-4">
                  {announcements.map((ann, i) => (
                    <div key={i} className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm mb-1">{ann.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-light leading-relaxed">{ann.content}</p>
                        <div className="flex gap-4 text-[10px] text-slate-400 mt-3 font-light">
                          <span>Target: {ann.roleTarget}</span>
                          <span>{new Date(ann.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteAnnouncement(ann._id)}
                        className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Post Announcement */}
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm h-fit">
                  <h3 className="font-bold text-base mb-4">Post Announcement</h3>
                  <form onSubmit={handlePostAnnouncement} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Announcement Title</label>
                      <input
                        required
                        type="text"
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="e.g. Schedule Updates"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Target Audience</label>
                      <select
                        value={annTarget}
                        onChange={(e) => setAnnTarget(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      >
                        <option value="ALL">All Users</option>
                        <option value="STUDENT">Students Only</option>
                        <option value="TEACHER">Instructors Only</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Content</label>
                      <textarea
                        required
                        rows="3"
                        value={annContent}
                        onChange={(e) => setAnnContent(e.target.value)}
                        placeholder="Announcement message content..."
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all"
                    >
                      Post Announcement
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              ADMIN TAB: AUDIT LOGS
             ------------------------------------------------------------- */}
          {activeTab === 'audit' && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">System Actions Log</h2>

              <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                <table className="w-full border-collapse text-left text-sm text-slate-600 dark:text-slate-350">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Timestamp</th>
                      <th className="px-6 py-4">Admin</th>
                      <th className="px-6 py-4">Action</th>
                      <th className="px-6 py-4">IP Address</th>
                      <th className="px-6 py-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-light">
                    {auditLogs.length > 0 ? (
                      auditLogs.map((log, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 text-xs">
                          <td className="px-6 py-4">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{log.username || 'System'}</td>
                          <td className="px-6 py-4"><span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">{log.action}</span></td>
                          <td className="px-6 py-4">{log.ipAddress || '127.0.0.1'}</td>
                          <td className="px-6 py-4 truncate max-w-[200px]">{JSON.stringify(log.details)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-xs text-slate-400">No logs found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              COMMON TAB: LEADERBOARD / TROPHY
             ------------------------------------------------------------- */}
          {activeTab === 'leaderboards' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Leaderboard selector */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-xl font-bold tracking-tight">Active Leaderboard Rankings</h2>
                <select
                  value={selectedLeaderboardTest}
                  onChange={(e) => setSelectedLeaderboardTest(e.target.value)}
                  className="w-full max-w-xs px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none"
                >
                  <option value="">Global (All Attempts)</option>
                  {availableTestsForLeaderboard.map((t, idx) => (
                    <option key={idx} value={t._id}>{t.title}</option>
                  ))}
                </select>
              </div>

              {/* Leaderboard rankings list */}
              <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm">
                <table className="w-full border-collapse text-left text-sm text-slate-600 dark:text-slate-350">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4 w-20">Rank</th>
                      <th className="px-6 py-4">Student</th>
                      <th className="px-6 py-4">Exam Completed</th>
                      <th className="px-6 py-4">Score</th>
                      <th className="px-6 py-4">Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-light">
                    {activeLeaderboard.length > 0 ? (
                      activeLeaderboard.map((rank, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                          <td className="px-6 py-4 font-extrabold text-base">
                            {rank.rank === 1 ? '🥇' : rank.rank === 2 ? '🥈' : rank.rank === 3 ? '🥉' : `${rank.rank}`}
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{rank.studentName}</p>
                              <p className="text-[10px] text-slate-500 font-light">{rank.studentEmail}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">{rank.testTitle}</td>
                          <td className="px-6 py-4 font-mono font-semibold">{rank.score} / {rank.maxmarks}</td>
                          <td className="px-6 py-4 font-mono text-brand-600 dark:text-brand-400 font-semibold">{rank.percentage}%</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-xs text-slate-400">No leaderboard ranking data</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* -------------------------------------------------------------
              COMMON TAB: PROFILE DETAILS
             ------------------------------------------------------------- */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-bold tracking-tight mb-4">Profile Settings</h2>

              <form onSubmit={handleUpdateProfile} className="bg-white dark:bg-slate-900 p-8 border border-slate-200 dark:border-slate-850 rounded-3xl shadow-sm space-y-6 max-w-xl">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Display Name</label>
                    <input 
                      required
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                    <input 
                      required
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Update Password (Leave blank to keep current)</label>
                    <input 
                      type="password"
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs transition-all"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
