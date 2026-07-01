const validatePost = (req, res, next) => {
  const { content, platforms, status, scheduledAt } = req.body;
  const validPlatforms = ['TWITTER', 'INSTAGRAM', 'FACEBOOK', 'LINKEDIN'];

  // Check content
  if (!content || content.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Post content cannot be empty.'
    });
  }

  // Check platforms
  if (!platforms) {
    return res.status(400).json({
      success: false,
      message: 'You must specify at least one social media platform.'
    });
  }

  let parsedPlatforms = platforms;
  if (typeof platforms === 'string') {
    try {
      parsedPlatforms = JSON.parse(platforms);
    } catch (e) {
      return res.status(400).json({
        success: false,
        message: 'Invalid platforms format. Must be an array.'
      });
    }
  }

  if (!Array.isArray(parsedPlatforms) || parsedPlatforms.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'You must select at least one social media platform.'
    });
  }

  for (const plat of parsedPlatforms) {
    if (!validPlatforms.includes(plat)) {
      return res.status(400).json({
        success: false,
        message: `Platform "${plat}" is not supported.`
      });
    }
  }

  // Check scheduling parameters
  if (status === 'SCHEDULED') {
    if (!scheduledAt) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled date and time are required for scheduled posts.'
      });
    }

    const scheduledDate = new Date(scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format for scheduling.'
      });
    }

    if (scheduledDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled date and time must be set in the future.'
      });
    }
  }

  next();
};

module.exports = {
  validatePost
};
