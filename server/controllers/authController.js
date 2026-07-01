const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { generateToken } = require('../utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

/**
 * Register a new user
 */
const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create verification token
    const verificationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    // Create User & Profile
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        verificationToken,
        profile: {
          create: {
            theme: 'dark',
            timezone: 'UTC',
            notificationSettings: {
              emailAlerts: true,
              inAppAlerts: true,
              failedAlerts: true,
              weeklyReport: true
            }
          }
        }
      },
      include: { profile: true }
    });

    // Send verification email (non-blocking)
    sendVerificationEmail(email, verificationToken).catch(err => console.error('Verification email error:', err.message));

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: newUser.id,
        action: 'USER_REGISTER',
        details: `User registered with email: ${email}`,
        ipAddress: req.ip
      }
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please check your email to verify your account.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log in an existing user
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true }
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Verify status
    if (user.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact admin.' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Generate JWT
    const token = generateToken({ id: user.id, email: user.email, role: user.role });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'USER_LOGIN',
        details: `User logged in successfully: ${email}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify email token
 */
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification token is required.' });
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification token.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null
      }
    });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'EMAIL_VERIFIED',
        details: `Email verified successfully.`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! You can now log in.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Request Password Reset
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Avoid revealing that user doesn't exist
      return res.status(200).json({
        success: true,
        message: 'If a matching email exists, a password reset link has been sent.'
      });
    }

    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    // Save token as verificationToken temporarily
    await prisma.user.update({
      where: { id: user.id },
      data: { verificationToken: resetToken }
    });

    // Send reset email
    sendPasswordResetEmail(email, resetToken).catch(err => console.error('Reset password email error:', err.message));

    res.status(200).json({
      success: true,
      message: 'Password reset link has been dispatched to your email address.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset password using token
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        verificationToken: null
      }
    });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'PASSWORD_RESET',
        details: `Password reset successfully.`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now log in.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mock Google Sign-In / Login
 */
const googleLogin = async (req, res, next) => {
  try {
    const { credential, email, name, avatar } = req.body;

    if (!email || !name) {
      return res.status(400).json({ success: false, message: 'Email and name are required for OAuth sign-in.' });
    }

    let user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true }
    });

    if (!user) {
      // Create random password since login is OAuth
      const salt = await bcrypt.genSalt(10);
      const randomPassword = await bcrypt.hash(Math.random().toString(36), salt);

      user = await prisma.user.create({
        data: {
          email,
          password: randomPassword,
          isVerified: true,
          profile: {
            create: {
              avatar: avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
              theme: 'dark',
              timezone: 'UTC',
              notificationSettings: {
                emailAlerts: true,
                inAppAlerts: true,
                failedAlerts: true,
                weeklyReport: true
              }
            }
          }
        },
        include: { profile: true }
      });

      // Log creation
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: 'USER_OAUTH_REGISTER',
          details: `User registered via Google OAuth: ${email}`,
          ipAddress: req.ip
        }
      });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Your account is suspended.' });
    }

    const token = generateToken({ id: user.id, email: user.email, role: user.role });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'USER_OAUTH_LOGIN',
        details: `User logged in via Google OAuth: ${email}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Logged in with Google successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current logged in user context
 */
const getCurrentUser = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { profile: true }
    });

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Profile details
 */
const updateProfile = async (req, res, next) => {
  try {
    const { bio, phone, company, timezone, notificationSettings } = req.body;

    const updatedProfile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        bio,
        phone,
        company,
        timezone,
        notificationSettings: notificationSettings ? JSON.parse(JSON.stringify(notificationSettings)) : undefined
      }
    });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'PROFILE_UPDATE',
        details: 'User updated profile details.',
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: updatedProfile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload profile avatar
 */
const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file.' });
    }

    // File URL (relative to root)
    const avatarUrl = `/uploads/${req.file.filename}`;

    const updatedProfile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: { avatar: avatarUrl }
    });

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully.',
      avatar: avatarUrl
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change profile password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide current and new passwords.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'PASSWORD_CHANGE',
        details: 'User changed password inside profile management.',
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  verifyEmail,
  forgotPassword,
  resetPassword,
  googleLogin,
  getCurrentUser,
  updateProfile,
  uploadAvatar,
  changePassword
};
