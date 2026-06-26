const userModel = require('../models/user');
const adminModel = require('../models/admin');
const testModel = require('../models/test');
const subjectModel = require('../models/subject');
const questionModel = require('../models/question');
const answersheetModel = require('../models/answersheet');
const announcementModel = require('../models/announcement');
const notificationModel = require('../models/notification');
const auditLogModel = require('../models/auditLog');
const tool = require('./tool');
const xlsx = require('xlsx');

// 1. Analytics & Reports
const getAdminAnalytics = async (req, res) => {
  try {
    const totalStudents = await userModel.countDocuments({ usertype: 'STUDENT' });
    const totalTeachers = await userModel.countDocuments({ usertype: 'TEACHER' });
    const totalTests = await testModel.countDocuments();
    const totalQuestions = await questionModel.countDocuments();

    // Pass Percentage & Average Score calculations
    const attempts = await answersheetModel.find({ completed: true });
    let totalScore = 0;
    let passedAttempts = 0;
    
    // We will fetch tests to check passing marks
    const tests = await testModel.find({});
    const testMap = {};
    tests.forEach(t => {
      testMap[t._id.toString()] = t;
    });

    attempts.forEach(att => {
      totalScore += att.score;
      const test = testMap[att.test.toString()];
      if (test) {
        const passingScore = (test.maxmarks * (test.passingPercentage || 40)) / 100;
        if (att.score >= passingScore) {
          passedAttempts++;
        }
      }
    });

    const averageScore = attempts.length > 0 ? (totalScore / attempts.length).toFixed(2) : 0;
    const passPercentage = attempts.length > 0 ? ((passedAttempts / attempts.length) * 100).toFixed(2) : 0;

    // Subject-wise performance
    const subjects = await subjectModel.find({ status: true });
    const questions = await questionModel.find({ status: true });
    const subjectMap = {};
    subjects.forEach(s => {
      subjectMap[s._id.toString()] = { name: s.name, totalQuestions: 0, averageScore: 0, attempts: 0 };
    });

    questions.forEach(q => {
      if (q.subject && subjectMap[q.subject.toString()]) {
        subjectMap[q.subject.toString()].totalQuestions++;
      }
    });

    // Score trends (grouped by test date)
    const recentAttempts = await answersheetModel.find({ completed: true })
      .sort({ updatedAt: -1 })
      .limit(10)
      .populate('student', 'username')
      .populate('test', 'title maxmarks');

    const scoreTrend = recentAttempts.map(att => ({
      student: att.student ? att.student.username : 'Unknown',
      test: att.test ? att.test.title : 'Deleted Test',
      score: att.score,
      maxmarks: att.test ? att.test.maxmarks : 100,
      date: att.updatedAt.toISOString().slice(0, 10)
    }));

    res.json({
      success: true,
      stats: {
        totalStudents,
        totalTeachers,
        totalTests,
        totalQuestions,
        averageScore,
        passPercentage,
        attemptsCount: attempts.length
      },
      subjectPerformance: Object.values(subjectMap),
      scoreTrend
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard stats' });
  }
};

// 2. Leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const { testid } = req.query;
    let query = { completed: true };
    if (testid) {
      query.test = testid;
    }

    const attempts = await answersheetModel.find(query)
      .populate('student', 'username email')
      .populate('test', 'title maxmarks')
      .sort({ score: -1 })
      .limit(20);

    const rankings = attempts.map((att, index) => ({
      rank: index + 1,
      studentName: att.student ? att.student.username : 'Deleted Student',
      studentEmail: att.student ? att.student.email : '',
      testTitle: att.test ? att.test.title : 'N/A',
      score: att.score,
      maxmarks: att.test ? att.test.maxmarks : 100,
      percentage: att.test ? ((att.score / att.test.maxmarks) * 100).toFixed(1) : 0,
      date: att.updatedAt.toISOString().slice(0, 10)
    }));

    res.json({ success: true, rankings });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch leaderboard' });
  }
};

