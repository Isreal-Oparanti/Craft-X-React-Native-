const Story = require('../models/Story');
const User = require('../models/UserModel');
const OpenAI = require('openai');
const openai = new OpenAI({
apiKey: process.env.OPENAI_API_KEY
});

// Helper function to calculate reading time
const calculateReadingTime = (text) => {
const wordsPerMinute = 100;
const words = text.split(' ').length;
return Math.ceil(words / wordsPerMinute);
};

// Enhanced story content extraction for image consistency
const extractStoryElements = (storyContent, storyMetadata) => {
const { characters, location, theme, ageRange } = storyMetadata;

// Extract key story elements from the actual content
const sentences = storyContent.split(/[.!?]+/).filter(s => s.trim().length > 0);

// Identify main character names and descriptions from the story
const characterNames = [];
const characterDescriptions = [];

// Look for character introductions and descriptions
sentences.forEach(sentence => {
const lowerSentence = sentence.toLowerCase();

// Extract character names (typically introduced with "there was/lived/met")
const namePatterns = [
/there (?:was|lived) (?:a|an) (\w+) named (\w+)/gi,
/(\w+) was a (\w+)/gi,
/meet (\w+), (?:a|an) (\w+)/gi
];

namePatterns.forEach(pattern => {
const matches = sentence.matchAll(pattern);
for (const match of matches) {
if (match[2] && match[2].length > 2) {
characterNames.push(match[2]);
characterDescriptions.push(`${match[2]} the ${match[1]}`);
}
}
});
});

// Extract setting details from story content
const settingElements = [];
const locationKeywords = [
'forest', 'castle', 'village', 'house', 'garden', 'park', 'school', 'beach', 'mountain',
'cave', 'river', 'lake', 'farm', 'city', 'kingdom', 'palace', 'cottage', 'meadow'
];

sentences.forEach(sentence => {
locationKeywords.forEach(keyword => {
if (sentence.toLowerCase().includes(keyword) && !settingElements.includes(keyword)) {
settingElements.push(keyword);
}
});
});

return {
characterNames: characterNames.length > 0 ? characterNames : [characters || 'main character'],
characterDescriptions: characterDescriptions.length > 0 ? characterDescriptions : [characters || 'friendly character'],
settingElements: settingElements.length > 0 ? settingElements : [location || 'magical place'],
theme,
ageRange
};
};

// Create a comprehensive character style guide
const createCharacterStyleGuide = async (storyContent, storyMetadata) => {
const storyElements = extractStoryElements(storyContent, storyMetadata);

try {
const prompt = `Create a detailed visual character style guide for a children's story. Based on this story content and metadata, provide specific, consistent descriptions.

STORY CONTENT ANALYSIS:
Characters mentioned: ${storyElements.characterNames.join(', ')}
Character descriptions: ${storyElements.characterDescriptions.join(', ')}
Settings: ${storyElements.settingElements.join(', ')}
Theme: ${storyElements.theme}
Age Range: ${storyElements.ageRange}

ORIGINAL STORY EXCERPT: "${storyContent.substring(0, 500)}..."

Create a style guide with:
1. MAIN CHARACTER: Specific physical appearance (age, height, hair color, clothing style, distinctive features)
2. SUPPORTING CHARACTERS: Brief but specific descriptions
3. ART STYLE: Consistent visual approach suitable for ages ${storyElements.ageRange}
4. COLOR PALETTE: 5-7 main colors that will be used consistently
5. SETTING STYLE: How environments should look and feel

Make this VERY specific so every illustration will look consistent. Include details like:
- Exact character appearance (not just "friendly")
- Specific clothing items and colors
- Character proportions and art style
- Environmental style and mood

Format as a detailed reference guide for an illustrator.`;

const completion = await openai.chat.completions.create({
model: "gpt-4o",
messages: [
{
role: "system",
content: "You are a professional children's book art director creating detailed style guides for consistent illustration across an entire story."
},
{ role: "user", content: prompt }
],
max_tokens: 500,
temperature: 0.3 // Lower temperature for consistency
});

return completion.choices[0].message.content;
} catch (error) {
console.error('Error creating character style guide:', error);
return `Main character: ${storyElements.characterDescriptions[0] || 'friendly character'} with consistent appearance throughout the story. Setting: ${storyElements.settingElements.join(' and ')}. Age-appropriate ${storyElements.theme} theme for children ${storyElements.ageRange} years old.`;
}
};

