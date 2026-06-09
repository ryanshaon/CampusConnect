import { Router } from 'express';
// Note: We use '.js' for local imports (models and middleware) in ES Modules
import User from '../models/User.js';
import auth from '../middleware/auth.js'; 

const router = Router();

// Get current user profile
/**
 * @route GET /api/users/me
 * @desc Get current authenticated user's profile
 * @access Private
 */
router.get('/me', auth, async (req, res) => {
  try {
    // req.userId is set by the 'auth' middleware after token verification
    const user = await User.findById(req.userId)
      .select('-password') // Exclude password from the response
      .populate('eventsJoined')
      .populate('clubsJoined')
      .populate('eventsHosted')
      .populate('clubsHosted');
    
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    res.json(user);
  } catch (err) {
    console.error('Error fetching user profile (GET /me):', err);
    res.status(500).json({ error: 'Server Error: Failed to fetch user profile.' });
  }
});

// Get user by ID
/**
 * @route GET /api/users/:id
 * @desc Get public profile details of a user by ID
 * @access Public
 */
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -eventsHosted -clubsHosted') // Select fields appropriate for a public profile view
      .populate('eventsJoined')
      .populate('clubsJoined');
    
    if (!user) return res.status(404).json({ msg: 'User not found' });
    
    res.json(user);
  } catch (err) {
    // Handle Mongoose casting errors (e.g., invalid ID format)
    if (err.kind === 'ObjectId') {
        return res.status(400).json({ msg: 'Invalid user ID format' });
    }
    console.error('Error fetching user by ID (GET /:id):', err);
    res.status(500).json({ error: 'Server Error: Failed to fetch user data.' });
  }
});

// Update user profile
/**
 * @route PUT /api/users/me
 * @desc Update current authenticated user's profile
 * @access Private
 */
router.put('/me', auth, async (req, res) => {
  try {
    const { name, bio, avatar } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.userId,
      { name, bio, avatar },
      { new: true, runValidators: true } // runValidators ensures schema validations run on update
    ).select('-password');

    if (!user) {
        return res.status(404).json({ msg: 'User not found for update.' });
    }

    res.json(user);
  } catch (err) {
    console.error('Error updating user profile (PUT /me):', err);
    if (err.name === 'ValidationError') {
        return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Server Error: Failed to update user profile.' });
  }
});

export default router;
