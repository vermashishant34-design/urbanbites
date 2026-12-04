import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(__dirname, '../../../frontend/public/images');

const PROMPT_TO_FILE = Object.freeze({
  'juicy double cheeseburger sesame bun lettuce tomato melted cheddar double beef patty, french fries behind, flying basil leaves and cherry tomatoes, warm rim lighting, dark moody restaurant background, cinematic food photography':
    'hero-burger.jpg',
  'wood fired margherita pizza fresh basil mozzarella tomato, rustic wooden board, warm moody lighting, dark restaurant background, cinematic food photography':
    'hero-pizza.jpg',
  'creamy pasta dish with fresh herbs and parmesan in a ceramic bowl, warm dramatic lighting, dark moody background, cinematic food photography':
    'hero-pasta.jpg',
  'juicy cheeseburger with lettuce tomato melted cheese on a dark rustic plate, top down, warm lighting, appetizing food photography':
    'classic-burger.jpg',
  'wood fired margherita pizza with fresh basil on a rustic wooden board, top down, warm lighting, food photography':
    'pizza.jpg',
  'fresh pasta with tomato basil and parmesan in a ceramic bowl, top down, warm lighting, food photography':
    'pasta.jpg',
  'iced cola drink with lime and ice cubes in a glass on a dark background, refreshing beverage photography, top down':
    'cola.jpg',
  'chocolate cake slice with berries and cream on a white plate, elegant dessert photography, warm lighting':
    'dessert.jpg',
  'grilled chicken wraps with fresh vegetables cut in half on a white plate, top down, warm lighting, food photography':
    'wraps.jpg',
  'juicy double cheeseburger sesame bun lettuce tomato melted cheddar double beef patty, french fries, warm rim lighting, dark moody background, cinematic food photography':
    'classic-burger.jpg',
  'wood fired margherita pizza fresh basil mozzarella tomato on rustic board, warm lighting, food photography':
    'pizza.jpg',
  'golden crispy french fries in a bowl with salt, warm lighting, food photography':
    'fries.jpg',
  'iced cold coffee with whipped cream and chocolate drizzle in a glass, refreshing beverage photography, warm lighting':
    'cold-coffee.jpg',
  'wood fired pepperoni margherita pizza with basil leaves and cherry tomatoes, warm dramatic lighting, dark background, cinematic food photography':
    'pizza-banner.jpg',
  'friendly young indian woman portrait smiling, warm natural lighting, professional headshot, neutral background':
    'avatar-priya.jpg',
  'friendly young indian man portrait smiling, warm natural lighting, professional headshot, neutral background':
    'avatar-rohit.jpg',
  'friendly young indian woman portrait smiling warmly, natural lighting, professional headshot, neutral background':
    'avatar-sneha.jpg',
});

const KEY_TO_FILE = Object.freeze({
  'hero-burger': 'hero-burger.jpg',
  'hero-pizza': 'hero-pizza.jpg',
  'hero-pasta': 'hero-pasta.jpg',
  'classic-burger': 'classic-burger.jpg',
  burgers: 'classic-burger.jpg',
  pizza: 'pizza.jpg',
  'margherita-pizza': 'pizza.jpg',
  pasta: 'pasta.jpg',
  cola: 'cola.jpg',
  drinks: 'cola.jpg',
  dessert: 'dessert.jpg',
  desserts: 'dessert.jpg',
  wraps: 'wraps.jpg',
  fries: 'fries.jpg',
  'french-fries': 'fries.jpg',
  'cold-coffee': 'cold-coffee.jpg',
  'pizza-banner': 'pizza-banner.jpg',
  'avatar-priya': 'avatar-priya.jpg',
  'avatar-rohit': 'avatar-rohit.jpg',
  'avatar-sneha': 'avatar-sneha.jpg',
});

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="Urban Bites dish placeholder">
  <rect width="800" height="600" fill="#F3E8D5"/>
  <circle cx="400" cy="280" r="88" fill="#0F5132" fill-opacity="0.12"/>
  <circle cx="400" cy="280" r="56" fill="#0F5132" fill-opacity="0.18"/>
  <text x="400" y="420" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#0F5132">Urban Bites</text>
</svg>`;

function resolveAllowListedFile(query) {
  const key = typeof query?.key === 'string' ? query.key.trim().toLowerCase() : '';
  if (key && Object.hasOwn(KEY_TO_FILE, key)) {
    return KEY_TO_FILE[key];
  }
  const prompt =
    typeof query?.prompt === 'string'
      ? query.prompt.trim().toLowerCase().replace(/\s+/g, ' ')
      : '';
  if (prompt && Object.hasOwn(PROMPT_TO_FILE, prompt)) {
    return PROMPT_TO_FILE[prompt];
  }
  return null;
}

export const mediaRouter = express.Router();

mediaRouter.get('/ide/v1/text_to_image', async (req, res) => {
  const filename = resolveAllowListedFile(req.query);

  if (!filename) {
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(PLACEHOLDER_SVG);
  }

  const resolvedPath = path.resolve(IMAGES_DIR, filename);
  if (!resolvedPath.startsWith(`${IMAGES_DIR}${path.sep}`)) {
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(PLACEHOLDER_SVG);
  }

  try {
    const fileBuffer = await fs.readFile(resolvedPath);
    const contentType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(fileBuffer);
  } catch {
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(PLACEHOLDER_SVG);
  }
});

export default mediaRouter;