// Enhanced page-specific scene analysis
const analyzePageScene = (pageText, pageNumber, totalPages, storyTitle) => {
const lowerText = pageText.toLowerCase();

// Determine if this is a title/opening page
const isOpeningPage = pageNumber === 1;

// Extract specific actions and emotions
const sceneElements = {
actions: [],
emotions: [],
objects: [],
timeOfDay: null,
weather: null,
location: null
};

// Action words and their visual representations
const actionMap = {
'running': 'character running with motion lines',
'walking': 'character walking peacefully',
'jumping': 'character jumping with excitement',
'flying': 'character soaring through the air',
'sleeping': 'character sleeping peacefully',
'playing': 'character engaged in playful activity',
'dancing': 'character dancing joyfully',
'singing': 'character singing with musical notes',
'laughing': 'character laughing happily',
'crying': 'character with gentle tears',
'hugging': 'characters embracing warmly',
'exploring': 'character looking around curiously',
'discovering': 'character pointing at something with wonder',
'helping': 'character helping others kindly'
};

// Emotion words and visual cues
const emotionMap = {
'happy': 'bright, cheerful expression with smile',
'excited': 'eyes wide with joy, animated pose',
'curious': 'tilted head, wondering expression',
'surprised': 'eyes wide, raised eyebrows',
'proud': 'chest out, confident smile',
'worried': 'concerned but not frightening expression',
'tired': 'sleepy eyes, relaxed posture',
'brave': 'confident stance, determined expression'
};

// Time and weather indicators
const timeMap = {
'morning': 'bright morning sunlight, soft golden light',
'afternoon': 'warm daylight, clear bright scene',
'evening': 'gentle sunset colors, warm orange light',
'night': 'soft moonlight, gentle stars, not scary'
};

const weatherMap = {
'sunny': 'bright sunshine, cheerful lighting',
'cloudy': 'soft diffused light, gentle clouds',
'rainy': 'gentle rain, child-friendly weather scene',
'snowy': 'soft falling snow, winter wonderland'
};

// Analyze the text for scene elements
Object.keys(actionMap).forEach(action => {
if (lowerText.includes(action)) {
sceneElements.actions.push(actionMap[action]);
}
});

Object.keys(emotionMap).forEach(emotion => {
if (lowerText.includes(emotion)) {
sceneElements.emotions.push(emotionMap[emotion]);
}
});

Object.keys(timeMap).forEach(time => {
if (lowerText.includes(time)) {
sceneElements.timeOfDay = timeMap[time];
}
});

Object.keys(weatherMap).forEach(weather => {
if (lowerText.includes(weather)) {
sceneElements.weather = weatherMap[weather];
}
});

return {
isOpeningPage,
sceneElements,
pageContext: `Page ${pageNumber} of ${totalPages}`,
textExcerpt: pageText.substring(0, 200) + (pageText.length > 200 ? '...' : '')
};
};

// Generate highly specific and consistent image prompts
const generateConsistentImagePrompt = (pageText, pageNumber, characterStyleGuide, storyMetadata, totalPages) => {
const sceneAnalysis = analyzePageScene(pageText, pageNumber, totalPages, storyMetadata.title);

// Build the prompt with strict consistency requirements
let prompt = `Children's book illustration, professional quality, consistent with previous pages. `;

// Add character consistency (most important part)
prompt += `CHARACTER CONSISTENCY: ${characterStyleGuide}. `;

// Add specific scene requirements
if (sceneAnalysis.isOpeningPage) {
prompt += `Opening scene introduction, showing the main character clearly. `;
}

// Add scene-specific elements
if (sceneAnalysis.sceneElements.actions.length > 0) {
prompt += `Scene action: ${sceneAnalysis.sceneElements.actions[0]}. `;
}

if (sceneAnalysis.sceneElements.emotions.length > 0) {
prompt += `Character emotion: ${sceneAnalysis.sceneElements.emotions[0]}. `;
}

if (sceneAnalysis.sceneElements.timeOfDay) {
prompt += `Lighting: ${sceneAnalysis.sceneElements.timeOfDay}. `;
}

if (sceneAnalysis.sceneElements.weather) {
prompt += `Weather: ${sceneAnalysis.sceneElements.weather}. `;
}

// Add page context from the actual text
prompt += `Scene based on: "${sceneAnalysis.textExcerpt}". `;

// Technical specifications
prompt += `Art style: Child-friendly illustration, vibrant but soft colors, age-appropriate for ${storyMetadata.ageRange} year olds. `;
prompt += `Format: Square 1024x1024px, suitable for children's book page. `;

// Consistency and safety requirements
prompt += `CRITICAL: Maintain exact same character appearance as established in the style guide. Safe, family-friendly, engaging for young children. No text in image.`;

return prompt;
};