// 3. Announcements CRUD
const getAnnouncements = async (req, res) => {
  try {
    const { role } = req.query; // STUDENT, TEACHER, or admin
    let query = {};
    if (role === 'STUDENT') {
      query.roleTarget = { $in: ['ALL', 'STUDENT'] };
    } else if (role === 'TEACHER') {
      query.roleTarget = { $in: ['ALL', 'TEACHER'] };
    }
    const announcements = await announcementModel.find(query).sort({ createdAt: -1 });
    res.json({ success: true, announcements });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch announcements' });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const { title, content, roleTarget } = req.body;
    const newAnnouncement = new announcementModel({
      title,
      content,
      roleTarget: roleTarget || 'ALL',
      createdBy: req.user ? req.user._id : null
    });
    await newAnnouncement.save();
    
    // Log audit log
    await new auditLogModel({
      user: req.user ? req.user._id : null,
      username: req.user ? req.user.username : 'admin',
      action: 'CREATE_ANNOUNCEMENT',
      ipAddress: req.ip,
      details: { title, roleTarget }
    }).save();

    res.json({ success: true, message: 'Announcement published successfully!', announcement: newAnnouncement });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to create announcement' });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.body;
    await announcementModel.findByIdAndDelete(id);
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to delete announcement' });
  }
};

// 4. Notifications CRUD
const getNotifications = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const notifications = await notificationModel.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, notifications });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.body;
    if (id) {
      await notificationModel.findByIdAndUpdate(id, { read: true });
    } else {
      // Mark all read
      await notificationModel.updateMany({ user: req.user._id, read: false }, { read: true });
    }
    res.json({ success: true, message: 'Notification(s) updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to update notifications' });
  }
};

