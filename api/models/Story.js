const mongoose = require('mongoose');

const pageSchema = new mongoose.Schema({
  pageNumber: { type: Number, required: true },
  text: { type: String, required: true },
  imagePrompt: { type: String },
  imageUrl: { type: String },
  imageStatus: { 
    type: String, 
    enum: ['pending', 'generating', 'completed', 'failed'], 
    default: 'pending' 
  },
  imageError: { type: String }
});

const storySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: false },
  prompt: { type: String, required: true },
  characters: String,
  location: String,
  theme: String,
  artStyle: String,
  length: String,
  ageRange: String,
  pages: [pageSchema],
  status: { 
    type: String, 
    enum: ['generating', 'generating_images', 'completed', 'completed_with_image_errors', 'failed'], 
    default: 'generating' 
  },
  metadata: {
    wordCount: Number,
    readingTime: Number,
    difficulty: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Story', storySchema);