// Split story into pages with better narrative flow
const splitIntoPages = (content, targetLength) => {
const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

// Split by paragraphs first, then by sentences if needed
const paragraphs = cleanContent.split(/\n\s*\n/).filter(p => p.trim().length > 0);
const pages = [];

let sentencesPerPage;
switch (targetLength) {
case 'Short (1-2 pages)':
sentencesPerPage = 4;
break;
case 'Medium (3-5 pages)':
sentencesPerPage = 3;
break;
case 'Long (6+ pages)':
sentencesPerPage = 2;
break;
default:
sentencesPerPage = 3;
}

if (paragraphs.length >= 2) {
// Use paragraphs as natural page breaks
paragraphs.forEach((paragraph, index) => {
// Split long paragraphs into sentences
const sentences = paragraph.match(/[^\.!?]+[\.!?]+/g) || [paragraph];

if (sentences.length <= sentencesPerPage) {
// Keep paragraph together
pages.push({
pageNumber: pages.length + 1,
text: paragraph.trim(),
imagePrompt: null,
imageUrl: null,
imageStatus: 'pending'
});
} else {
// Split long paragraph
let currentPage = '';
let sentenceCount = 0;

sentences.forEach((sentence, sentenceIndex) => {
currentPage += sentence.trim() + ' ';
sentenceCount++;

if (sentenceCount >= sentencesPerPage || sentenceIndex === sentences.length - 1) {
pages.push({
pageNumber: pages.length + 1,
text: currentPage.trim(),
imagePrompt: null,
imageUrl: null,
imageStatus: 'pending'
});
currentPage = '';
sentenceCount = 0;
}
});
}
});
} else {
// Fall back to sentence-based splitting
const sentences = cleanContent.match(/[^\.!?]+[\.!?]+/g) || [cleanContent];
let currentPage = '';
let sentenceCount = 0;

sentences.forEach((sentence, index) => {
currentPage += sentence.trim() + ' ';
sentenceCount++;

if (sentenceCount >= sentencesPerPage || index === sentences.length - 1) {
pages.push({
pageNumber: pages.length + 1,
text: currentPage.trim(),
imagePrompt: null,
imageUrl: null,
imageStatus: 'pending'
});
currentPage = '';
sentenceCount = 0;
}
});
}

return pages;
};

// Enhanced image prompt generation with consistency
const generateImagePrompts = async (pages, storyContent, storyMetadata) => {
// First, create a comprehensive character style guide
const characterStyleGuide = await createCharacterStyleGuide(storyContent, storyMetadata);

console.log('Generated Character Style Guide:', characterStyleGuide);

// Generate consistent prompts for each page
const enhancedPages = pages.map((page, index) => {
const imagePrompt = generateConsistentImagePrompt(
page.text,
page.pageNumber,
characterStyleGuide,
storyMetadata,
pages.length
);

return {
...page,
imagePrompt
};
});

return enhancedPages;
};

// Generate DALL-E image with retry logic
const generateDalleImage = async (prompt, retries = 2) => {
try {
console.log('Generating image with enhanced prompt:', prompt.substring(0, 150) + '...');

const response = await openai.images.generate({
model: "dall-e-3",
prompt: prompt,
n: 1,
size: "1024x1024",
quality: "standard",
response_format: "url",
});

const imageUrl = response.data[0].url;
console.log('DALL-E image generated successfully');

return imageUrl;
} catch (error) {
console.error(`DALL-E generation error (attempt ${3 - retries}):`, error);

if (retries > 0) {
const delay = 3000;
console.log(`Retrying in ${delay/1000} seconds... ${retries} attempts remaining`);
await new Promise(resolve => setTimeout(resolve, delay));
return generateDalleImage(prompt, retries - 1);
}

console.log('All retries failed, returning fallback image');
return 'https://via.placeholder.com/1024x1024?text=Image+Generation+Failed';
}
};