// 5. Audit Logs
const getAuditLogs = async (req, res) => {
  try {
    const logs = await auditLogModel.find({}).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
};

// 6. Bulk Import Questions (CSV / Excel)
const bulkImportQuestions = async (req, res) => {
  try {
    if (!req.file) {
      return res.json({ success: false, message: 'No file uploaded' });
    }
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    let importCount = 0;
    let errors = [];

    // Subjects list to validate
    const subjects = await subjectModel.find({ status: true });
    const subjectMap = {};
    subjects.forEach(sub => {
      subjectMap[sub.name.toLowerCase().trim()] = sub._id;
    });

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const body = row.Question || row.body || row.QuestionText;
      const opt1 = row.Option1 || row.option1;
      const opt2 = row.Option2 || row.option2;
      const opt3 = row.Option3 || row.option3;
      const opt4 = row.Option4 || row.option4;
      const answer = row.Answer || row.answer;
      const subjectName = row.Subject || row.subject;
      const marks = parseInt(row.Marks || row.marks || 1);
      const explanation = row.Explanation || row.explanation || '';
      const negativeMarks = parseFloat(row.NegativeMarks || row.negativeMarks || 0);
      const type = (row.Type || row.type || 'MCQ').toUpperCase();

      if (!body || !answer || !subjectName) {
        errors.push(`Row ${i + 2}: Missing required fields (Question, Answer, or Subject)`);
        continue;
      }

      const subId = subjectMap[subjectName.toLowerCase().trim()];
      if (!subId) {
        errors.push(`Row ${i + 2}: Subject "${subjectName}" not found or disabled`);
        continue;
      }

      const options = [opt1, opt2, opt3, opt4].filter(Boolean).map(String);

      const newQue = new questionModel({
        body,
        options: options.length > 0 ? options : ['True', 'False'], // fallback for TF
        subject: subId,
        marks,
        negativeMarks,
        type,
        answer: String(answer),
        explanation,
        createdBy: req.user ? req.user._id : null
      });

      await newQue.save();
      importCount++;
    }

    res.json({
      success: true,
      message: `Successfully imported ${importCount} questions.`,
      errors
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to import questions' });
  }
};

// 7. Profile Management
const updateProfile = async (req, res) => {
  try {
    const { username, password, email } = req.body;
    const updateData = {};
    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if (password) {
      updateData.password = await tool.hashPassword(password);
    }

    let user;
    if (req.user.usertype) {
      user = await userModel.findByIdAndUpdate(req.user._id, updateData, { new: true });
    } else {
      user = await adminModel.findByIdAndUpdate(req.user._id, updateData, { new: true });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        username: user.username,
        email: user.email || '',
        _id: user._id
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

// 8. Resume & tab switching tracking
const saveExamProgress = async (req, res) => {
  try {
    const { answersheetid, answers, examProgress } = req.body;
    const updateFields = {};
    if (answers) updateFields.answers = answers;
    if (examProgress) updateFields.examProgress = examProgress;

    await answersheetModel.findByIdAndUpdate(answersheetid, updateFields);
    res.json({ success: true, message: 'Progress saved automatically' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to save progress' });
  }
};

const logTabSwitch = async (req, res) => {
  try {
    const { answersheetid } = req.body;
    const answersheet = await answersheetModel.findById(answersheetid);
    if (!answersheet) {
      return res.json({ success: false, message: 'Answersheet not found' });
    }

    const updated = await answersheetModel.findByIdAndUpdate(
      answersheetid,
      {
        $inc: { warningsCount: 1 },
        $push: { tabSwitches: new Date() }
      },
      { new: true }
    );

    res.json({
      success: true,
      warningsCount: updated.warningsCount,
      message: 'Tab switch warning logged!'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to log tab switch warning' });
  }
};

// 9. Admin Management for Super Admin
const getAdmins = async (req, res) => {
  try {
    const admins = await adminModel.find({}, { password: 0 });
    res.json({ success: true, admins });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch admins' });
  }
};

const createAdmin = async (req, res) => {
  try {
    const { username, password, role } = req.body;
    const existing = await adminModel.findOne({ username });
    if (existing) {
      return res.json({ success: false, message: 'Admin username already exists' });
    }

    const hash = await tool.hashPassword(password);
    const newAdmin = new adminModel({
      username,
      password: hash,
      role: role || 'ADMIN'
    });
    await newAdmin.save();

    res.json({ success: true, message: 'Admin user created successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to create admin' });
  }
};

const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.body;
    const admin = await adminModel.findById(id);
    if (admin && admin.username === 'sysadmin') {
      return res.json({ success: false, message: 'Cannot delete the system root admin' });
    }
    await adminModel.findByIdAndDelete(id);
    res.json({ success: true, message: 'Admin deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to delete admin' });
  }
};

// Student stats and certificates
const getStudentAnalytics = async (req, res) => {
  try {
    const studentId = req.user._id;
    const attempts = await answersheetModel.find({ student: studentId, completed: true })
      .populate('test', 'title maxmarks subjects passingPercentage');

    const totalTests = attempts.length;
    let totalScore = 0;
    let totalMaxmarks = 0;
    let passedCount = 0;

    const subjectScores = {}; // Subject progress tracking

    attempts.forEach(att => {
      totalScore += att.score;
      if (att.test) {
        totalMaxmarks += att.test.maxmarks;
        const passingScore = (att.test.maxmarks * (att.test.passingPercentage || 40)) / 100;
        if (att.score >= passingScore) {
          passedCount++;
        }
      }
    });

    const averagePercentage = totalMaxmarks > 0 ? ((totalScore / totalMaxmarks) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      stats: {
        totalTests,
        averagePercentage,
        passedCount,
        failedCount: totalTests - passedCount
      },
      attempts: attempts.map(att => ({
        _id: att._id,
        testTitle: att.test ? att.test.title : 'Deleted Test',
        score: att.score,
        maxmarks: att.test ? att.test.maxmarks : 100,
        percentage: att.test ? ((att.score / att.test.maxmarks) * 100).toFixed(1) : 0,
        passed: att.test ? att.score >= (att.test.maxmarks * (att.test.passingPercentage || 40)) / 100 : false,
        date: att.updatedAt.toISOString().slice(0, 10)
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to fetch student dashboard analytics' });
  }
};

module.exports = {
  getAdminAnalytics,
  getLeaderboard,
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  getNotifications,
  markNotificationRead,
  getAuditLogs,
  bulkImportQuestions,
  updateProfile,
  saveExamProgress,
  logTabSwitch,
  getAdmins,
  createAdmin,
  deleteAdmin,
  getStudentAnalytics
};
