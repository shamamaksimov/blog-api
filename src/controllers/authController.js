const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { signAccessToken, verifyAccessToken } = require('../utils/jwt');

exports.register = async (req, res) => {
  try {
    const { email, name, password } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({ error: 'email, name, password required' });
    }
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: 'Email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, name, password: hash, role: 'USER' },
    });
    res.status(201).json({ id: user.id, email: user.email, name: user.name, role: user.role });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email, password required' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const accessToken = signAccessToken({ id: user.id, role: user.role, email: user.email });
    const refreshToken = signAccessToken({ id: user.id, role: user.role, email: user.email });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });

    return res.json({ accessToken });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};

exports.refresh = async (req, res) => {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) return res.status(401).json({ error: 'No refresh token' });

    const payload = verifyAccessToken(token);
    const accessToken = signAccessToken({ id: payload.id, role: payload.role, email: payload.email });
    return res.json({ accessToken });
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
};

exports.logout = async (req, res) => {
  res.clearCookie('refresh_token', { path: '/' });
  return res.json({ message: 'Logged out' });
};