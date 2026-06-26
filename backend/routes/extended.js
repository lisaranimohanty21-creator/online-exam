const express = require('express');
const router = express.Router();
const multer = require('multer');
const passport = require('../services/passportconf');

// Setup multer memory storage for file imports
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const extendedService = require('../services/extended');

// Helper to authenticate both admins and users (students/teachers)
const authAdmin = passport.authenticate('admin-token', { session: false });
const authUser = passport.authenticate('user-token', { session: false });

// 1. Profile management (Admin / Student / Teacher)
router.post('/profile/update', (req, res, next) => {
  // Try admin-token first, if not authenticated, try user-token
  passport.authenticate('admin-token', { session: false }, (err, admin) => {
    if (admin) {
      req.user = admin;
      return extendedService.updateProfile(req, res, next);
    }
    passport.authenticate('user-token', { session: false }, (err, user) => {
      if (user) {
        req.user = user;
        return extendedService.updateProfile(req, res, next);
      }
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    })(req, res, next);
  })(req, res, next);
});

// 2. Announcements (Public or Role-specific)
router.get('/announcements', extendedService.getAnnouncements);
router.post('/announcements/create', (req, res, next) => {
  // Admin or Teacher can create announcements
  passport.authenticate('admin-token', { session: false }, (err, admin) => {
    if (admin) {
      req.user = admin;
      return extendedService.createAnnouncement(req, res, next);
    }
    passport.authenticate('user-token', { session: false }, (err, user) => {
      if (user && user.usertype === 'TEACHER') {
        req.user = user;
        return extendedService.createAnnouncement(req, res, next);
      }
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    })(req, res, next);
  })(req, res, next);
});

router.post('/announcements/delete', (req, res, next) => {
  passport.authenticate('admin-token', { session: false }, (err, admin) => {
    if (admin) {
      return extendedService.deleteAnnouncement(req, res, next);
    }
    passport.authenticate('user-token', { session: false }, (err, user) => {
      if (user && user.usertype === 'TEACHER') {
        return extendedService.deleteAnnouncement(req, res, next);
      }
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    })(req, res, next);
  })(req, res, next);
});

// 3. Notifications (Authenticated user)
router.get('/notifications', authUser, extendedService.getNotifications);
router.post('/notifications/read', authUser, extendedService.markNotificationRead);

// 4. Leaderboard (Any authenticated user)
router.get('/leaderboard', (req, res, next) => {
  passport.authenticate('admin-token', { session: false }, (err, admin) => {
    if (admin) return extendedService.getLeaderboard(req, res, next);
    passport.authenticate('user-token', { session: false }, (err, user) => {
      if (user) return extendedService.getLeaderboard(req, res, next);
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    })(req, res, next);
  })(req, res, next);
});

// 5. Exam taking helper endpoints (Student only)
router.post('/exam/progress', authUser, extendedService.saveExamProgress);
router.post('/exam/warn', authUser, extendedService.logTabSwitch);

// 6. Admin Analytics
router.get('/admin/analytics', authAdmin, extendedService.getAdminAnalytics);
router.get('/admin/audit-logs', authAdmin, extendedService.getAuditLogs);

// 7. Super Admin: Admin user management
router.get('/admin/admins', authAdmin, (req, res, next) => {
  if (req.user && req.user.role === 'SUPER_ADMIN') {
    return extendedService.getAdmins(req, res, next);
  }
  return res.status(403).json({ success: false, message: 'Access Denied: Super Admin only' });
});

router.post('/admin/admins/create', authAdmin, (req, res, next) => {
  if (req.user && req.user.role === 'SUPER_ADMIN') {
    return extendedService.createAdmin(req, res, next);
  }
  return res.status(403).json({ success: false, message: 'Access Denied: Super Admin only' });
});

router.post('/admin/admins/delete', authAdmin, (req, res, next) => {
  if (req.user && req.user.role === 'SUPER_ADMIN') {
    return extendedService.deleteAdmin(req, res, next);
  }
  return res.status(403).json({ success: false, message: 'Access Denied: Super Admin only' });
});

// 8. Bulk import questions (Admin or Teacher)
router.post('/questions/import', upload.single('file'), (req, res, next) => {
  passport.authenticate('admin-token', { session: false }, (err, admin) => {
    if (admin) {
      req.user = admin;
      return extendedService.bulkImportQuestions(req, res, next);
    }
    passport.authenticate('user-token', { session: false }, (err, user) => {
      if (user && user.usertype === 'TEACHER') {
        req.user = user;
        return extendedService.bulkImportQuestions(req, res, next);
      }
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    })(req, res, next);
  })(req, res, next);
});

// 9. Student analytics
router.get('/student/analytics', authUser, extendedService.getStudentAnalytics);

module.exports = router;
