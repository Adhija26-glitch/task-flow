const { Router } = require('express');
const { check } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug,
} = require('../controllers/bugController');

const router = Router();

router.use(protect);

router
  .route('/')
  .post(
    [
      check('title').trim().isLength({ min: 3, max: 150 }),
      check('description').trim().isLength({ min: 1, max: 2000 }),
      check('project').isMongoId(),
      check('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
      check('status').optional().isIn(['open', 'in-progress', 'resolved', 'closed']),
    ],
    validate,
    createBug
  )
  .get(getBugs);

router
  .route('/:id')
  .get(getBugById)
  .put(
    [
      check('title').optional().trim().isLength({ min: 3, max: 150 }),
      check('description').optional().trim().isLength({ min: 1, max: 2000 }),
      check('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
      check('status').optional().isIn(['open', 'in-progress', 'resolved', 'closed']),
    ],
    validate,
    updateBug
  )
  .delete(deleteBug);

module.exports = router;