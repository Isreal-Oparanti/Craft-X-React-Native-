const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const storyController = require('../controllers/story.controller');


router.use(authMiddleware);


router.post('/create', storyController.createStory);
router.get('/', storyController.getUserStories);
router.get('/:storyId', storyController.getStoryById); 
router.delete('/:storyId', storyController.deleteStory);
router.get('/:storyId/image-status', storyController.checkImageGenerationStatus);

module.exports = router;