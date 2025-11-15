const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    plate: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['van', 'truck', 'bike', 'car'], default: 'van' },
    status: { type: String, enum: ['idle', 'active', 'maintenance'], default: 'idle' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lastPing: { type: Date, default: null, index: true },
    lastCoords: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

// Index for sorting/filtering by created date
vehicleSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
