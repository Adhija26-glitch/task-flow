const { Router } = require('express');
const { protect } = require('../middleware/auth');
const { getDashboardSummary } = require('../controllers/dashboardController');

const router = Router();

router.use(protect);

router.get('/summary', getDashboardSummary);

module.exports = router;