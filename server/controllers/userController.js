const bcrypt = require('bcrypt');
const User = require('../models/User');

async function listUsers(req, res, next) {
  try {
    const { q = '', role, page = 1, limit = 10, sort = '-createdAt', dateFrom, dateTo } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(q, 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    if (role && role !== 'all') filter.role = role;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23,59,59,999);
        filter.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('name email role createdAt')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({ users: items, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email already in use' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { name, email, password, role } = req.body;
    const update = {};
    if (name) update.name = name;
    if (email) update.email = email;
    if (password) update.passwordHash = await bcrypt.hash(password, 10);
    if (role) {
      const allowed = ['admin', 'dispatcher', 'driver'];
      if (!allowed.includes(role)) return res.status(400).json({ message: 'Invalid role' });
      update.role = role;
    }
    const user = await User.findByIdAndUpdate(id, update, { new: true, runValidators: true }).select('name email role');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    // handle duplicate email gracefully
    if (err.code === 11000) return res.status(409).json({ message: 'Email already in use' });
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createUser, updateUser, deleteUser };
