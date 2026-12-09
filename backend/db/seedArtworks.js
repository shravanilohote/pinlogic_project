const fs = require('fs');
const path = require('path');

const SEED_ARTWORKS = [
  {
    file: 'fashion-trench.jpg',
    category: 'Fashion',
    title: 'Autumn Trench Silhouettes',
    tags: 'fashion, minimal, autumn, capsule, editorial',
    description: 'Clean tailored trench layers and warm neutrals curated for effortless everyday autumn styling.',
  },
  {
    file: 'fashion-silk.jpg',
    category: 'Fashion',
    title: 'Draped Silk Evening Look',
    tags: 'fashion, silk, monochrome, evening, lookbook',
    description: 'Fluid satin textures and soft rose highlights for modern studio and evening wear.',
  },
  {
    file: 'art-bauhaus.jpg',
    category: 'Art',
    title: 'Geometric Bauhaus Study',
    tags: 'art, bauhaus, geometric, canvas, print',
    description: 'Bold primary compositions inspired by mid-century modern exhibition prints.',
  },
  {
    file: 'art-waves.jpg',
    category: 'Art',
    title: 'Chromatic Watercolor Study',
    tags: 'art, watercolor, abstract, illustration, wallart',
    description: 'Soft layered pigment washes designed for serene gallery walls and digital moodboards.',
  },
  {
    file: 'food-matcha.jpg',
    category: 'Food',
    title: 'Ceremonial Matcha Latte',
    tags: 'food, matcha, cafe, drink, morning',
    description: 'Velvety microfoam over bright Uji matcha served in handcrafted stoneware.',
  },
  {
    file: 'food-citrus.jpg',
    category: 'Food',
    title: 'Artisan Berry & Citrus Tart',
    tags: 'food, baking, tart, dessert, recipe',
    description: 'Crisp artisan pastry topped with fresh seasonal berries and bright citrus glaze.',
  },
  {
    file: 'travel-sunset.jpg',
    category: 'Travel',
    title: 'Dolomites Golden Ridge',
    tags: 'travel, mountains, sunset, hiking, alpine',
    description: 'Twilight ridges glowing above high-altitude northern Italian alpine trails.',
  },
  {
    file: 'travel-amalfi.jpg',
    category: 'Travel',
    title: 'Amalfi Coastal Terrace',
    tags: 'travel, coast, mediterranean, summer, architecture',
    description: 'Sunlit coastal umbrellas overlooking calm cobalt water along the Italian shoreline.',
  },
  {
    file: 'interior-lamp.jpg',
    category: 'Interior Design',
    title: 'Sculptural Studio Corner',
    tags: 'interior design, lounge, studio, modern, decor',
    description: 'Soft upholstered seating bathed in natural window daylight and calm plaster tones.',
  },
  {
    file: 'interior-vase.jpg',
    category: 'Interior Design',
    title: 'Minimalist Ceramic Vessel',
    tags: 'interior design, ceramics, wabisabi, home, minimal',
    description: 'Hand-thrown white stoneware vase styled on warm natural timber.',
  },
  {
    file: 'photo-lens.jpg',
    category: 'Photography',
    title: '35mm Street Rangefinder',
    tags: 'photography, film, camera, 35mm, street',
    description: 'Classic manual optics built for candid city storytelling and golden-hour portraits.',
  },
  {
    file: 'photo-prism.jpg',
    category: 'Photography',
    title: 'Window Light & Shadow Study',
    tags: 'photography, light, shadow, studio, editorial',
    description: 'Architectural daylight casting crisp geometric contrast across minimalist interiors.',
  },
  {
    file: 'tech-ui.jpg',
    category: 'Technology',
    title: 'Minimalist Creator Desk',
    tags: 'technology, workspace, setup, productivity, minimal',
    description: 'Distraction-free modern desk arrangement built for focused design and coding sessions.',
  },
  {
    file: 'tech-chip.jpg',
    category: 'Technology',
    title: 'Next-Gen Silicon Hardware',
    tags: 'technology, hardware, circuit, computing, engineering',
    description: 'Precision microchip architecture photographed in macro detail.',
  },
  {
    file: 'diy-craft.jpg',
    category: 'DIY and Crafts',
    title: 'Wheel-Thrown Pottery Craft',
    tags: 'diy, crafts, pottery, clay, handmade',
    description: 'Shaping raw stoneware clay on the wheel with wooden studio ribs and bowls.',
  },
  {
    file: 'diy-palette.jpg',
    category: 'DIY and Crafts',
    title: 'Studio Paint & Brush Palette',
    tags: 'diy, crafts, painting, brushes, color',
    description: 'Vibrant pigments and fine studio brushes arranged for weekend mixed-media projects.',
  },
  {
    file: 'nature-leaf.jpg',
    category: 'Nature',
    title: 'Dewy Botanical Foliage',
    tags: 'nature, botanical, plants, green, calm',
    description: 'Fresh morning droplets resting on vibrant emerald rainforest leaves.',
  },
  {
    file: 'nature-peaks.jpg',
    category: 'Nature',
    title: 'Misty Pine Highlands',
    tags: 'nature, forest, landscape, trees, morning',
    description: 'Lush evergreen woodland emerging through cool morning mist.',
  },
];

function ensureSeedArtworks(targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const item of SEED_ARTWORKS) {
    const filePath = path.join(targetDir, item.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`Seed photo missing at ${filePath}`);
    }
  }
}

module.exports = {
  SEED_ARTWORKS,
  ensureSeedArtworks,
};
