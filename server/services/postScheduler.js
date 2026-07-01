const cron = require('node-cron');
const prisma = require('../config/db');
const { publishToPlatform, generateMetricsMock } = require('./socialApiMock');
const { sendPostAlert } = require('./emailService');

let isRunning = false;

/**
 * Main execution step for processing scheduled posts
 */
const checkAndPublishPosts = async () => {
  if (isRunning) return;
  isRunning = true;

  try {
    const now = new Date();
    
    // Find all scheduled posts whose publish time has arrived and haven't been published
    const dueSchedules = await prisma.scheduledPost.findMany({
      where: {
        scheduledAt: { lte: now },
        isPublished: false,
        post: {
          status: 'SCHEDULED'
        }
      },
      include: {
        post: {
          include: {
            user: {
              include: { profile: true }
            }
          }
        }
      }
    });

    if (dueSchedules.length > 0) {
      console.log(`[SCHEDULER] Found ${dueSchedules.length} posts due for publication.`);
    }

    for (const schedule of dueSchedules) {
      const { post } = schedule;
      const { user } = post;
      const targetPlatforms = Array.isArray(post.platforms) ? post.platforms : JSON.parse(post.platforms);
      const mediaUrls = Array.isArray(post.mediaUrls) ? post.mediaUrls : JSON.parse(post.mediaUrls);
      
      let publishErrors = [];
      let successPlatforms = [];

      console.log(`[SCHEDULER] Processing Post ID: ${post.id}. Target platforms: ${targetPlatforms.join(', ')}`);

      // Attempt to publish to each selected platform
      for (const plat of targetPlatforms) {
        try {
          await publishToPlatform(plat, post.content, mediaUrls);
          successPlatforms.push(plat);
        } catch (err) {
          console.error(`[SCHEDULER ERROR] Failed on platform ${plat}:`, err.message);
          publishErrors.push(`${plat}: ${err.message}`);
        }
      }

      if (publishErrors.length === targetPlatforms.length) {
        // Total failure
        const errorSummary = publishErrors.join(' | ');
        await prisma.$transaction([
          // Update scheduled record
          prisma.scheduledPost.update({
            where: { id: schedule.id },
            data: {
              failedAttempts: { increment: 1 },
              errorMessage: errorSummary
            }
          }),
          // Update post record status
          prisma.post.update({
            where: { id: post.id },
            data: { status: 'FAILED' }
          }),
          // Create user notification
          prisma.notification.create({
            data: {
              userId: post.userId,
              title: 'Scheduled Posting Failed',
              message: `Your post scheduled for ${schedule.scheduledAt.toLocaleString()} failed to publish on all networks.`,
              type: 'FAILED'
            }
          }),
          // Log server action
          prisma.activityLog.create({
            data: {
              userId: post.userId,
              action: 'POST_PUBLISH_FAIL',
              details: `Post ID: ${post.id} failed. Errors: ${errorSummary}`
            }
          })
        ]);

        // Email notification
        if (user.profile?.notificationSettings?.failedAlerts !== false) {
          await sendPostAlert(user.email, post.content, 'FAILED', errorSummary);
        }

      } else {
        // Success or partial success
        const statusDetail = publishErrors.length > 0
          ? `PUBLISHED (Partial success. Failed on: ${publishErrors.join(', ')})`
          : 'PUBLISHED';

        // Generate analytics metrics immediately for mock simulation
        const overallMetrics = { impressions: 0, reach: 0, engagement: 0, likes: 0, comments: 0, shares: 0 };
        for (const plat of successPlatforms) {
          const platMetrics = generateMetricsMock(plat);
          overallMetrics.impressions += platMetrics.impressions;
          overallMetrics.reach += platMetrics.reach;
          overallMetrics.engagement += platMetrics.engagement;
          overallMetrics.likes += platMetrics.likes;
          overallMetrics.comments += platMetrics.comments;
          overallMetrics.shares += platMetrics.shares;
        }

        await prisma.$transaction([
          // Mark scheduler entry as published
          prisma.scheduledPost.update({
            where: { id: schedule.id },
            data: { isPublished: true }
          }),
          // Update post state
          prisma.post.update({
            where: { id: post.id },
            data: { status: 'PUBLISHED' }
          }),
          // Generate analytics
          prisma.analytics.create({
            data: {
              postId: post.id,
              ...overallMetrics,
              date: new Date()
            }
          }),
          // Send notification
          prisma.notification.create({
            data: {
              userId: post.userId,
              title: 'Scheduled Post Published',
              message: `Your post was successfully published on ${successPlatforms.join(', ')}!`,
              type: 'SUCCESS'
            }
          }),
          // Log activity
          prisma.activityLog.create({
            data: {
              userId: post.userId,
              action: 'POST_PUBLISH_SUCCESS',
              details: `Post ID: ${post.id} successfully published to ${successPlatforms.join(', ')}.`
            }
          })
        ]);

        // Send Email notification
        if (user.profile?.notificationSettings?.emailAlerts !== false) {
          await sendPostAlert(user.email, post.content, 'SUCCESS');
        }
      }
    }
  } catch (error) {
    console.error('[SCHEDULER CRITICAL ERROR]', error);
  } finally {
    isRunning = false;
  }
};

/**
 * Initialize post scheduler background task
 */
const initScheduler = () => {
  console.log('[SCHEDULER] Initializing Post Scheduler Daemon...');
  
  // Cron expression: runs once every minute
  cron.schedule('* * * * *', async () => {
    await checkAndPublishPosts();
  });
  
  // Run check immediately on start
  checkAndPublishPosts();
};

module.exports = {
  initScheduler,
  checkAndPublishPosts
};
