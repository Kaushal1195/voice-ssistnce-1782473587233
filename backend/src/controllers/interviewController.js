const pool = require('../db');
const interviewService = require('../services/interviewService');

/**
 * @desc Get all available interview types
 * @route GET /api/interview-types
 * @access Public (or Private, depending on design choice)
 */
const getInterviewTypes = async (req, res) => {
  try {
    const result = await pool.query('SELECT interview_type_id, name, description FROM interview_types ORDER BY name');
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching interview types:', error.message);
    res.status(500).json({ message: 'Server error while fetching interview types.' });
  }
};

/**
 * @desc Get all available job roles
 * @route GET /api/job-roles
 * @access Public (or Private, depending on design choice)
 */
const getJobRoles = async (req, res) => {
  try {
    const result = await pool.query('SELECT job_role_id, name, description FROM job_roles ORDER BY name');
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching job roles:', error.message);
    res.status(500).json({ message: 'Server error while fetching job roles.' });
  }
};

/**
 * @desc Start a new mock interview session
 * @route POST /api/interviews/start
 * @access Private
 */
const startInterviewSession = async (req, res) => {
  const { user_id } = req.user;
  const { interview_type_id, job_role_id, settings } = req.body;

  if (!interview_type_id) {
    return res.status(400).json({ message: 'Interview type is required to start a session.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Create a new interview session
    const sessionResult = await client.query(
      `INSERT INTO interview_sessions (user_id, interview_type_id, job_role_id, settings)
       VALUES ($1, $2, $3, $4) RETURNING session_id, started_at`,
      [user_id, interview_type_id, job_role_id || null, settings || {}]
    );
    const sessionId = sessionResult.rows[0].session_id;

    // 2. Select the first question using the service
    const firstQuestion = await interviewService.selectFirstQuestion(interview_type_id, job_role_id);

    // 3. Record the first interaction (AI asking question)
    const interactionResult = await client.query(
      `INSERT INTO interview_session_interactions (session_id, sequence_number, original_question_id, ai_question_text, ai_question_audio_url, interaction_start_time)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING interaction_id, ai_question_text, ai_question_audio_url`,
      [sessionId, 1, firstQuestion.question_id, firstQuestion.text, firstQuestion.audio_url]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Interview session started successfully.',
      session_id: sessionId,
      first_interaction: interactionResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error starting interview session:', error.message);
    res.status(500).json({ message: 'Server error while starting interview session.' });
  } finally {
    client.release();
  }
};

/**
 * @desc User responds to a question, AI processes and generates next interaction
 * @route POST /api/interviews/:sessionId/respond
 * @access Private
 */
const respondToQuestion = async (req, res) => {
  const { user_id } = req.user;
  const { sessionId } = req.params;
  const { interaction_id, user_response_transcript, user_response_audio_url } = req.body;

  if (!interaction_id || !user_response_transcript) {
    return res.status(400).json({ message: 'Interaction ID and user response transcript are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verify session ownership and status
    const sessionResult = await client.query(
      'SELECT status FROM interview_sessions WHERE session_id = $1 AND user_id = $2',
      [sessionId, user_id]
    );
    if (sessionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Interview session not found or not authorized.' });
    }
    if (sessionResult.rows[0].status !== 'in_progress') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Interview session is not in progress.' });
    }

    // 2. Get the current interaction details (the question the user just answered)
    const currentInteractionResult = await client.query(
      'SELECT original_question_id, sequence_number FROM interview_session_interactions WHERE interaction_id = $1 AND session_id = $2',
      [interaction_id, sessionId]
    );
    if (currentInteractionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Current interaction not found.' });
    }
    const { original_question_id, sequence_number } = currentInteractionResult.rows[0];

    // 3. Simulate AI evaluation and next response generation
    const aiResponse = await interviewService.evaluateAndGenerateNext(
      original_question_id,
      user_response_transcript,
      sequence_number
    );

    // 4. Update the current interaction with user's response and AI's evaluation
    await client.query(
      `UPDATE interview_session_interactions
       SET user_response_audio_url = $1,
           user_response_transcript = $2,
           user_response_nlu_data = $3,
           ai_feedback_text = $4,
           ai_feedback_audio_url = $5,
           evaluation_score = $6,
           evaluation_details = $7,
           user_response_end_time = CURRENT_TIMESTAMP,
           ai_response_start_time = CURRENT_TIMESTAMP,
           ai_response_end_time = CURRENT_TIMESTAMP, -- Simulate immediate response
           latency_ms = EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - user_response_end_time)) * 1000
       WHERE interaction_id = $8`,
      [
        user_response_audio_url || null,
        user_response_transcript,
        {}, // Placeholder for NLU data
        aiResponse.ai_feedback_text,
        aiResponse.ai_feedback_audio_url,
        aiResponse.evaluation_score,
        aiResponse.evaluation_details,
        interaction_id,
      ]
    );

    let nextInteraction = null;
    if (!aiResponse.is_final_feedback) {
      // 5. Create a new interaction for the AI's next question
      const nextSequenceNumber = sequence_number + 1;
      const nextInteractionResult = await client.query(
        `INSERT INTO interview_session_interactions (session_id, sequence_number, original_question_id, ai_question_text, ai_question_audio_url, interaction_start_time)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING interaction_id, ai_question_text, ai_question_audio_url`,
        [
          sessionId,
          nextSequenceNumber,
          // If aiResponse.ai_question_text is a new question, it should have a question_id.
          // For now, we'll assume it's a predefined question or null if dynamically generated.
          original_question_id, // Placeholder: In a real system, this would be the ID of the *new* question
          aiResponse.ai_question_text,
          aiResponse.ai_question_audio_url,
        ]
      );
      nextInteraction = nextInteractionResult.rows[0];
    } else {
      // If it's final feedback, update session status
      const { overall_score, overall_feedback_summary } = await interviewService.generateOverallFeedback(sessionId);
      await client.query(
        `UPDATE interview_sessions
         SET status = 'completed',
             ended_at = CURRENT_TIMESTAMP,
             overall_score = $1,
             overall_feedback_summary = $2
         WHERE session_id = $3`,
        [overall_score, overall_feedback_summary, sessionId]
      );
    }

    await client.query('COMMIT');

    res.status(200).json({
      message: aiResponse.is_final_feedback ? 'Interview session concluded.' : 'Response processed, next question generated.',
      current_interaction_feedback: {
        ai_feedback_text: aiResponse.ai_feedback_text,
        ai_feedback_audio_url: aiResponse.ai_feedback_audio_url,
        evaluation_score: aiResponse.evaluation_score,
        evaluation_details: aiResponse.evaluation_details,
      },
      next_interaction: nextInteraction,
      is_final_feedback: aiResponse.is_final_feedback,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error responding to question:', error.message);
    res.status(500).json({ message: 'Server error while processing response.' });
  } finally {
    client.release();
  }
};

/**
 * @desc Explicitly end an interview session
 * @route POST /api/interviews/:sessionId/end
 * @access Private
 */
const endInterviewSession = async (req, res) => {
  const { user_id } = req.user;
  const { sessionId } = req.params;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const sessionResult = await client.query(
      'SELECT status FROM interview_sessions WHERE session_id = $1 AND user_id = $2',
      [sessionId, user_id]
    );

    if (sessionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Interview session not found or not authorized.' });
    }

    if (sessionResult.rows[0].status === 'completed' || sessionResult.rows[0].status === 'aborted') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Interview session is already concluded.' });
    }

    const { overall_score, overall_feedback_summary } = await interviewService.generateOverallFeedback(sessionId);

    await client.query(
      `UPDATE interview_sessions
       SET status = 'completed',
           ended_at = CURRENT_TIMESTAMP,
           overall_score = $1,
           overall_feedback_summary = $2
       WHERE session_id = $3 RETURNING session_id`,
      [overall_score, overall_feedback_summary, sessionId]
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: 'Interview session ended and feedback generated.',
      session_id: sessionId,
      overall_score,
      overall_feedback_summary,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error ending interview session:', error.message);
    res.status(500).json({ message: 'Server error while ending interview session.' });
  } finally {
    client.release();
  }
};

/**
 * @desc Get a list of all interview sessions for the logged-in user
 * @route GET /api/interviews
 * @access Private
 */
const getInterviewHistory = async (req, res) => {
  const { user_id } = req.user;

  try {
    const result = await pool.query(
      `SELECT
         s.session_id,
         s.started_at,
         s.ended_at,
         s.status,
         s.overall_score,
         it.name AS interview_type_name,
         jr.name AS job_role_name
       FROM interview_sessions s
       JOIN interview_types it ON s.interview_type_id = it.interview_type_id
       LEFT JOIN job_roles jr ON s.job_role_id = jr.job_role_id
       WHERE s.user_id = $1
       ORDER BY s.started_at DESC`,
      [user_id]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching interview history:', error.message);
    res.status(500).json({ message: 'Server error while fetching interview history.' });
  }
};

/**
 * @desc Get detailed report for a specific interview session
 * @route GET /api/interviews/:sessionId
 * @access Private
 */
const getInterviewReport = async (req, res) => {
  const { user_id } = req.user;
  const { sessionId } = req.params;

  try {
    // Fetch session details
    const sessionResult = await pool.query(
      `SELECT
         s.session_id,
         s.started_at,
         s.ended_at,
         s.status,
         s.overall_score,
         s.overall_feedback_summary,
         s.settings,
         it.name AS interview_type_name,
         jr.name AS job_role_name
       FROM interview_sessions s
       JOIN interview_types it ON s.interview_type_id = it.interview_type_id
       LEFT JOIN job_roles jr ON s.job_role_id = jr.job_role_id
       WHERE s.session_id = $1 AND s.user_id = $2`,
      [sessionId, user_id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Interview session not found or not authorized.' });
    }

    const session = sessionResult.rows[0];

    // Fetch all interactions for the session
    const interactionsResult = await pool.query(
      `SELECT
         interaction_id,
         sequence_number,
         ai_question_text,
         ai_question_audio_url,
         user_response_transcript,
         user_response_audio_url,
         ai_feedback_text,
         evaluation_score,
         evaluation_details,
         interaction_start_time,
         user_response_end_time,
         ai_response_end_time,
         latency_ms
       FROM interview_session_interactions
       WHERE session_id = $1
       ORDER BY sequence_number ASC`,
      [sessionId]
    );

    res.status(200).json({
      session_details: session,
      interactions: interactionsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching interview report:', error.message);
    res.status(500).json({ message: 'Server error while fetching interview report.' });
  }
};

module.exports = {
  getInterviewTypes,
  getJobRoles,
  startInterviewSession,
  respondToQuestion,
  endInterviewSession,
  getInterviewHistory,
  getInterviewReport,
};
