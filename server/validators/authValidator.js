const validateRegister = (req, res, next) => {
  const { email, password, name } = req.body;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
  }

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Please provide a display name.' });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
  }

  next();
};

const validateProfileUpdate = (req, res, next) => {
  const { phone, timezone } = req.body;
  
  if (phone && phone.trim().length < 8) {
    return res.status(400).json({ success: false, message: 'Phone number must be at least 8 digits.' });
  }

  if (timezone && typeof timezone !== 'string') {
    return res.status(400).json({ success: false, message: 'Invalid timezone selection.' });
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateProfileUpdate
};
