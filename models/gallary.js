// models/GalleryImage.js
const mongoose = require("mongoose");

const galleryImageSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },

  // Optional project metadata. October Libra uses these fields to group and
  // filter gallery images by project while other site galleries can ignore them.
  projectName: { type: String, default: "", trim: true },
  projectLocation: { type: String, default: "", trim: true },

  category: {
    type: String,
    required: true,
    enum: [
      // October Libra / construction gallery categories
      "exterior",
      "interior",
      "progress",
      "construction",
      "site",
      "projects",
      "properties",
      "team",
      "events",
      "general",

      // Existing amusement / activity gallery categories
      "rides",
      "wildlife",
      "waterpark",
      "education",
      "dining",
    ],
  },
  imageUrl: { type: String, required: true },
  description: { type: String, default: "" },
  featured: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("GalleryImage", galleryImageSchema);
