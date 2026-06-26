const pool = require('../db');

/**
 * @desc Update user profile data
 * @route PUT /api/users/profile
 * @access Private
 */
const updateUserProfile = async (req, res) => {
  const { user_id } = req.user; // User ID from authenticated token
  const { profile_data } = req.body; // New profile data (e.g., target_job_roles, industries)

  if (!profile_data || typeof profile_data !== 'object') {
    return res.status(400).json({ message: 'Invalid profile data provided.' });
  }

  try {
    // Fetch current profile data to merge
    const currentUserResult = await pool.query(
      'SELECT profile_data FROM users WHERE user_id = $1',
      [user_id]
    );

    if (currentUserResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const currentProfileData = currentUserResult.rows[0].profile_data || {};
    const updatedProfileData = { ...currentProfileData, ...profile_data };

    const result = await pool.query(
      'UPDATE users SET profile_data = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 RETURNING user_id, username, email, profile_data',
      [updatedProfileData, user_id]
    );

    res.status(200).json({
      message: 'Profile updated successfully.',
      user: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating user profile:', error.message);
    res.status(500).json({ message: 'Server error while updating profile.' });
  }
};

module.exports = {
  updateUserProfile,
};
