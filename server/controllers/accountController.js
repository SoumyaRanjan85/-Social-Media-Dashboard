const prisma = require('../config/db');
const { linkAccountMock } = require('../services/socialApiMock');

/**
 * Get all connected social accounts
 */
const getAccounts = async (req, res, next) => {
  try {
    const accounts = await prisma.socialAccount.findMany({
      where: { userId: req.user.id },
      include: {
        _count: {
          select: { followers: true }
        }
      },
      orderBy: { platform: 'asc' }
    });

    res.status(200).json({
      success: true,
      accounts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Connect a new mock social account
 */
const connectAccount = async (req, res, next) => {
  try {
    const { platform, code } = req.body;

    if (!platform) {
      return res.status(400).json({ success: false, message: 'Platform selection is required.' });
    }

    const uppercasePlatform = platform.toUpperCase();
    const validPlatforms = ['TWITTER', 'INSTAGRAM', 'FACEBOOK', 'LINKEDIN'];
    if (!validPlatforms.includes(uppercasePlatform)) {
      return res.status(400).json({ success: false, message: `Platform ${platform} is not supported.` });
    }

    // Call mock API client to fetch details
    const accountDetails = await linkAccountMock(uppercasePlatform, code || 'mock_oauth_code_123');

    // Create the social account in DB
    const account = await prisma.socialAccount.create({
      data: {
        userId: req.user.id,
        platform: uppercasePlatform,
        username: accountDetails.username,
        accountName: accountDetails.accountName,
        avatar: accountDetails.avatar,
        accessToken: accountDetails.accessToken,
        refreshToken: accountDetails.refreshToken,
        expiresAt: new Date(Date.now() + accountDetails.expiresInDays * 24 * 60 * 60 * 1000),
        isConnected: true
      }
    });

    // Seed historical followers growth data for the newly connected account
    const initialFollowerCounts = { TWITTER: 5200, INSTAGRAM: 9400, FACEBOOK: 14200, LINKEDIN: 3100 };
    const baseDailyGrowth = { TWITTER: 12, INSTAGRAM: 22, FACEBOOK: 9, LINKEDIN: 5 };

    let count = initialFollowerCounts[uppercasePlatform] || 1000;
    const growth = baseDailyGrowth[uppercasePlatform] || 10;
    const followersData = [];

    for (let i = 30; i >= 0; i--) {
      const dailyCount = count - (i * growth) + Math.floor(Math.random() * (growth * 0.5));
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      followersData.push({
        socialAccountId: account.id,
        count: Math.max(10, dailyCount),
        date
      });
    }

    await prisma.followers.createMany({ data: followersData });

    // Log Activity
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'SOCIAL_ACCOUNT_CONNECTED',
        details: `Linked ${uppercasePlatform} account: @${account.username}`,
        ipAddress: req.ip
      }
    });

    // Create In-App Notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Social Channel Connected',
        message: `Your ${uppercasePlatform} account @${account.username} is now connected.`,
        type: 'SUCCESS'
      }
    });

    res.status(201).json({
      success: true,
      message: `${uppercasePlatform} account connected successfully!`,
      account
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reconnect / refresh oauth credentials
 */
const reconnectAccount = async (req, res, next) => {
  try {
    const { id } = req.params;

    const account = await prisma.socialAccount.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!account) {
      return res.status(404).json({ success: false, message: 'Connected account not found.' });
    }

    // Call mock API client
    const updatedDetails = await linkAccountMock(account.platform, 'reconnect_code');

    const updatedAccount = await prisma.socialAccount.update({
      where: { id },
      data: {
        accessToken: updatedDetails.accessToken,
        refreshToken: updatedDetails.refreshToken,
        expiresAt: new Date(Date.now() + updatedDetails.expiresInDays * 24 * 60 * 60 * 1000),
        isConnected: true
      }
    });

    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'SOCIAL_ACCOUNT_RECONNECTED',
        details: `Reconnected ${account.platform} account @${account.username}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Account credentials renewed successfully.',
      account: updatedAccount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Disconnect a social channel
 */
const disconnectAccount = async (req, res, next) => {
  try {
    const { id } = req.params;

    const account = await prisma.socialAccount.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!account) {
      return res.status(404).json({ success: false, message: 'Connected account not found.' });
    }

    // Completely remove the account (cascades database followers history)
    await prisma.socialAccount.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'SOCIAL_ACCOUNT_DISCONNECTED',
        details: `Disconnected ${account.platform} account: @${account.username}`,
        ipAddress: req.ip
      }
    });

    res.status(200).json({
      success: true,
      message: 'Channel disconnected successfully.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAccounts,
  connectAccount,
  reconnectAccount,
  disconnectAccount
};
