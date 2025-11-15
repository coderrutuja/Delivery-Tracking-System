const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const { signToken } = require('../utils/jwt');

async function registerAdmin(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });
    const existing = await Admin.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already in use' });
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await Admin.create({ name, email, passwordHash });
    const token = signToken({ id: admin._id, role: 'admin' });
    res.status(201).json({ token, admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (err) {
    next(err);
  }
}

async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const token = signToken({ id: admin._id, role: 'admin' });
    res.json({ token, admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  const admin = await Admin.findById(req.user.id).select('name email role');
  if (!admin) return res.status(404).json({ message: 'Not found' });
  res.json({ admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
}

async function changePassword(req, res, next){
  try {
    const { current, next: nextPwd } = req.body || {};
    if (!current || !nextPwd) return res.status(400).json({ message: 'Missing fields' });
    if (String(nextPwd).length < 6) return res.status(400).json({ message: 'Password too short' });
    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: 'Not found' });
    const ok = await bcrypt.compare(current, admin.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid current password' });
    admin.passwordHash = await bcrypt.hash(String(nextPwd), 10);
    await admin.save();
    res.json({ success: true });
  } catch (err) { next(err); }
}

module.exports = { registerAdmin, loginAdmin, me, changePassword };
