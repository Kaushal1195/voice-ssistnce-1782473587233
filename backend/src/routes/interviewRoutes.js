const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getInterviewTypes,
  getJobRoles,
  startInterviewSession,
  respondToQuestion,
  endInterviewSession,
  getInterviewHistory,
  getInterviewReport,
} = require('../controllers/interviewController');

const router = express.Router();

// Public routes for fetching interview setup data
router.get('/interview-types', getInterviewTypes);
router.get('/job-roles', getJobRoles);

// Protected routes for interview sessions
router.post('/interviews/start', protect, startInterviewSession);
router.post('/interviews/:sessionId/respond', protect, respondToQuestion);
router.post('/interviews/:sessionId/end', protect, endInterviewSession);
router.get('/interviews', protect, getInterviewHistory); // Get all user's interviews
router.get('/interviews/:sessionId', protect, getInterviewReport); // Get detailed report for a specific interview

module.exports = router;