// Background image generation with real-time updates
const generateStoryImagesBackground = async (storyId, pages, storyContent, storyMetadata) => {
try {
console.log(`Starting enhanced image generation for story ${storyId}`);

await Story.findByIdAndUpdate(storyId, {
status: 'generating_images'
});

// Process images sequentially to ensure consistency
for (let i = 0; i < pages.length; i++) {
const page = pages[i];

try {
console.log(`Generating image for page ${page.pageNumber}/${pages.length}`);

// Update status to show current progress
await Story.updateOne(
{ _id: storyId, 'pages.pageNumber': page.pageNumber },
{
'$set': {
'pages.$.imageStatus': 'generating'
}
}
);

const imageUrl = await generateDalleImage(page.imagePrompt);

// Update with completed image
await Story.updateOne(
{ _id: storyId, 'pages.pageNumber': page.pageNumber },
{
'$set': {
'pages.$.imageUrl': imageUrl,
'pages.$.imageStatus': 'completed'
}
}
);

console.log(`Image completed for page ${page.pageNumber}`);

// Add delay between generations for consistency
if (i < pages.length - 1) {
await new Promise(resolve => setTimeout(resolve, 2000));
}

} catch (error) {
console.error(`Failed to generate image for page ${page.pageNumber}:`, error);

await Story.updateOne(
{ _id: storyId, 'pages.pageNumber': page.pageNumber },
{
'$set': {
'pages.$.imageStatus': 'failed',
'pages.$.imageError': error.message
}
}
);
}
}

// Final status update
const story = await Story.findById(storyId);
const failedImages = story.pages.filter(p => p.imageStatus === 'failed').length;

await Story.findByIdAndUpdate(storyId, {
status: failedImages > 0 ? 'completed_with_image_errors' : 'completed'
});

console.log(`Enhanced image generation completed for story ${storyId}`);

} catch (error) {
console.error('Background image generation error:', error);

await Story.findByIdAndUpdate(storyId, {
status: 'completed_with_image_errors'
});
}
};

// Enhanced JSON parsing
const parseStoryResponse = (response) => {
try {
const directParse = JSON.parse(response);
return directParse;
} catch (e) {
const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
if (jsonMatch) {
try {
return JSON.parse(jsonMatch[1]);
} catch (parseError) {
console.log('Failed to parse JSON from code block');
}
}

const titleMatch = response.match(/"title":\s*"([^"]+)"/);
const contentMatch = response.match(/"content":\s*"([\s\S]*?)"/);

if (titleMatch && contentMatch) {
return {
title: titleMatch[1],
content: contentMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"')
};
}

return {
title: 'Your Magical Story',
content: response
};
}
};

// Main create story function
exports.createStory = async (req, res) => {
try {
const userId = req.userId;
const {
prompt,
characters = '',
location = '',
theme = '',
artStyle = '',
length = 'Medium (3-5 pages)',
ageRange = '3-7'
} = req.body;

if (!prompt) {
return res.status(400).json({ error: 'Story prompt is required' });
}

const user = await User.findById(userId);
if (!user) {
return res.status(404).json({ error: 'User not found' });
}

// Create initial story record
const story = new Story({
userId,
title: 'Generating your magical story...',
prompt,
characters,
location,
theme,
artStyle,
length,
ageRange,
content: '',
status: 'generating'
});

await story.save();

// Generate story content
const storyContent = await generateStoryContent({
prompt,
characters,
location,
theme,
length,
ageRange,
artStyle
});

// Split into pages with better narrative flow
const pages = splitIntoPages(storyContent.content, length);

// Generate enhanced image prompts with consistency
const pagesWithPrompts = await generateImagePrompts(
pages,
storyContent.content,
{
characters,
location,
theme,
ageRange,
title: storyContent.title,
artStyle
}
);

// Update story with content and pages
story.title = storyContent.title;
story.content = storyContent.content;
story.pages = pagesWithPrompts;
story.status = 'generating_images';
await story.save();

// Send initial response
res.json({
success: true,
story: {
id: story._id,
title: story.title,
content: story.content,
pages: pagesWithPrompts,
metadata: {
wordCount: storyContent.content.split(' ').length,
readingTime: calculateReadingTime(storyContent.content),
difficulty: getDifficultyLevel(ageRange)
},
characters: story.characters,
location: story.location,
theme: story.theme,
ageRange: story.ageRange,
status: 'generating_images'
}
});

// Generate images with enhanced consistency in background
generateStoryImagesBackground(
story._id,
pagesWithPrompts,
storyContent.content,
{
characters,
location,
theme,
ageRange,
title: storyContent.title,
artStyle
}
);

} catch (error) {
console.error('Create story error:', error);
res.status(500).json({ error: 'Failed to create story' });
}
};

