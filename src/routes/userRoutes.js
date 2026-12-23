const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('ADMIN'), ctrl.getUsers);
router.get('/:id', authenticate, ctrl.getUserById);
router.post('/', ctrl.createUser); // или только ADMIN — по таблице USER тоже может
router.patch('/:id', authenticate, authorize('ADMIN'), ctrl.updateUser);
router.delete('/:id', authenticate, authorize('ADMIN'), ctrl.deleteUser);
router.patch('/:id/role', authenticate, authorize('ADMIN'), ctrl.updateUserRole);

module.exports = router;

exports.updateUserRole = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { role } = req.body;
    if (!['USER', 'MODERATOR', 'ADMIN'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const user = await prisma.user.update({ where: { id }, data: { role } });
    res.json({ id: user.id, role: user.role });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};