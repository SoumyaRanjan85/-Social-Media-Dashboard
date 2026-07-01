const prisma = require('../config/db');
const { generateAnalyticsPDF } = require('../utils/pdfGenerator');
const { exportAnalyticsCSV } = require('../utils/csvExporter');

/**
 * Get aggregated dashboard overview statistics
 */
const getOverview = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 1. Get all connected social accounts
    const accounts = await prisma.socialAccount.findMany({
      where: { userId, isConnected: true }
    });

    const accountIds = accounts.map(a => a.id);

    // 2. Fetch latest follower count for each account
    let totalFollowers = 0;
    const latestFollowersList = [];

    for (const acc of accounts) {
      const latest = await prisma.followers.findFirst({
        where: { socialAccountId: acc.id },
        orderBy: { date: 'desc' }
      });
      const count = latest ? latest.count : 0;
      totalFollowers += count;
      latestFollowersList.push({
        platform: acc.platform,
        username: acc.username,
        followers: count
      });
    }

    // 3. Follower growth percentage (compared to 30 days ago)
    let totalFollowers30DaysAgo = 0;
    for (const acc of accounts) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - 30);

      const past = await prisma.followers.findFirst({
        where: {
          socialAccountId: acc.id,
          date: { lte: targetDate }
        },
        orderBy: { date: 'desc' }
      });

      totalFollowers30DaysAgo += past ? past.count : 0;
    }

    const followerGrowthPercent = totalFollowers30DaysAgo > 0
      ? ((totalFollowers - totalFollowers30DaysAgo) / totalFollowers30DaysAgo) * 100
      : 0;

    // 4. Fetch total posts
    const totalPosts = await prisma.post.count({
      where: { userId, status: 'PUBLISHED' }
    });

    // 5. Gather analytics aggregations from published posts
    const analyticsSummary = await prisma.analytics.aggregate({
      where: {
        post: { userId, status: 'PUBLISHED' }
      },
      _sum: {
        impressions: true,
        reach: true,
        engagement: true,
        likes: true,
        comments: true,
        shares: true
      }
    });

    const summary = analyticsSummary._sum;
    const totalImpressions = summary.impressions || 0;
    const totalReach = summary.reach || 0;
    const totalEngagement = summary.engagement || 0;
    const totalLikes = summary.likes || 0;
    const totalComments = summary.comments || 0;
    const totalShares = summary.shares || 0;

    // Calculate Engagement Rate (Engagement / Impressions * 100)
    const engagementRate = totalImpressions > 0
      ? (totalEngagement / totalImpressions) * 100
      : 0;

    // 6. Get top performing posts (sorted by engagement desc)
    const topPosts = await prisma.post.findMany({
      where: { userId, status: 'PUBLISHED' },
      include: { analytics: true },
      take: 5
    });

    const formattedTopPosts = topPosts
      .map(p => {
        const latestAnalytics = p.analytics[p.analytics.length - 1] || {
          likes: 0, comments: 0, shares: 0, engagement: 0, impressions: 0
        };
        return {
          id: p.id,
          content: p.content,
          platforms: p.platforms,
          mediaUrls: p.mediaUrls,
          publishedAt: p.createdAt,
          likes: latestAnalytics.likes,
          comments: latestAnalytics.comments,
          shares: latestAnalytics.shares,
          impressions: latestAnalytics.impressions,
          engagement: latestAnalytics.engagement
        };
      })
      .sort((a, b) => b.engagement - a.engagement);

    // 7. Recent activity timeline
    const activities = await prisma.activityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 8
    });

    res.status(200).json({
      success: true,
      stats: {
        totalFollowers,
        followerGrowthPercent,
        totalPosts,
        totalEngagement,
        engagementRate,
        likes: totalLikes,
        comments: totalComments,
        shares: totalShares,
        reach: totalReach,
        impressions: totalImpressions
      },
      latestFollowersList,
      topPosts: formattedTopPosts,
      activities
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get detailed charts data for metrics graphs
 */
const getChartsData = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 1. Followers Growth Charts (grouped by last 30 days)
    const accounts = await prisma.socialAccount.findMany({
      where: { userId }
    });

    const chartsData = [];

    // Formulate past 30 days chronological structure
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0];

      const dataRow = { date: dateString, Twitter: 0, Instagram: 0, Facebook: 0, LinkedIn: 0, Total: 0 };

      for (const acc of accounts) {
        // Find follower count for this day or closest past day
        const fRecord = await prisma.followers.findFirst({
          where: {
            socialAccountId: acc.id,
            date: { lte: date }
          },
          orderBy: { date: 'desc' }
        });

        const platformName = acc.platform.charAt(0).toUpperCase() + acc.platform.slice(1).toLowerCase(); // Twitter, Instagram, etc
        if (fRecord) {
          dataRow[platformName] = fRecord.count;
          dataRow.Total += fRecord.count;
        }
      }
      chartsData.push(dataRow);
    }

    // 2. Engagement Over Time Charts (Daily summary of likes, comments, shares)
    const engagementHistory = [];
    for (let i = 15; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const daySummary = await prisma.analytics.aggregate({
        where: {
          post: { userId, status: 'PUBLISHED' },
          date: { gte: startOfDay, lte: endOfDay }
        },
        _sum: {
          likes: true,
          comments: true,
          shares: true,
          engagement: true
        }
      });

      engagementHistory.push({
        date: startOfDay.toISOString().split('T')[0],
        likes: daySummary._sum.likes || 0,
        comments: daySummary._sum.comments || 0,
        shares: daySummary._sum.shares || 0,
        engagement: daySummary._sum.engagement || 0
      });
    }

    // 3. Best Posting Time Heatmap
    // Simulates an array of 7 elements (Sunday-Saturday) containing hourly scores [0-23]
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const bestPostingTimes = [];

    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour += 2) { // 2-hour increments to keep size lightweight
        // simulate score between 10 and 100 based on standard social traffic peaks (10am-1pm, 5pm-8pm)
        let score = Math.floor(10 + Math.random() * 30);
        if (hour >= 10 && hour <= 13) score += Math.floor(40 + Math.random() * 20);
        if (hour >= 17 && hour <= 20) score += Math.floor(35 + Math.random() * 25);
        if (day >= 1 && day <= 5) score += 15; // weekdays busier

        bestPostingTimes.push({
          day: daysOfWeek[day],
          hour: `${hour}:00`,
          score
        });
      }
    }

    // Platform share comparative breakdown
    const platformComparison = accounts.map(acc => {
      // Find latest follower count
      return prisma.followers.findFirst({
        where: { socialAccountId: acc.id },
        orderBy: { date: 'desc' }
      }).then(f => ({
        platform: acc.platform,
        followers: f ? f.count : 0,
        username: acc.username
      }));
    });

    const platformShare = await Promise.all(platformComparison);

    res.status(200).json({
      success: true,
      followersGrowth: chartsData,
      engagementHistory,
      bestPostingTimes,
      platformShare
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Export analytics summary to PDF
 */
const exportPDF = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Gather statistics data
    const accounts = await prisma.socialAccount.findMany({ where: { userId } });
    const totalPosts = await prisma.post.count({ where: { userId, status: 'PUBLISHED' } });

    let totalFollowers = 0;
    const platformsData = [];

    for (const acc of accounts) {
      const followersLatest = await prisma.followers.findFirst({
        where: { socialAccountId: acc.id },
        orderBy: { date: 'desc' }
      });
      const followerCount = followersLatest ? followersLatest.count : 0;
      totalFollowers += followerCount;

      const postAnalytics = await prisma.analytics.aggregate({
        where: { post: { userId, status: 'PUBLISHED' } },
        _sum: { impressions: true, engagement: true }
      });

      platformsData.push({
        name: acc.platform,
        followers: followerCount,
        impressions: postAnalytics._sum.impressions || 0,
        engagement: postAnalytics._sum.engagement || 0
      });
    }

    const analyticsAgg = await prisma.analytics.aggregate({
      where: { post: { userId, status: 'PUBLISHED' } },
      _sum: { impressions: true, engagement: true }
    });

    const totalImpressions = analyticsAgg._sum.impressions || 0;
    const totalEngagement = analyticsAgg._sum.engagement || 0;
    const avgEngagementRate = totalImpressions > 0 ? (totalEngagement / totalImpressions) * 100 : 0;

    const reportParams = {
      totalFollowers,
      totalPosts,
      avgEngagementRate,
      platforms: platformsData
    };

    // Generate PDF document
    const fileName = await generateAnalyticsPDF(reportParams);

    res.status(200).json({
      success: true,
      message: 'PDF Report compiled successfully.',
      downloadUrl: `/reports/${fileName}`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Export analytics list to CSV
 */
const exportCSV = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch published posts with analytics
    const posts = await prisma.post.findMany({
      where: { userId, status: 'PUBLISHED' },
      include: { analytics: true },
      orderBy: { createdAt: 'desc' }
    });

    const csvRecords = [];

    for (const post of posts) {
      const analytics = post.analytics[post.analytics.length - 1] || {
        impressions: 0, reach: 0, engagement: 0, likes: 0, comments: 0, shares: 0
      };

      const platformsList = Array.isArray(post.platforms) ? post.platforms : JSON.parse(post.platforms);

      csvRecords.push({
        platform: platformsList.join(', '),
        content: post.content.replace(/[\n\r]/g, ' '), // sanitize line breaks
        status: post.status,
        publishedAt: post.createdAt.toISOString(),
        impressions: analytics.impressions,
        reach: analytics.reach,
        engagement: analytics.engagement,
        likes: analytics.likes,
        comments: analytics.comments,
        shares: analytics.shares
      });
    }

    // Handle case where user has no published posts yet
    if (csvRecords.length === 0) {
      csvRecords.push({
        platform: 'N/A',
        content: 'No published posts found.',
        status: 'N/A',
        publishedAt: new Date().toISOString(),
        impressions: 0,
        reach: 0,
        engagement: 0,
        likes: 0,
        comments: 0,
        shares: 0
      });
    }

    const fileName = await exportAnalyticsCSV(csvRecords);

    res.status(200).json({
      success: true,
      message: 'CSV Report compiled successfully.',
      downloadUrl: `/reports/${fileName}`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getChartsData,
  exportPDF,
  exportCSV
};