const generateStoryContent = async ({
prompt,
characters,
location,
theme,
length,
ageRange,
artStyle
}) => {
try {
let targetWords;
switch (length) {
case 'Short (1-2 pages)':
targetWords = '150-250';
break;
case 'Medium (3-5 pages)':
targetWords = '400-600';
break;
case 'Long (6+ pages)':
targetWords = '700-1000';
break;
default:
targetWords = '400-600';
}

const systemPrompt = `You are StoryCraft AI — a professional children's story writer. Create engaging, age-appropriate stories with consistent characters and clear narrative structure.

IMPORTANT REQUIREMENTS:
- Stories must be suitable for ages ${ageRange}
- Include specific character descriptions that can be illustrated consistently
- Write with clear, vivid scenes that work well with illustrations
- Use proper paragraph structure for natural page breaks
- Include character names and detailed descriptions
- Create engaging dialogue and descriptive scenes

CONSISTENCY REQUIREMENTS:
- If characters are mentioned, describe their appearance clearly in the story
- Include specific details about setting and environment
- Use descriptive language that helps illustrators create consistent visuals
- Maintain character traits and appearance throughout the story

RESPONSE FORMAT: Return ONLY valid JSON:
{
"title": "Story Title Here",
"content": "Full story content with clear paragraphs and character descriptions..."
}`;

const userPrompt = `Create a children's story with these details:
Story Idea: ${prompt}
${characters ? `Main Characters: ${characters}` : ''}
${location ? `Setting: ${location}` : ''}
${theme ? `Theme: ${theme}` : ''}
Target Length: ${targetWords} words
Age Range: ${ageRange} years old

IMPORTANT: Include specific character descriptions in the story itself (appearance, clothing, distinctive features) so illustrations can be consistent. Write in paragraphs that naturally break into pages. Make the story vivid and engaging with clear scenes for illustration.`;

const completion = await openai.chat.completions.create({
model: "gpt-4o",
messages: [
{ role: "system", content: systemPrompt },
{ role: "user", content: userPrompt }
],
max_tokens: 2000,
temperature: 0.8
});

const response = completion.choices[0].message.content;
const parsedResponse = parseStoryResponse(response);

return {
title: parsedResponse.title || 'Your Magical Story',
content: parsedResponse.content || response
};
} catch (error) {
console.error('OpenAI generation error:', error);
throw new Error('Failed to generate story content');
}
};

const getDifficultyLevel = (ageRange) => {
switch (ageRange) {
case '3-5':
return 'Beginner';
case '5-7':
return 'Easy';
case '7-10':
return 'Intermediate';
default:
return 'Easy';
}
};

// Export all existing functions
exports.getUserStories = async (req, res) => {
try {
const userId = req.userId;
const { page = 1, limit = 10, status } = req.query;
const query = { userId };
if (status) query.status = status;

const stories = await Story.find(query)
.sort({ createdAt: -1 })
.limit(limit * 1)
.skip((page - 1) * limit)
.select('title characters location theme createdAt status metadata pages');

const total = await Story.countDocuments(query);

res.json({
stories: stories.map(story => ({
id: story._id,
title: story.title,
characters: story.characters,
location: story.location,
theme: story.theme,
createdAt: story.createdAt,
status: story.status,
pageCount: story.pages ? story.pages.length : 0,
readingTime: story.metadata ? story.metadata.readingTime : 0
})),
pagination: {
current: page,
pages: Math.ceil(total / limit),
total
}
});
} catch (error) {
console.error('Get user stories error:', error);
res.status(500).json({ error: 'Failed to fetch stories' });
}
};

exports.getStoryById = async (req, res) => {
try {
const { storyId } = req.params;
const userId = req.userId;
const story = await Story.findOne({ _id: storyId, userId });

if (!story) {
return res.status(404).json({ error: 'Story not found' });
}

res.json({ story });
} catch (error) {
console.error('Get story error:', error);
res.status(500).json({ error: 'Failed to fetch story' });
}
};

exports.deleteStory = async (req, res) => {
try {
const { storyId } = req.params;
const userId = req.userId;
const result = await Story.deleteOne({ _id: storyId, userId });

if (result.deletedCount === 0) {
return res.status(404).json({ error: 'Story not found' });
}

res.json({ message: 'Story deleted successfully' });
} catch (error) {
console.error('Delete story error:', error);
res.status(500).json({ error: 'Failed to delete story' });
}
};

exports.checkImageGenerationStatus = async (req, res) => {
try {
const { storyId } = req.params;
const userId = req.userId;
const story = await Story.findOne({ _id: storyId, userId });

if (!story) {
return res.status(404).json({ error: 'Story not found' });
}

const imageStats = {
total: story.pages ? story.pages.length : 0,
completed: story.pages ? story.pages.filter(p => p.imageStatus === 'completed').length : 0,
pending: story.pages ? story.pages.filter(p => p.imageStatus === 'pending').length : 0,
generating: story.pages ? story.pages.filter(p => p.imageStatus === 'generating').length : 0,
failed: story.pages ? story.pages.filter(p => p.imageStatus === 'failed').length : 0
};

res.json({
storyId: story._id,
status: story.status,
imageStats,
pages: story.pages
});
} catch (error) {
console.error('Check image status error:', error);
res.status(500).json({ error: 'Failed to check image status' });
}
};

