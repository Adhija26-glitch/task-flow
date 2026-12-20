const { Router } = require('express');
const { check } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');

const router = Router();

router.use(protect);

router
  .route('/')
  .post(
    [
      check('name').trim().isLength({ min: 2, max: 100 }),
      check('description').optional().trim().isLength({ max: 500 }),
      check('status').optional().isIn(['active', 'completed', 'archived']),
    ],
    validate,
    authorize('admin'),
    createProject
  )
  .get(getProjects);

router
  .route('/:id')
  .get(getProjectById)
  .put(
    [
      check('name').optional().trim().isLength({ min: 2, max: 100 }),
      check('description').optional().trim().isLength({ max: 500 }),
      check('status').optional().isIn(['active', 'completed', 'archived']),
    ],
    validate,
    updateProject
  )
  .delete(deleteProject);

module.exports = router;