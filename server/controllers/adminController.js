const prisma = require('../config/db');

/**
 * Get all users with searching, role filtering and pagination (ADMIN only)
 */
const getUsers = async (req, res, next) => {
  try {
    const { search, role, page = 1, limit = 10 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {};

    if (role) {
      where.role = role.toUpperCase();
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        {
          profile: {
            company: { contains: search, mode: 'insensitive' }
          }
        }
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: { profile: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    // Exclude password hashes from response
    const sanitizedUsers = users.map(u => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / take),
      users: sanitizedUsers
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Suspend / Activate user status (ADMIN only)
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['ACTIVE', 'SUSPENDED'].includes(status.toUpperCase())) {
      return res.status(400).json({ success: false, message: 'Invalid status value. Must be ACTIVE or SUSPENDED.' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot change your own administrative status.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { status: status.toUpperCase() },
      select: { id: true, email: true, status: true }
    });

    // Log administrative action
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'ADMIN_USER_STATUS_UPDATE',
        details: `Updated status of user ${user.email} to ${status.toUpperCase()}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: `User account status updated to ${status.toUpperCase()}.`,
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

/**
 * View global system audit logs (ADMIN only)
 */
const getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 15 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [total, logs] = await Promise.all([
      prisma.activityLog.count(),
      prisma.activityLog.findMany({
        include: {
          user: {
            select: { email: true, role: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / take),
      logs
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Monitor all users scheduled posts (ADMIN only)
 */
const getScheduledPostsMonitor = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [total, scheduled] = await Promise.all([
      prisma.scheduledPost.count({ where: { isPublished: false } }),
      prisma.scheduledPost.findMany({
        where: { isPublished: false },
        include: {
          post: {
            include: {
              user: {
                select: { email: true }
              }
            }
          }
        },
        orderBy: { scheduledAt: 'asc' },
        skip,
        take
      })
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / take),
      scheduled
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  updateUserStatus,
  getActivityLogs,
  getScheduledPostsMonitor
};