exports.retryFailedImages = async (req, res) => {
try {
const { storyId } = req.params;
const userId = req.userId;
const story = await Story.findOne({ _id: storyId, userId });

if (!story) {
return res.status(404).json({ error: 'Story not found' });
}

const failedPages = story.pages.filter(page => page.imageStatus === 'failed');

if (failedPages.length === 0) {
return res.json({
success: true,
message: 'No failed images to retry'
});
}

await Story.findByIdAndUpdate(storyId, {
status: 'retrying_images'
});

// Retry with enhanced consistency
retryFailedImagesBackground(storyId, failedPages, story.content, {
characters: story.characters,
location: story.location,
theme: story.theme,
ageRange: story.ageRange,
title: story.title,
artStyle: story.artStyle
});

res.json({
success: true,
message: `Retrying ${failedPages.length} failed images with enhanced consistency`
});

} catch (error) {
console.error('Retry failed images error:', error);
res.status(500).json({ error: 'Failed to retry images' });
}
};







// const Story = require('../models/Story');
// const User = require('../models/UserModel');
// const { GoogleGenerativeAI } = require("@google/generative-ai");

// // Initialize Gemini
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // Helper function to calculate reading time
// const calculateReadingTime = (text) => {
//   const wordsPerMinute = 100;
//   const words = text.split(' ').length;
//   return Math.ceil(words / wordsPerMinute);
// };

// // Enhanced JSON parsing
// const parseStoryResponse = (response) => {
//   try {
//     const directParse = JSON.parse(response);
//     return directParse;
//   } catch (e) {
//     const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
//     if (jsonMatch) {
//       try {
//         return JSON.parse(jsonMatch[1]);
//       } catch (parseError) {
//         console.log('Failed to parse JSON from code block');
//       }
//     }
    
//     const titleMatch = response.match(/"title":\s*"([^"]+)"/);
//     const contentMatch = response.match(/"content":\s*"([\s\S]*?)"/);
    
//     if (titleMatch && contentMatch) {
//       return {
//         title: titleMatch[1],
//         content: contentMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"')
//       };
//     }
    
//     return {
//       title: 'Your Magical Story',
//       content: response
//     };
//   }
// };

// // Generate story content using Gemini
// const generateStoryContent = async ({
//   prompt,
//   characters,
//   location,
//   theme,
//   length,
//   ageRange,
//   artStyle
// }) => {
//   try {
//     console.log('Generating story with Gemini...');
    
//     let targetWords;
//     switch (length) {
//       case 'Short (1-2 pages)':
//         targetWords = '150-250';
//         break;
//       case 'Medium (3-5 pages)':
//         targetWords = '400-600';
//         break;
//       case 'Long (6+ pages)':
//         targetWords = '700-1000';
//         break;
//       default:
//         targetWords = '400-600';
//     }
    
//     const systemPrompt = `You are StoryCraft AI — a professional children's story writer. Create engaging, age-appropriate stories with consistent characters and clear narrative structure.

// IMPORTANT REQUIREMENTS:
// - Stories must be suitable for ages ${ageRange}
// - Include specific character descriptions that can be illustrated consistently
// - Write with clear, vivid scenes that work well with illustrations
// - Use proper paragraph structure for natural page breaks
// - Include character names and detailed descriptions
// - Create engaging dialogue and descriptive scenes

// RESPONSE FORMAT: Return ONLY valid JSON:
// {
//   "title": "Story Title Here",
//   "content": "Full story content with clear paragraphs..."
// }`;
    
//     const userPrompt = `Create a children's story with these details:
// Story Idea: ${prompt}
// ${characters ? `Main Characters: ${characters}` : ''}
// ${location ? `Setting: ${location}` : ''}
// ${theme ? `Theme: ${theme}` : ''}
// Target Length: ${targetWords} words
// Age Range: ${ageRange} years old

// Write in clear paragraphs with vivid descriptions.`;
    
//     const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });
//     const result = await model.generateContent([systemPrompt, userPrompt]);
//     const response = await result.response;
//     const responseText = response.text();
    
//     console.log('Story content generated successfully');
    
//     const parsedResponse = parseStoryResponse(responseText);
    
//     return {
//       title: parsedResponse.title || 'Your Magical Story',
//       content: parsedResponse.content || responseText
//     };
//   } catch (error) {
//     console.error('Gemini generation error:', error);
//     throw new Error('Failed to generate story content: ' + error.message);
//   }
// };

// // Split story into pages
// const splitIntoPages = (content, targetLength) => {
//   const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  
//   const paragraphs = cleanContent.split(/\n\s*\n/).filter(p => p.trim().length > 0);
//   const pages = [];
  
