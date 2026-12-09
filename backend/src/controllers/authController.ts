import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/emailService';

// Helper function: Generate a signed JWT token
export const generateToken = (userId: string, role: string): string => {
  const secret = process.env.JWT_SECRET || 'fallback_secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign({ id: userId, role }, secret, { expiresIn: expiresIn as any });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Basic validation
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }

    // 2. Security: Public registration allows 'student', 'parent', or 'teacher' (never 'admin')
    // Teachers start with isApproved: false until verified by an Admin
    let assignedRole: 'student' | 'parent' | 'teacher' = 'student';
    if (role === 'parent') {
      assignedRole = 'parent';
    } else if (role === 'teacher') {
      assignedRole = 'teacher';
    }
    const isApproved = assignedRole !== 'teacher';

    // 3. Check if user already exists
    const existingUser = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      res.status(409).json({ error: 'A user with this email already exists' });
      return;
    }

    // 4. Hash password securely (10 salt rounds)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 5. Generate email verification token (24h expiry)
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // 6. Create user in PostgreSQL
    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: assignedRole,
      isActive: true,
      isEmailVerified: false,
      isApproved,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    // 7. Dispatch verification email (SMTP or dev console link)
    try {
      await sendVerificationEmail(newUser.get('email'), newUser.get('name'), verificationToken);
    } catch (emailErr) {
      console.error('Failed to send verification email:', emailErr);
    }

    res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      message: 'Account created! Please verify your email before signing in.',
      user: {
        id: newUser.get('id'),
        name: newUser.get('name'),
        email: newUser.get('email'),
        role: newUser.get('role'),
        avatar: newUser.get('avatar'),
        isEmailVerified: false,
        isApproved,
      },
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
};

// @desc    Verify user email via token
// @route   GET /api/auth/verify-email?token=...
// @access  Public
export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      res.status(400).json({ success: false, error: 'Verification token is required' });
      return;
    }

    const user = await User.findOne({
      where: {
        emailVerificationToken: token,
        emailVerificationExpires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        error: 'Verification link is invalid or has expired. Please request a new one.',
      });
      return;
    }

    await user.update({
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    });

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! You can now sign in.',
    });
  } catch (error) {
    console.error('Verify Email Error:', error);
    res.status(500).json({ success: false, error: 'Failed to verify email' });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
export const resendVerification = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }

    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user) {
      res.status(200).json({
        success: true,
        message: 'If that email exists and is unverified, a new verification link has been sent.',
      });
      return;
    }

    if (user.get('isEmailVerified')) {
      res.status(400).json({ success: false, error: 'This email is already verified.' });
      return;
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await user.update({
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    await sendVerificationEmail(user.get('email'), user.get('name'), verificationToken);

    res.status(200).json({
      success: true,
      message: 'A new verification link has been sent to your email.',
    });
  } catch (error) {
    console.error('Resend Verification Error:', error);
    res.status(500).json({ success: false, error: 'Failed to resend verification email' });
  }
};

// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      res.status(400).json({ success: false, error: 'Email address is required' });
      return;
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });

    // Always return generic 200 to prevent account enumeration
    if (!user) {
      res.status(200).json({
        success: true,
        message: 'If an account matches that email, a password reset link has been sent.',
      });
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await user.update({
      passwordResetToken: resetToken,
      passwordResetExpires: resetExpires,
    });

    try {
      await sendPasswordResetEmail(user.get('email'), user.get('name'), resetToken);
    } catch (emailErr) {
      console.error('Failed to send password reset email:', emailErr);
    }

    res.status(200).json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({ success: false, error: 'Failed to process password reset request' });
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, password } = req.body;

    if (!token || typeof token !== 'string') {
      res.status(400).json({ success: false, error: 'Reset token is required' });
      return;
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long',
      });
      return;
    }

    const user = await User.findOne({
      where: {
        passwordResetToken: token,
        passwordResetExpires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        error: 'Password reset link is invalid or has expired.',
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await user.update({
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
    });

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully! You can now sign in.',
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
};

// @desc    Authenticate user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 1. Validation: Ensure both fields are provided
    if (!email || !password) {
      res.status(400).json({ error: 'Please provide both email and password' });
      return;
    }

    // 2. Find user by email
    const user = await User.findOne({ where: { email: email.toLowerCase() } });

    // 3. Check if user exists AND password matches
    if (!user || !(await bcrypt.compare(password, user.get('password')))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // 4. Check if the account is active
    if (!user.get('isActive')) {
      res.status(403).json({ error: 'Your account has been deactivated. Please contact an admin.' });
      return;
    }

    // 5. Enforce email verification before login
    if (!user.get('isEmailVerified')) {
      res.status(403).json({
        error: 'Please verify your email address before signing in. Check your inbox or backend console.',
        errorCode: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    // 6. Generate fresh JWT token
    const token = generateToken(user.get('id'), user.get('role'));

    // 7. Return response with user data (excluding password)
    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.get('id'),
        name: user.get('name'),
        email: user.get('email'),
        role: user.get('role'),
        avatar: user.get('avatar'),
        isApproved: user.get('isApproved'),
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
};

// @desc    Get currently logged-in user profile
// @route   GET /api/auth/me
// @access  Private (Protected by token)
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('GetMe Error:', error);
    res.status(500).json({ error: 'Server error retrieving user profile' });
  }
};
