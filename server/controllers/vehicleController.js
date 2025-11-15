const Vehicle = require('../models/Vehicle');
const User = require('../models/User');

async function listVehicles(req, res, next) {
  try {
    const { q = '', type, status, dateFrom, dateTo, page = 1, limit = 20, sort = '-createdAt' } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(q, 'i');
      filter.$or = [{ name: rx }, { plate: rx }];
    }
    if (type && type !== 'all') filter.type = type;
    if (status && status !== 'all') filter.status = status;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo); end.setHours(23,59,59,999); filter.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Vehicle.find(filter).populate('assignedTo', 'name email role').sort(sort).skip(skip).limit(limitNum),
      Vehicle.countDocuments(filter),
    ]);
    res.json({ vehicles: items, total, page: pageNum, pages: Math.ceil(total/limitNum) });
  } catch (err) { next(err); }
}

// derive status on the fly by lastPing freshness (active within last 2 minutes)
async function listWithLast(req, res, next) {
  try {
    const vehicles = await Vehicle.find().populate('assignedTo', 'name email role').lean();
    const now = Date.now();
    const thresholdMs = 2 * 60 * 1000;
    const mapped = vehicles.map(v => ({
      ...v,
      derivedStatus: v.lastPing && (now - new Date(v.lastPing).getTime() < thresholdMs) ? 'active' : 'idle'
    }));
    res.json({ vehicles: mapped });
  } catch (err) { next(err); }
}

async function createVehicle(req, res, next) {
  try {
    const { name, plate, type } = req.body;
    if (!name || !plate) return res.status(400).json({ message: 'Missing fields' });
    const exists = await Vehicle.findOne({ plate });
    if (exists) return res.status(409).json({ message: 'Plate already exists' });
    const v = await Vehicle.create({ name, plate, type });
    res.status(201).json({ vehicle: v });
  } catch (err) { next(err); }
}

async function updateVehicle(req, res, next) {
  try {
    const { id } = req.params;
    const { name, plate, type, status, assignedTo } = req.body;
    const update = {};
    if (name) update.name = name;
    if (plate) update.plate = plate;
    if (type) update.type = type;
    if (status) update.status = status;
    if (assignedTo !== undefined) update.assignedTo = assignedTo || null;
    const v = await Vehicle.findByIdAndUpdate(id, update, { new: true, runValidators: true }).populate('assignedTo', 'name email');
    if (!v) return res.status(404).json({ message: 'Vehicle not found' });
    res.json({ vehicle: v });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Plate already exists' });
    next(err);
  }
}

async function deleteVehicle(req, res, next) {
  try {
    const { id } = req.params;
    const v = await Vehicle.findByIdAndDelete(id);
    if (!v) return res.status(404).json({ message: 'Vehicle not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
}

async function assignVehicle(req, res, next) {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    if (userId) {
      const exists = await User.exists({ _id: userId });
      if (!exists) return res.status(404).json({ message: 'User not found' });
    }
    const v = await Vehicle.findByIdAndUpdate(id, { assignedTo: userId || null }, { new: true }).populate('assignedTo', 'name email');
    if (!v) return res.status(404).json({ message: 'Vehicle not found' });
    res.json({ vehicle: v });
  } catch (err) { next(err); }
}

module.exports = { listVehicles, listWithLast, createVehicle, updateVehicle, deleteVehicle, assignVehicle };
