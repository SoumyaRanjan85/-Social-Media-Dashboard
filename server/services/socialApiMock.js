/**
 * Mock Social Media API Service
 * Simulates external OAuth verification, publishing posts,
 * and fetching real-time engagement and growth metrics.
 */

// Helper to simulate network latency
const sleep = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Simulate OAuth flow callback and return profile details
 */
const linkAccountMock = async (platform, mockCode) => {
  await sleep(600);

  const avatars = {
    TWITTER: 'https://images.unsplash.com/photo-1611605698335-8b15d27e03f3?auto=format&fit=crop&w=150&h=150&q=80',
    INSTAGRAM: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=150&h=150&q=80',
    FACEBOOK: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=150&h=150&q=80',
    LINKEDIN: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=150&h=150&q=80'
  };

  const accountNames = {
    TWITTER: 'Acme Twitter',
    INSTAGRAM: 'Acme Official Insta',
    FACEBOOK: 'Acme Marketing Page',
    LINKEDIN: 'Acme Corp Page'
  };

  const username = `acme_mock_${platform.toLowerCase()}_${Math.floor(Math.random() * 100)}`;

  return {
    platform,
    username: username,
    accountName: accountNames[platform],
    avatar: avatars[platform],
    accessToken: `mock_access_${Math.random().toString(36).substring(7)}`,
    refreshToken: `mock_refresh_${Math.random().toString(36).substring(7)}`,
    expiresInDays: 90
  };
};

/**
 * Simulate publishing a post to a platform
 * Will throw error randomly if content has '#trigger_error' or platform is disconnected
 */
const publishToPlatform = async (platform, content, mediaUrls = []) => {
  await sleep(1000);

  // Intentional error hook for testing failed queues
  if (content.toLowerCase().includes('#trigger_error')) {
    throw new Error(`API connection timed out. Server responded with error code 504 on ${platform}.`);
  }

  // Random failure chance (5%)
  if (Math.random() < 0.05) {
    throw new Error(`Rate limit exceeded on ${platform} endpoints. Please retry after 15 minutes.`);
  }

  console.log(`[SOCIAL API MOCK] Published post to ${platform}:`);
  console.log(`- Content: "${content}"`);
  console.log(`- Media: [${mediaUrls.join(', ')}]`);

  // Return simulated social post ID
  return {
    success: true,
    remotePostId: `remote_id_${platform.substring(0, 3).toUpperCase()}_${Math.floor(Math.random() * 100000)}`
  };
};

/**
 * Generate mock post performance metrics
 */
const generateMetricsMock = (platform) => {
  const impressions = Math.floor(2000 + Math.random() * 15000);
  const reach = Math.floor(impressions * (0.6 + Math.random() * 0.3));
  
  // Engagement calculations
  const likes = Math.floor(reach * (0.02 + Math.random() * 0.08));
  const comments = Math.floor(likes * (0.05 + Math.random() * 0.2));
  const shares = Math.floor(likes * (0.1 + Math.random() * 0.3));
  const engagement = likes + comments + shares;

  return {
    impressions,
    reach,
    engagement,
    likes,
    comments,
    shares
  };
};

module.exports = {
  linkAccountMock,
  publishToPlatform,
  generateMetricsMock
};
