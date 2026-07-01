const express = require('express');
const {
  getOverview,
  getChartsData,
  exportPDF,
  exportCSV
} = require('../controllers/analyticsController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All analytics endpoints require auth

router.get('/overview', getOverview);
router.get('/charts', getChartsData);
router.get('/export/pdf', exportPDF);
router.get('/export/csv', exportCSV);

module.exports = router;
