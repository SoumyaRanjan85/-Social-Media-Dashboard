const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing data
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.analytics.deleteMany();
  await prisma.followers.deleteMany();
  await prisma.scheduledPost.deleteMany();
  await prisma.post.deleteMany();
  await prisma.socialAccount.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  // Create password hash
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // 1. Create Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@socialanalytics.com',
      password: passwordHash,
      role: 'ADMIN',
      isVerified: true,
      status: 'ACTIVE',
      profile: {
        create: {
          bio: 'Lead Social Strategist and Workspace Admin.',
          phone: '+1 (555) 0199',
          company: 'Acme Corp Marketing',
          timezone: 'America/New_York',
          theme: 'dark',
          notificationSettings: {
            emailAlerts: true,
            inAppAlerts: true,
            failedAlerts: true,
            weeklyReport: true
          }
        }
      }
    }
  });

  // 2. Create Standard User
  const normalUser = await prisma.user.create({
    data: {
      email: 'user@socialanalytics.com',
      password: passwordHash,
      role: 'USER',
      isVerified: true,
      status: 'ACTIVE',
      profile: {
        create: {
          bio: 'Content creator and social media executive.',
          phone: '+1 (555) 0244',
          company: 'Freelance Agency',
          timezone: 'UTC',
          theme: 'dark',
          notificationSettings: {
            emailAlerts: true,
            inAppAlerts: true,
            failedAlerts: true,
            weeklyReport: false
          }
        }
      }
    }
  });

  console.log('Created users: admin@socialanalytics.com, user@socialanalytics.com');

  // Helper arrays for dates
  const now = new Date();
  const getPastDate = (daysAgo) => {
    const d = new Date();
    d.setDate(now.getDate() - daysAgo);
    return d;
  };

  const getFutureDate = (daysAhead) => {
    const d = new Date();
    d.setDate(now.getDate() + daysAhead);
    return d;
  };

  // 3. Create Social Accounts for Admin and User
  const platforms = ['TWITTER', 'INSTAGRAM', 'FACEBOOK', 'LINKEDIN'];
  const usernames = {
    TWITTER: 'acme_marketing',
    INSTAGRAM: 'acme_insta',
    FACEBOOK: 'acme.marketing.official',
    LINKEDIN: 'acme-corp-branding'
  };
  const accountNames = {
    TWITTER: 'Acme Marketing',
    INSTAGRAM: 'Acme Brand',
    FACEBOOK: 'Acme Marketing Page',
    LINKEDIN: 'Acme Corporation'
  };
  const avatars = {
    TWITTER: 'https://images.unsplash.com/photo-1611605698335-8b15d27e03f3?auto=format&fit=crop&w=150&h=150&q=80',
    INSTAGRAM: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=150&h=150&q=80',
    FACEBOOK: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=150&h=150&q=80',
    LINKEDIN: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=150&h=150&q=80'
  };

  const adminAccounts = [];
  for (const plat of platforms) {
    const acc = await prisma.socialAccount.create({
      data: {
        userId: adminUser.id,
        platform: plat,
        username: usernames[plat],
        accountName: accountNames[plat],
        avatar: avatars[plat],
        accessToken: 'mock_access_token_value',
        refreshToken: 'mock_refresh_token_value',
        expiresAt: getFutureDate(90),
        isConnected: true
      }
    });
    adminAccounts.push(acc);

    // Seed Followers history for each platform (last 30 days)
    let currentFollowers = plat === 'TWITTER' ? 8400 : plat === 'INSTAGRAM' ? 12300 : plat === 'FACEBOOK' ? 24500 : 5600;
    const baseDailyGrowth = plat === 'TWITTER' ? 15 : plat === 'INSTAGRAM' ? 25 : plat === 'FACEBOOK' ? 10 : 8;

    for (let i = 30; i >= 0; i--) {
      // simulate fluctuation
      const growth = Math.floor(baseDailyGrowth + (Math.sin(i) * 5) + Math.random() * 5);
      currentFollowers -= growth;
      await prisma.followers.create({
        data: {
          socialAccountId: acc.id,
          count: currentFollowers + (30 - i) * baseDailyGrowth, // growing forward
          date: getPastDate(i)
        }
      });
    }
  }

  console.log('Seeded social accounts and followers growth metrics.');

  // 4. Seed Posts & Analytics
  // Mock content and stats based on platform
  const postTemplates = [
    {
      content: '🚀 We are thrilled to launch our new analytics suite! Get real-time updates and export detailed CSV/PDF reports with one click. Check it out at https://acme.com/analytics #marketing #data #tech',
      platforms: ['TWITTER', 'LINKEDIN'],
      status: 'PUBLISHED',
      daysAgo: 2,
      likes: 342,
      comments: 48,
      shares: 112,
      impressions: 15400,
      reach: 11200
    },
    {
      content: 'Here is what our remote workspace looks like. Creating stunning visuals and high-converting marketing campaigns right from the comfort of our homes! 🏡✨ #remotework #design #marketingteam',
      platforms: ['INSTAGRAM', 'FACEBOOK'],
      media: JSON.stringify(['https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=600&h=400&q=80']),
      status: 'PUBLISHED',
      daysAgo: 5,
      likes: 852,
      comments: 114,
      shares: 67,
      impressions: 24300,
      reach: 19800
    },
    {
      content: 'Work smart, scale fast. 📊 In our latest blog post, we share 5 key strategies to scale your startup social channels without burning your budget. Link in bio! #startup #growthhacking #socialmedia',
      platforms: ['TWITTER', 'INSTAGRAM', 'LINKEDIN'],
      media: JSON.stringify(['https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&h=400&q=80']),
      status: 'PUBLISHED',
      daysAgo: 10,
      likes: 541,
      comments: 32,
      shares: 88,
      impressions: 18200,
      reach: 14500
    },
    {
      content: 'We are looking for a Senior UI/UX Designer to join our creative team! Remote options available. Work on premium modern interfaces. Apply today! 🎨💼 #jobs #hiring #uidesigner #hiringnow',
      platforms: ['LINKEDIN', 'FACEBOOK'],
      status: 'PUBLISHED',
      daysAgo: 15,
      likes: 210,
      comments: 64,
      shares: 95,
      impressions: 9800,
      reach: 7900
    },
    {
      content: 'Wishing a happy and productive week to our amazing community! What are your main goals for this week? Let us know in the comments below! 👇🎯 #motivation #productivity #weeklygoals',
      platforms: ['TWITTER', 'FACEBOOK', 'INSTAGRAM'],
      status: 'PUBLISHED',
      daysAgo: 22,
      likes: 670,
      comments: 142,
      shares: 41,
      impressions: 22100,
      reach: 18000
    }
  ];

  // Create Published Posts and historical analytics
  for (const template of postTemplates) {
    const post = await prisma.post.create({
      data: {
        userId: adminUser.id,
        content: template.content,
        platforms: JSON.parse(JSON.stringify(template.platforms)),
        mediaUrls: template.media ? JSON.parse(template.media) : [],
        status: template.status,
        createdAt: getPastDate(template.daysAgo),
        updatedAt: getPastDate(template.daysAgo)
      }
    });

    // Create overall analytics record
    await prisma.analytics.create({
      data: {
        postId: post.id,
        impressions: template.impressions,
        reach: template.reach,
        engagement: template.likes + template.comments + template.shares,
        likes: template.likes,
        comments: template.comments,
        shares: template.shares,
        date: getPastDate(template.daysAgo)
      }
    });
  }

  // Create Drafts
  await prisma.post.create({
    data: {
      userId: adminUser.id,
      content: '🚨 Draft: Upcoming announcement on our partnership with Stripe. Stay tuned! #fintech #payments #scaling',
      platforms: ['TWITTER', 'LINKEDIN'],
      status: 'DRAFT',
      mediaUrls: [],
      createdAt: getPastDate(1)
    }
  });

  // Create Scheduled Posts
  const scheduledPost1 = await prisma.post.create({
    data: {
      userId: adminUser.id,
      content: '🎉 Happy Friday! Time to wrap up the week and reflect. Here is a quote to start your weekend: "Simplicity is the ultimate sophistication." - Leonardo da Vinci 🎨',
      platforms: ['TWITTER', 'INSTAGRAM', 'FACEBOOK'],
      status: 'SCHEDULED',
      mediaUrls: [],
      createdAt: getPastDate(1)
    }
  });

  await prisma.scheduledPost.create({
    data: {
      postId: scheduledPost1.id,
      scheduledAt: getFutureDate(1), // scheduled tomorrow
      isPublished: false
    }
  });

  const scheduledPost2 = await prisma.post.create({
    data: {
      userId: adminUser.id,
      content: 'We are going live on YouTube in 1 hour to discuss social media trends for 2026! Don\'t miss out! 🔴 #live #marketingtips #socialmediatrends',
      platforms: ['TWITTER', 'LINKEDIN'],
      status: 'SCHEDULED',
      mediaUrls: [],
      createdAt: now
    }
  });

  await prisma.scheduledPost.create({
    data: {
      postId: scheduledPost2.id,
      scheduledAt: new Date(now.getTime() + 10 * 60 * 1000), // scheduled in 10 minutes
      isPublished: false
    }
  });

  // Create a Failed Post log
  const failedPost = await prisma.post.create({
    data: {
      userId: adminUser.id,
      content: 'Failed post attempt: This represents a post that failed to publish due to expired tokens. #error #retry',
      platforms: ['INSTAGRAM'],
      status: 'FAILED',
      mediaUrls: [],
      createdAt: getPastDate(3)
    }
  });

  await prisma.scheduledPost.create({
    data: {
      postId: failedPost.id,
      scheduledAt: getPastDate(3),
      isPublished: false,
      failedAttempts: 3,
      errorMessage: 'OAuth token has expired. Please reconnect your Instagram account.',
      updatedAt: getPastDate(3)
    }
  });

  console.log('Seeded Drafts, Scheduled Posts, and Failed Posts.');

  // 5. Seed Notifications & Activity Logs
  await prisma.notification.createMany({
    data: [
      {
        userId: adminUser.id,
        title: 'Post Published Successfully',
        message: 'Your post "🚀 We are thrilled to launch..." was successfully published to Twitter and LinkedIn.',
        type: 'SUCCESS',
        isRead: false,
        createdAt: getPastDate(2)
      },
      {
        userId: adminUser.id,
        title: 'Post Publishing Failed',
        message: 'Your post "Failed post attempt..." failed to publish on Instagram. Reason: OAuth token expired.',
        type: 'FAILED',
        isRead: false,
        createdAt: getPastDate(3)
      },
      {
        userId: adminUser.id,
        title: 'New Account Connected',
        message: 'LinkedIn account "Acme Corporation" was connected to your dashboard.',
        type: 'INFO',
        isRead: true,
        createdAt: getPastDate(6)
      }
    ]
  });

  await prisma.activityLog.createMany({
    data: [
      {
        userId: adminUser.id,
        action: 'USER_LOGIN',
        details: 'User admin@socialanalytics.com logged in successfully.',
        ipAddress: '127.0.0.1',
        createdAt: getPastDate(1)
      },
      {
        userId: adminUser.id,
        action: 'POST_SCHEDULED',
        details: 'Post scheduled for Friday wrap-up.',
        ipAddress: '127.0.0.1',
        createdAt: getPastDate(1)
      },
      {
        userId: adminUser.id,
        action: 'SOCIAL_ACCOUNT_CONNECTED',
        details: 'Connected Twitter account acme_marketing.',
        ipAddress: '127.0.0.1',
        createdAt: getPastDate(6)
      }
    ]
  });

  console.log('Seeded notifications and activity logs.');
  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
