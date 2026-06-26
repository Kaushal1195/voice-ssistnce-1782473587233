const pool = require('../db');

/**
 * @typedef {Object} AIResponse
 * @property {string} ai_question_text - The text of the AI's next question or feedback.
 * @property {string} [ai_question_audio_url] - Optional URL for the audio of the AI's response.
 * @property {string} [ai_feedback_text] - Specific feedback text if the AI is giving feedback.
 * @property {string} [ai_feedback_audio_url] - Optional URL for the audio of the AI's feedback.
 * @property {number} [evaluation_score] - Score for the user's previous answer.
 * @property {Object} [evaluation_details] - Detailed evaluation of the user's previous answer.
 * @property {boolean} [is_final_feedback] - True if this is the final feedback for the interview.
 */

/**
 * Simulates AI logic for selecting the first question for an interview session.
 * In a real system, this would involve more sophisticated logic, potentially
 * considering user profile, difficulty, question categories, etc.
 * @param {string} interviewTypeId - The UUID of the selected interview type.
 * @param {string | null} jobRoleId - The UUID of the selected job role, or null.
 * @returns {Promise<{question_id: string, text: string, audio_url: string | null}>} The first question.
 * @throws {Error} If no questions are found for the given criteria or a database error occurs.
 */
async function selectFirstQuestion(interviewTypeId, jobRoleId) {
  let query = `
    SELECT question_id, text, audio_url
    FROM interview_questions
    WHERE interview_type_id = $1
  `;
  const params = [interviewTypeId];

  if (jobRoleId) {
    query += ` AND job_role_id = $2`;
    params.push(jobRoleId);
  } else {
    query += ` AND job_role_id IS NULL`; // Prioritize general questions if no specific role
  }

  query += ` ORDER BY RANDOM() LIMIT 1`; // Get a random question

  try {
    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      // Throw an error if no questions are found, as indicated by the JSDoc.
      throw new Error('No questions found for the given interview type and job role criteria.');
    }

    return result.rows[0];
  } catch (error) {
    // Catch and re-throw database errors to ensure proper error handling upstream.
    console.error('Error selecting first question:', error.message);
    throw new Error(`Failed to select first question due to a database error: ${error.message}`);
  }
}

// Export the function for use in other modules.
module.exports = {
  selectFirstQuestion,
};
