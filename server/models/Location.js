const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true, index: true },
    coords: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    speed: { type: Number, default: 0 },
    heading: { type: Number, default: 0 },
    at: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

locationSchema.index({ vehicle: 1, at: -1 });

module.exports = mongoose.model('Location', locationSchema);
