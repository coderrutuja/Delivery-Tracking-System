const Location = require('../models/Location');
const Vehicle = require('../models/Vehicle');
const { getIO } = require('../sockets');

// Save a new location (can be used by simulator)
async function createLocation(req, res, next) {
  try {
    const { vehicleId, lat, lng, speed = 0, heading = 0, at } = req.body;
    if (!vehicleId || lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'vehicleId, lat and lng are required' });
    }
    const exists = await Vehicle.exists({ _id: vehicleId });
    if (!exists) return res.status(404).json({ message: 'Vehicle not found' });

    const loc = await Location.create({ vehicle: vehicleId, coords: { lat, lng }, speed, heading, at });

    // update vehicle last ping + coords and mark status active
    await Vehicle.findByIdAndUpdate(vehicleId, {
      lastPing: loc.at,
      lastCoords: { lat, lng },
      status: 'active',
    }).exec();

    // broadcast to clients listening to this vehicle room
    try {
      const io = getIO();
      io.of('/tracking').to(String(vehicleId)).emit('location', {
        vehicleId,
        lat,
        lng,
        speed,
        heading,
        at: loc.at,
      });
    } catch (_) { /* socket not initialized in tests or local runs */ }

    res.status(201).json({ location: loc });
  } catch (err) { next(err); }
}

// History: GET /api/locations/:vehicleId?from=&to=&limit=
async function getHistory(req, res, next) {
  try {
    const { vehicleId } = req.params;
    const { from, to, limit = 500 } = req.query;
    const q = { vehicle: vehicleId };
    if (from || to) {
      q.at = {};
      if (from) q.at.$gte = new Date(from);
      if (to) q.at.$lte = new Date(to);
    }
    const points = await Location.find(q)
      .sort({ at: 1 })
      .limit(Math.min(Number(limit) || 500, 5000));
    res.json({ points });
  } catch (err) { next(err); }
}

module.exports = { createLocation, getHistory };
