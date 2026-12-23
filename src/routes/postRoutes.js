const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/postController');
const { authenticate } = require('../middleware/auth');

router.get('/', ctrl.getPosts);
router.get('/:id', ctrl.getPostById);
router.post('/', authenticate, ctrl.createPost);
router.patch('/:id', authenticate, ctrl.updatePost);
router.delete('/:id', authenticate, ctrl.deletePost);

module.exports = router;