import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateToken } from '../utils/generateToken.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
    '+password'
  );

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id.toString());
  res.json({
    token,
    user: user.toSafeObject(),
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

export const logout = asyncHandler(async (req, res) => {
  // JWT is stateless; the client clears its token. Endpoint exists for symmetry.
  res.json({ message: 'Logged out' });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');

  if (!user) throw new ApiError(404, 'User not found');

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (!trimmed) throw new ApiError(400, 'Name cannot be empty');
    user.name = trimmed;
  }

  if (email !== undefined) {
    const normalized = String(email).toLowerCase().trim();
    if (!normalized) throw new ApiError(400, 'Email cannot be empty');
    user.email = normalized;
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password');
    }
    const isMatch = await user.comparePassword(String(currentPassword));
    if (!isMatch) {
      throw new ApiError(401, 'Current password is incorrect');
    }
    if (String(newPassword).length < 8) {
      throw new ApiError(400, 'New password must be at least 8 characters');
    }
    user.password = String(newPassword);
  }

  await user.save();
  res.json({ user: user.toSafeObject() });
});
