const prisma = require('../config/db');
const { publishToPlatform, generateMetricsMock } = require('../services/socialApiMock');

/**
 * Get all posts with pagination, search, status/platform filters, and sorting
 */
const getPosts = async (req, res, next) => {
  try {
    const { search, platform, status, sortBy = 'createdAt', order = 'desc', page = 1, limit = 10 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Build conditions object
    const where = {
      userId: req.user.id
    };

    // Platform filtering (since it's a JSON array, we can use string match or JSON query, but here we search strings)
    // To make it simple and database platform-agnostic, we can fetch matching records
    // Or filter via database path. Let's do a simple Prisma text query
    if (platform) {
      where.platforms = {
        path: '$',
        array_contains: platform.toUpperCase()
      };
    }

    if (status) {
      where.status = status.toUpperCase();
    }

    if (search) {
      where.content = {
        contains: search,
        mode: 'insensitive'
      };
    }

    // Retrieve count and records in parallel
    const [total, posts] = await Promise.all([
      prisma.post.count({ where }),
      prisma.post.findMany({
        where,
        include: {
          scheduledPost: true,
          analytics: true
        },
        orderBy: {
          [sortBy]: order.toLowerCase() === 'asc' ? 'asc' : 'desc'
        },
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
      posts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get calendar posts list bounded by date ranges
 */
const getCalendarPosts = async (req, res, next) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({ success: false, message: 'Start and end date range parameters are required.' });
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    const posts = await prisma.post.findMany({
      where: {
        userId: req.user.id,
        OR: [
          // Scheduled dates in range
          {
            scheduledPost: {
              scheduledAt: {
                gte: startDate,
                lte: endDate
              }
            }
          },
          // Published dates in range
          {
            status: 'PUBLISHED',
            createdAt: {
              gte: startDate,
              lte: endDate
            }
          }
        ]
      },
      include: {
        scheduledPost: true,
        analytics: true
      },
      orderBy: { createdAt: 'asc' }
    });

    res.status(200).json({
      success: true,
      posts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get scheduled queue
 */
const getScheduledQueue = async (req, res, next) => {
  try {
    const queue = await prisma.scheduledPost.findMany({
      where: {
        isPublished: false,
        post: {
          userId: req.user.id,
          status: 'SCHEDULED'
        }
      },
      include: {
        post: true
      },
      orderBy: { scheduledAt: 'asc' }
    });

    res.status(200).json({
      success: true,
      queue
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single post details
 */
const getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await prisma.post.findFirst({
      where: { id, userId: req.user.id },
      include: {
        scheduledPost: true,
        analytics: true
      }
    });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    res.status(200).json({
      success: true,
      post
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Compose & Create a new post (Immediate publication, draft, or schedule)
 */
const createPost = async (req, res, next) => {
  try {
    const { content, platforms, mediaUrls = [], status = 'DRAFT', scheduledAt } = req.body;

    const parsedPlatforms = typeof platforms === 'string' ? JSON.parse(platforms) : platforms;
    const parsedMediaUrls = typeof mediaUrls === 'string' ? JSON.parse(mediaUrls) : mediaUrls;

    let finalStatus = status.toUpperCase();

    // Verify user has connected social channels for the selected platforms
    const userAccounts = await prisma.socialAccount.findMany({
      where: { userId: req.user.id }
    });
    const connectedPlatforms = userAccounts.map(a => a.platform);

    for (const plat of parsedPlatforms) {
      if (!connectedPlatforms.includes(plat)) {
        return res.status(400).json({
          success: false,
          message: `Please connect your ${plat} channel first before posting to it.`
        });
      }
    }

    // Handle Immediate Publishing
    if (finalStatus === 'PUBLISHED') {
      let publishErrors = [];
      let successPlatforms = [];

      // Loop publishing to each channel
      for (const plat of parsedPlatforms) {
        try {
          await publishToPlatform(plat, content, parsedMediaUrls);
          successPlatforms.push(plat);
        } catch (err) {
          publishErrors.push(`${plat}: ${err.message}`);
        }
      }

      if (publishErrors.length === parsedPlatforms.length) {
        // All platforms failed
        finalStatus = 'FAILED';
        const post = await prisma.post.create({
          data: {
            userId: req.user.id,
            content,
            platforms: parsedPlatforms,
            mediaUrls: parsedMediaUrls,
            status: 'FAILED',
            scheduledPost: {
              create: {
                scheduledAt: new Date(),
                isPublished: false,
                errorMessage: publishErrors.join(' | '),
                failedAttempts: 1
              }
            }
          }
        });

        await prisma.notification.create({
          data: {
            userId: req.user.id,
            title: 'Posting Failed',
            message: `Publishing immediate post failed on all platforms.`,
            type: 'FAILED'
          }
        });

        return res.status(200).json({
          success: false,
          message: `Posting failed on all networks. Errors: ${publishErrors.join(' | ')}`,
          post
        });
      } else {
        // success or partial success
        const post = await prisma.post.create({
          data: {
            userId: req.user.id,
            content,
            platforms: parsedPlatforms,
            mediaUrls: parsedMediaUrls,
            status: publishErrors.length > 0 ? 'FAILED' : 'PUBLISHED'
          }
        });

        // Seed simulated analytics metrics
        const overallMetrics = { impressions: 0, reach: 0, engagement: 0, likes: 0, comments: 0, shares: 0 };
        for (const plat of successPlatforms) {
          const metrics = generateMetricsMock(plat);
          overallMetrics.impressions += metrics.impressions;
          overallMetrics.reach += metrics.reach;
          overallMetrics.engagement += metrics.engagement;
          overallMetrics.likes += metrics.likes;
          overallMetrics.comments += metrics.comments;
          overallMetrics.shares += metrics.shares;
        }

        await prisma.analytics.create({
          data: {
            postId: post.id,
            ...overallMetrics,
            date: new Date()
          }
        });

        // Add Notification
        await prisma.notification.create({
          data: {
            userId: req.user.id,
            title: 'Post Published Successfully',
            message: `Successfully posted to ${successPlatforms.join(', ')}.` + (publishErrors.length > 0 ? ` Failed on: ${publishErrors.join(', ')}` : ''),
            type: publishErrors.length > 0 ? 'WARNING' : 'SUCCESS'
          }
        });

        await prisma.activityLog.create({
          data: {
            userId: req.user.id,
            action: 'POST_PUBLISH_IMMEDIATE',
            details: `Post published immediately to ${successPlatforms.join(', ')}`
          }
        });

        return res.status(201).json({
          success: true,
          message: `Post processed successfully.` + (publishErrors.length > 0 ? ` Errors: ${publishErrors.join(', ')}` : ''),
          post
        });
      }
    }

    // Handle Scheduled Post
    if (finalStatus === 'SCHEDULED') {
      const post = await prisma.post.create({
        data: {
          userId: req.user.id,
          content,
          platforms: parsedPlatforms,
          mediaUrls: parsedMediaUrls,
          status: 'SCHEDULED',
          scheduledPost: {
            create: {
              scheduledAt: new Date(scheduledAt),
              isPublished: false
            }
          }
        },
        include: {
          scheduledPost: true
        }
      });

      await prisma.activityLog.create({
        data: {
          userId: req.user.id,
          action: 'POST_SCHEDULED',
          details: `Scheduled post for: ${new Date(scheduledAt).toLocaleString()}`
        }
      });

      return res.status(201).json({
        success: true,
        message: 'Post successfully scheduled.',
        post
      });
    }

    // Handle Draft Post
    const post = await prisma.post.create({
      data: {
        userId: req.user.id,
        content,
        platforms: parsedPlatforms,
        mediaUrls: parsedMediaUrls,
        status: 'DRAFT'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Draft post saved.',
      post
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Edit an existing post (Only DRAFT, SCHEDULED, or FAILED)
 */
const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, platforms, mediaUrls, status, scheduledAt } = req.body;

    const existingPost = await prisma.post.findFirst({
      where: { id, userId: req.user.id },
      include: { scheduledPost: true }
    });

    if (!existingPost) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    if (existingPost.status === 'PUBLISHED') {
      return res.status(400).json({ success: false, message: 'Published posts cannot be edited.' });
    }

    const parsedPlatforms = platforms ? (typeof platforms === 'string' ? JSON.parse(platforms) : platforms) : existingPost.platforms;
    const parsedMediaUrls = mediaUrls ? (typeof mediaUrls === 'string' ? JSON.parse(mediaUrls) : mediaUrls) : existingPost.mediaUrls;
    const finalStatus = status ? status.toUpperCase() : existingPost.status;

    // Build update statements
    const updateData = {
      content,
      platforms: parsedPlatforms,
      mediaUrls: parsedMediaUrls,
      status: finalStatus
    };

    if (finalStatus === 'SCHEDULED' && scheduledAt) {
      // Check if scheduledPost record exists, update or create
      if (existingPost.scheduledPost) {
        await prisma.scheduledPost.update({
          where: { postId: id },
          data: {
            scheduledAt: new Date(scheduledAt),
            isPublished: false,
            errorMessage: null,
            failedAttempts: 0
          }
        });
      } else {
        await prisma.scheduledPost.create({
          data: {
            postId: id,
            scheduledAt: new Date(scheduledAt),
            isPublished: false
          }
        });
      }
    } else if (finalStatus === 'DRAFT' || finalStatus === 'PUBLISHED') {
      // If downgraded to draft, delete the scheduled post entry
      if (existingPost.scheduledPost) {
        await prisma.scheduledPost.delete({ where: { postId: id } });
      }
    }

    const updatedPost = await prisma.post.update({
      where: { id },
      data: updateData,
      include: { scheduledPost: true }
    });

    res.status(200).json({
      success: true,
      message: 'Post updated successfully.',
      post: updatedPost
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Duplicate a post
 */
const duplicatePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingPost = await prisma.post.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingPost) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const duplicated = await prisma.post.create({
      data: {
        userId: req.user.id,
        content: `Copy of: ${existingPost.content}`,
        mediaUrls: existingPost.mediaUrls,
        platforms: existingPost.platforms,
        status: 'DRAFT' // Duplicates default to draft
      }
    });

    res.status(201).json({
      success: true,
      message: 'Post duplicated and saved as draft.',
      post: duplicated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a post (Cascades scheduled events and analytics)
 */
const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingPost = await prisma.post.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingPost) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    await prisma.post.delete({ where: { id } });

    res.status(200).json({
      success: true,
      message: 'Post deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle Media Upload files
 */
const uploadMedia = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please upload at least one image or video.' });
    }

    // Return the array of relative static routes to retrieve files
    const mediaUrls = req.files.map(file => `/uploads/${file.filename}`);

    res.status(200).json({
      success: true,
      mediaUrls
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPosts,
  getCalendarPosts,
  getScheduledQueue,
  getPostById,
  createPost,
  updatePost,
  duplicatePost,
  deletePost,
  uploadMedia
};