//   let sentencesPerPage;
//   switch (targetLength) {
//     case 'Short (1-2 pages)':
//       sentencesPerPage = 4;
//       break;
//     case 'Medium (3-5 pages)':
//       sentencesPerPage = 3;
//       break;
//     case 'Long (6+ pages)':
//       sentencesPerPage = 2;
//       break;
//     default:
//       sentencesPerPage = 3;
//   }
  
//   if (paragraphs.length >= 2) {
//     paragraphs.forEach((paragraph) => {
//       const sentences = paragraph.match(/[^\.!?]+[\.!?]+/g) || [paragraph];
      
//       if (sentences.length <= sentencesPerPage) {
//         pages.push({
//           pageNumber: pages.length + 1,
//           text: paragraph.trim(),
//           imagePrompt: 'Placeholder for image prompt',
//           imageUrl: null,
//           imageStatus: 'pending'
//         });
//       } else {
//         let currentPage = '';
//         let sentenceCount = 0;
        
//         sentences.forEach((sentence, sentenceIndex) => {
//           currentPage += sentence.trim() + ' ';
//           sentenceCount++;
          
//           if (sentenceCount >= sentencesPerPage || sentenceIndex === sentences.length - 1) {
//             pages.push({
//               pageNumber: pages.length + 1,
//               text: currentPage.trim(),
//               imagePrompt: 'Placeholder for image prompt',
//               imageUrl: null,
//               imageStatus: 'pending'
//             });
//             currentPage = '';
//             sentenceCount = 0;
//           }
//         });
//       }
//     });
//   } else {
//     const sentences = cleanContent.match(/[^\.!?]+[\.!?]+/g) || [cleanContent];
//     let currentPage = '';
//     let sentenceCount = 0;
    
//     sentences.forEach((sentence, index) => {
//       currentPage += sentence.trim() + ' ';
//       sentenceCount++;
      
//       if (sentenceCount >= sentencesPerPage || index === sentences.length - 1) {
//         pages.push({
//           pageNumber: pages.length + 1,
//           text: currentPage.trim(),
//           imagePrompt: 'Placeholder for image prompt',
//           imageUrl: null,
//           imageStatus: 'pending'
//         });
//         currentPage = '';
//         sentenceCount = 0;
//       }
//     });
//   }
  
//   return pages;
// };

// const getDifficultyLevel = (ageRange) => {
//   switch (ageRange) {
//     case '3-5':
//       return 'Beginner';
//     case '5-7':
//       return 'Easy';
//     case '7-10':
//       return 'Intermediate';
//     default:
//       return 'Easy';
//   }
// };

// // Main create story function
// exports.createStory = async (req, res) => {
//   try {
//     console.log('=== CREATE STORY REQUEST ===');
//     console.log('User ID:', req.userId);
//     console.log('Request body:', JSON.stringify(req.body, null, 2));
    
//     const userId = req.userId;
//     const {
//       prompt,
//       characters = '',
//       location = '',
//       theme = '',
//       artStyle = '',
//       length = 'Medium (3-5 pages)',
//       ageRange = '3-7'
//     } = req.body;
    
//     // Validate inputs
//     if (!prompt) {
//       console.log('ERROR: Missing prompt');
//       return res.status(400).json({ 
//         success: false,
//         error: 'Story prompt is required' 
//       });
//     }
    
//     if (!userId) {
//       console.log('ERROR: Missing user ID');
//       return res.status(401).json({ 
//         success: false,
//         error: 'Authentication required' 
//       });
//     }
    
//     // Check Gemini API key
//     if (!process.env.GEMINI_API_KEY) {
//       console.log('ERROR: GEMINI_API_KEY not configured');
//       return res.status(500).json({ 
//         success: false,
//         error: 'AI service not configured' 
//       });
//     }
    
//     // Verify user exists
//     const user = await User.findById(userId);
//     if (!user) {
//       console.log('ERROR: User not found');
//       return res.status(404).json({ 
//         success: false,
//         error: 'User not found' 
//       });
//     }
    
//     console.log('Creating initial story record...');
    
//     // Create initial story record
//     const story = new Story({
//       userId,
//       title: 'Generating your magical story...',
//       prompt,
//       characters,
//       location,
//       theme,
//       artStyle,
//       length,
//       ageRange,
//       content: '',
//       status: 'generating',
//       pages: []
//     });
    
//     await story.save();
//     console.log('Initial story saved with ID:', story._id);
    
//     console.log('Generating story content with Gemini...');
    
//     // Generate story content
//     const storyContent = await generateStoryContent({
//       prompt,
//       characters,
//       location,
//       theme,
//       length,
//       ageRange,
//       artStyle
//     });
    
//     console.log('Story content generated:', {
//       title: storyContent.title,
//       contentLength: storyContent.content.length
//     });
    
