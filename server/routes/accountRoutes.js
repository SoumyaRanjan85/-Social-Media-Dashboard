const express = require('express');
const {
  getAccounts,
  connectAccount,
  reconnectAccount,
  disconnectAccount
} = require('../controllers/accountController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All social connection actions require auth

router.get('/', getAccounts);
router.post('/connect', connectAccount);
router.post('/reconnect/:id', reconnectAccount);
router.delete('/:id', disconnectAccount);

module.exports = router;
