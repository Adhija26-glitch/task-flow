const { Router } = require('express');
const { check } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createComment,
  getComments,
  deleteComment,
} = require('../controllers/commentController');

const router = Router({ mergeParams: true });

router.use(protect);

router
  .route('/bugs/:bugId/comments')
  .post(
    [check('content').trim().isLength({ min: 1, max: 1000 })],
    validate,
    createComment
  )
  .get(getComments);

router.delete('/comments/:id', deleteComment);

module.exports = router;