//     // Split into pages
//     console.log('Splitting story into pages...');
//     const pages = splitIntoPages(storyContent.content, length);
//     console.log(`Created ${pages.length} pages`);
    
//     // Update story with content and pages
//     story.title = storyContent.title;
//     story.content = storyContent.content;
//     story.pages = pages;
//     story.status = 'completed'; // Change to completed since we're not generating images yet
//     await story.save();
    
//     console.log('Story updated successfully');
    
//     // Send response
//     const response = {
//       success: true,
//       story: {
//         id: story._id,
//         title: story.title,
//         content: story.content,
//         pages: pages,
//         metadata: {
//           wordCount: storyContent.content.split(' ').length,
//           readingTime: calculateReadingTime(storyContent.content),
//           difficulty: getDifficultyLevel(ageRange)
//         },
//         characters: story.characters,
//         location: story.location,
//         theme: story.theme,
//         ageRange: story.ageRange,
//         status: story.status
//       }
//     };
    
//     console.log('Sending success response');
//     res.json(response);
    
//     // Note: Image generation commented out for now
//     // You can uncomment and implement when ready
    
//   } catch (error) {
//     console.error('=== CREATE STORY ERROR ===');
//     console.error('Error type:', error.name);
//     console.error('Error message:', error.message);
//     console.error('Error stack:', error.stack);
    
//     res.status(500).json({ 
//       success: false,
//       error: error.message || 'Failed to create story',
//       details: process.env.NODE_ENV === 'development' ? error.stack : undefined
//     });
//   }
// };

// // Get user stories
// exports.getUserStories = async (req, res) => {
//   try {
//     const userId = req.userId;
//     const { page = 1, limit = 10, status } = req.query;
//     const query = { userId };
//     if (status) query.status = status;
    
//     const stories = await Story.find(query)
//       .sort({ createdAt: -1 })
//       .limit(limit * 1)
//       .skip((page - 1) * limit)
//       .select('title characters location theme createdAt status pages');
    
//     const total = await Story.countDocuments(query);
    
//     res.json({
//       stories: stories.map(story => ({
//         id: story._id,
//         title: story.title,
//         characters: story.characters,
//         location: story.location,
//         theme: story.theme,
//         createdAt: story.createdAt,
//         status: story.status,
//         pageCount: story.pages ? story.pages.length : 0
//       })),
//       pagination: {
//         current: parseInt(page),
//         pages: Math.ceil(total / limit),
//         total
//       }
//     });
//   } catch (error) {
//     console.error('Get user stories error:', error);
//     res.status(500).json({ error: 'Failed to fetch stories' });
//   }
// };

// // Get story by ID
// exports.getStoryById = async (req, res) => {
//   try {
//     const { storyId } = req.params;
//     const userId = req.userId;
    
//     const story = await Story.findOne({ _id: storyId, userId });
    
//     if (!story) {
//       return res.status(404).json({ error: 'Story not found' });
//     }
    
//     res.json({ story });
//   } catch (error) {
//     console.error('Get story error:', error);
//     res.status(500).json({ error: 'Failed to fetch story' });
//   }
// };

// // Delete story
// exports.deleteStory = async (req, res) => {
//   try {
//     const { storyId } = req.params;
//     const userId = req.userId;
    
//     const result = await Story.deleteOne({ _id: storyId, userId });
    
//     if (result.deletedCount === 0) {
//       return res.status(404).json({ error: 'Story not found' });
//     }
    
//     res.json({ message: 'Story deleted successfully' });
//   } catch (error) {
//     console.error('Delete story error:', error);
//     res.status(500).json({ error: 'Failed to delete story' });
//   }
// };

// // Check image generation status
// exports.checkImageGenerationStatus = async (req, res) => {
//   try {
//     const { storyId } = req.params;
//     const userId = req.userId;
    
//     const story = await Story.findOne({ _id: storyId, userId });
    
//     if (!story) {
//       return res.status(404).json({ error: 'Story not found' });
//     }
    
//     const imageStats = {
//       total: story.pages ? story.pages.length : 0,
//       completed: story.pages ? story.pages.filter(p => p.imageStatus === 'completed').length : 0,
//       pending: story.pages ? story.pages.filter(p => p.imageStatus === 'pending').length : 0,
//       generating: story.pages ? story.pages.filter(p => p.imageStatus === 'generating').length : 0,
//       failed: story.pages ? story.pages.filter(p => p.imageStatus === 'failed').length : 0
//     };
    
//     res.json({
//       storyId: story._id,
//       status: story.status,
//       imageStats,
//       pages: story.pages
//     });
//   } catch (error) {
//     console.error('Check image status error:', error);
//     res.status(500).json({ error: 'Failed to check image status' });
//   }
// };