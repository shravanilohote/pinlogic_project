const fs = require('fs');
const path = require('path');

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEditorialSvg({
  width = 600,
  height = 800,
  bg1,
  bg2,
  accent1,
  accent2,
  ink = '#1F2028',
  label,
  title,
  subtitle,
  motif,
}) {
  const cx = width / 2;
  const cy = height * 0.44;
  let motifSvg = '';

  switch (motif) {
    case 'fashion-arch':
      motifSvg = `
        <path d="M150 ${height * 0.72} L150 ${height * 0.34} A150 150 0 0 1 450 ${height * 0.34} L450 ${height * 0.72} Z" fill="${accent1}" opacity="0.9"/>
        <ellipse cx="${cx}" cy="${height * 0.33}" rx="68" ry="94" fill="${bg1}" opacity="0.88"/>
        <path d="M210 ${height * 0.72} C230 ${height * 0.52}, 370 ${height * 0.52}, 390 ${height * 0.72} Z" fill="${accent2}"/>
        <circle cx="${cx + 86}" cy="${height * 0.25}" r="36" fill="${accent2}" opacity="0.55"/>
      `;
      break;
    case 'fashion-silk':
      motifSvg = `
        <path d="M0 ${height * 0.28} Q${width * 0.35} ${height * 0.14}, ${width} ${height * 0.36} L${width} ${height * 0.78} Q${width * 0.52} ${height * 0.62}, 0 ${height * 0.76} Z" fill="${accent1}" opacity="0.85"/>
        <path d="M0 ${height * 0.48} Q${width * 0.55} ${height * 0.34}, ${width} ${height * 0.54} L${width} ${height * 0.88} Q${width * 0.45} ${height * 0.72}, 0 ${height * 0.90} Z" fill="${accent2}" opacity="0.72"/>
        <circle cx="${cx}" cy="${cy - 30}" r="88" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.75"/>
      `;
      break;
    case 'art-bauhaus':
      motifSvg = `
        <rect x="85" y="120" width="210" height="210" rx="18" fill="${accent1}"/>
        <circle cx="385" cy="245" r="115" fill="${accent2}" opacity="0.9"/>
        <path d="M95 ${height * 0.68} L300 ${height * 0.44} L505 ${height * 0.68} Z" fill="${ink}" opacity="0.85"/>
        <circle cx="240" cy="${height * 0.56}" r="52" fill="${bg1}"/>
      `;
      break;
    case 'art-waves':
      motifSvg = `
        <circle cx="${cx}" cy="${cy - 40}" r="145" fill="${accent1}" opacity="0.82"/>
        <circle cx="${cx + 55}" cy="${cy + 30}" r="110" fill="${accent2}" opacity="0.75"/>
        <path d="M60 ${height * 0.58} Q190 ${height * 0.46}, 300 ${height * 0.58} T540 ${height * 0.58}" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity="0.85"/>
        <path d="M60 ${height * 0.64} Q190 ${height * 0.52}, 300 ${height * 0.64} T540 ${height * 0.64}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.6"/>
      `;
      break;
    case 'food-matcha':
      motifSvg = `
        <circle cx="${cx}" cy="${cy}" r="165" fill="#FFFFFF" opacity="0.88"/>
        <circle cx="${cx}" cy="${cy}" r="132" fill="${accent1}"/>
        <circle cx="${cx - 18}" cy="${cy - 14}" r="76" fill="${accent2}" opacity="0.7"/>
        <ellipse cx="${cx - 34}" cy="${cy - 32}" rx="28" ry="14" transform="rotate(-24 ${cx - 34} ${cy - 32})" fill="#FFFFFF" opacity="0.45"/>
        <circle cx="${cx + 125}" cy="${cy + 135}" r="42" fill="${accent2}" opacity="0.8"/>
      `;
      break;
    case 'food-citrus':
      motifSvg = `
        <circle cx="${cx - 45}" cy="${cy - 35}" r="118" fill="${accent1}"/>
        <circle cx="${cx - 45}" cy="${cy - 35}" r="98" fill="#FFFDF6" opacity="0.9"/>
        <circle cx="${cx - 45}" cy="${cy - 35}" r="84" fill="${accent1}" opacity="0.85"/>
        <line x1="${cx - 129}" y1="${cy - 35}" x2="${cx + 39}" y2="${cy - 35}" stroke="#FFFDF6" stroke-width="5"/>
        <line x1="${cx - 45}" y1="${cy - 119}" x2="${cx - 45}" y2="${cy + 49}" stroke="#FFFDF6" stroke-width="5"/>
        <circle cx="${cx + 95}" cy="${cy + 95}" r="78" fill="${accent2}" opacity="0.92"/>
      `;
      break;
    case 'travel-sunset':
      motifSvg = `
        <circle cx="${cx}" cy="${height * 0.36}" r="112" fill="${accent1}"/>
        <path d="M0 ${height * 0.56} Q160 ${height * 0.44}, 320 ${height * 0.55} T600 ${height * 0.50} L600 ${height} L0 ${height} Z" fill="${accent2}" opacity="0.88"/>
        <path d="M0 ${height * 0.67} Q220 ${height * 0.58}, 420 ${height * 0.66} T600 ${height * 0.62} L600 ${height} L0 ${height} Z" fill="${ink}" opacity="0.85"/>
      `;
      break;
    case 'travel-amalfi':
      motifSvg = `
        <rect x="88" y="96" width="424" height="${height * 0.58}" rx="212" fill="${accent1}" opacity="0.28"/>
        <path d="M120 ${height * 0.66} L120 ${height * 0.34} A180 180 0 0 1 480 ${height * 0.34} L480 ${height * 0.66} Z" fill="${accent2}" opacity="0.82"/>
        <circle cx="385" cy="${height * 0.28}" r="42" fill="#FFE082"/>
        <path d="M120 ${height * 0.55} Q240 ${height * 0.49}, 360 ${height * 0.55} T480 ${height * 0.53} L480 ${height * 0.66} L120 ${height * 0.66} Z" fill="#FFFFFF" opacity="0.4"/>
      `;
      break;
    case 'interior-lamp':
      motifSvg = `
        <rect x="115" y="105" width="370" height="${height * 0.56}" rx="28" fill="#FFFFFF" opacity="0.45"/>
        <path d="M210 ${height * 0.34} L390 ${height * 0.34} L430 ${height * 0.48} L170 ${height * 0.48} Z" fill="${accent1}"/>
        <rect x="292" y="${height * 0.48}" width="16" height="${height * 0.16}" fill="${ink}" opacity="0.8"/>
        <ellipse cx="${cx}" cy="${height * 0.64}" rx="74" ry="16" fill="${accent2}"/>
        <circle cx="${cx + 110}" cy="${height * 0.25}" r="48" fill="${accent2}" opacity="0.45"/>
      `;
      break;
    case 'interior-vase':
      motifSvg = `
        <path d="M245 ${height * 0.28} Q215 ${height * 0.42}, 190 ${height * 0.56} Q185 ${height * 0.69}, 300 ${height * 0.69} Q415 ${height * 0.69}, 410 ${height * 0.56} Q385 ${height * 0.42}, 355 ${height * 0.28} Z" fill="${accent1}"/>
        <path d="M300 ${height * 0.29} C275 ${height * 0.18}, 220 ${height * 0.15}, 185 ${height * 0.20}" fill="none" stroke="${accent2}" stroke-width="8" stroke-linecap="round"/>
        <path d="M305 ${height * 0.29} C330 ${height * 0.16}, 385 ${height * 0.13}, 420 ${height * 0.19}" fill="none" stroke="${accent2}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="185" cy="${height * 0.20}" r="18" fill="${accent2}"/>
        <circle cx="420" cy="${height * 0.19}" r="22" fill="${accent2}"/>
      `;
      break;
    case 'photo-lens':
      motifSvg = `
        <rect x="90" y="${height * 0.22}" width="420" height="${height * 0.42}" rx="36" fill="${ink}"/>
        <rect x="235" y="${height * 0.17}" width="130" height="44" rx="14" fill="${ink}"/>
        <circle cx="${cx}" cy="${height * 0.43}" r="108" fill="#FFFFFF" opacity="0.16"/>
        <circle cx="${cx}" cy="${height * 0.43}" r="82" fill="${accent1}"/>
        <circle cx="${cx}" cy="${height * 0.43}" r="48" fill="${accent2}" opacity="0.88"/>
        <circle cx="${cx - 20}" cy="${height * 0.40}" r="16" fill="#FFFFFF" opacity="0.65"/>
      `;
      break;
    case 'photo-prism':
      motifSvg = `
        <polygon points="${cx},115 495,${height * 0.62} 105,${height * 0.62}" fill="#FFFFFF" opacity="0.45"/>
        <polygon points="105,${height * 0.62} 285,${height * 0.36} 495,${height * 0.62}" fill="${accent1}" opacity="0.82"/>
        <line x1="60" y1="${height * 0.36}" x2="265" y2="${height * 0.40}" stroke="#FFFFFF" stroke-width="6" opacity="0.85"/>
        <line x1="335" y1="${height * 0.40}" x2="540" y2="${height * 0.31}" stroke="${accent2}" stroke-width="10"/>
        <line x1="340" y1="${height * 0.42}" x2="540" y2="${height * 0.46}" stroke="${accent1}" stroke-width="10"/>
      `;
      break;
    case 'tech-ui':
      motifSvg = `
        <rect x="80" y="110" width="440" height="${height * 0.50}" rx="28" fill="#181926" opacity="0.92"/>
        <rect x="115" y="150" width="160" height="22" rx="11" fill="${accent1}"/>
        <rect x="115" y="196" width="370" height="110" rx="18" fill="${accent2}" opacity="0.32"/>
        <circle cx="170" cy="251" r="28" fill="${accent2}"/>
        <rect x="220" y="232" width="220" height="14" rx="7" fill="#FFFFFF" opacity="0.85"/>
        <rect x="220" y="258" width="145" height="12" rx="6" fill="#FFFFFF" opacity="0.45"/>
        <rect x="115" y="330" width="175" height="72" rx="16" fill="#FFFFFF" opacity="0.12"/>
        <rect x="310" y="330" width="175" height="72" rx="16" fill="${accent1}" opacity="0.35"/>
      `;
      break;
    case 'tech-chip':
      motifSvg = `
        <rect x="150" y="${height * 0.22}" width="300" height="300" rx="44" fill="${ink}"/>
        <rect x="195" y="${height * 0.22 + 45}" width="210" height="210" rx="28" fill="${accent1}" opacity="0.9"/>
        <circle cx="${cx}" cy="${height * 0.22 + 150}" r="56" fill="${accent2}"/>
        <circle cx="${cx}" cy="${height * 0.22 + 150}" r="22" fill="#FFFFFF" opacity="0.9"/>
      `;
      break;
    case 'diy-craft':
      motifSvg = `
        <circle cx="225" cy="${height * 0.34}" r="110" fill="${accent1}" opacity="0.85"/>
        <circle cx="375" cy="${height * 0.44}" r="115" fill="${accent2}" opacity="0.82"/>
        <rect x="180" y="${height * 0.50}" width="240" height="84" rx="42" fill="#FFFFFF" opacity="0.72"/>
        <circle cx="230" cy="${height * 0.54}" r="14" fill="${accent1}"/>
        <circle cx="300" cy="${height * 0.54}" r="14" fill="${ink}"/>
        <circle cx="370" cy="${height * 0.54}" r="14" fill="${accent2}"/>
      `;
      break;
    case 'diy-palette':
      motifSvg = `
        <rect x="96" y="110" width="190" height="190" rx="28" fill="${accent1}"/>
        <rect x="314" y="110" width="190" height="190" rx="95" fill="${accent2}"/>
        <rect x="96" y="325" width="190" height="190" rx="95" fill="${ink}" opacity="0.85"/>
        <rect x="314" y="325" width="190" height="190" rx="28" fill="#FFFFFF" opacity="0.75"/>
      `;
      break;
    case 'nature-leaf':
      motifSvg = `
        <path d="M300 ${height * 0.16} C440 ${height * 0.24}, 470 ${height * 0.48}, 300 ${height * 0.66} C130 ${height * 0.48}, 160 ${height * 0.24}, 300 ${height * 0.16} Z" fill="${accent1}"/>
        <line x1="300" y1="${height * 0.22}" x2="300" y2="${height * 0.69}" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.75"/>
        <line x1="300" y1="${height * 0.36}" x2="372" y2="${height * 0.30}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
        <line x1="300" y1="${height * 0.46}" x2="225" y2="${height * 0.39}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
        <circle cx="430" cy="${height * 0.24}" r="42" fill="${accent2}" opacity="0.75"/>
      `;
      break;
    default:
      motifSvg = `
        <circle cx="${cx}" cy="${height * 0.32}" r="96" fill="${accent1}"/>
        <path d="M60 ${height * 0.66} L240 ${height * 0.36} L390 ${height * 0.56} L480 ${height * 0.42} L560 ${height * 0.66} Z" fill="${accent2}" opacity="0.88"/>
      `;
      break;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="25%" cy="20%" r="75%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  ${motifSvg}
  <rect x="44" y="${height - 178}" width="${width - 88}" height="134" rx="22" fill="#FFFFFF" fill-opacity="0.76"/>
  <rect x="64" y="${height - 154}" width="144" height="28" rx="14" fill="${ink}" fill-opacity="0.1"/>
  <text x="136" y="${height - 135}" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="${ink}">${escapeXml(label.toUpperCase())}</text>
  <text x="64" y="${height - 96}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="26" font-weight="800" fill="${ink}">${escapeXml(title)}</text>
  <text x="64" y="${height - 66}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="16" font-weight="500" fill="${ink}" fill-opacity="0.7">${escapeXml(subtitle)}</text>
</svg>`;
}

const SEED_ARTWORKS = [
  {
    file: 'fashion-trench.svg',
    width: 600,
    height: 860,
    bg1: '#FCE7F3',
    bg2: '#FDE68A',
    accent1: '#E11D48',
    accent2: '#FB7185',
    label: 'Fashion',
    title: 'Autumn Linen Silhouettes',
    subtitle: 'Minimalist capsule wardrobe tones',
    motif: 'fashion-arch',
    category: 'Fashion',
    tags: 'fashion, minimal, autumn, capsule, editorial',
    description: 'Clean tailored layers and warm blush neutrals curated for effortless everyday autumn styling.',
  },
  {
    file: 'fashion-silk.svg',
    width: 600,
    height: 700,
    bg1: '#EDE9FE',
    bg2: '#FCE7F3',
    accent1: '#8B5CF6',
    accent2: '#EC4899',
    label: 'Fashion',
    title: 'Draped Silk Evening Look',
    subtitle: 'Soft pastel monochrome styling',
    motif: 'fashion-silk',
    category: 'Fashion',
    tags: 'fashion, silk, monochrome, evening, lookbook',
    description: 'Fluid textures and lavender-rose highlights for modern studio and evening wear.',
  },
  {
    file: 'art-bauhaus.svg',
    width: 600,
    height: 780,
    bg1: '#FFF7ED',
    bg2: '#E0E7FF',
    accent1: '#E60023',
    accent2: '#2563EB',
    label: 'Art',
    title: 'Geometric Bauhaus Study',
    subtitle: 'Primary shapes & balanced tension',
    motif: 'art-bauhaus',
    category: 'Art',
    tags: 'art, bauhaus, geometric, poster, print',
    description: 'Bold primary compositions inspired by mid-century Swiss and Bauhaus exhibition prints.',
  },
  {
    file: 'art-waves.svg',
    width: 600,
    height: 620,
    bg1: '#F3E8FF',
    bg2: '#DBEAFE',
    accent1: '#A855F7',
    accent2: '#38BDF8',
    label: 'Art',
    title: 'Chromatic Horizon Print',
    subtitle: 'Abstract gradient fluid forms',
    motif: 'art-waves',
    category: 'Art',
    tags: 'art, abstract, gradient, illustration, wallart',
    description: 'Soft layered pigment waves designed for serene gallery walls and digital moodboards.',
  },
  {
    file: 'food-matcha.svg',
    width: 600,
    height: 820,
    bg1: '#ECFDF5',
    bg2: '#FEF9C3',
    accent1: '#15803D',
    accent2: '#84CC16',
    label: 'Food',
    title: 'Ceremonial Matcha Latte',
    subtitle: 'Stone-ground whisked morning ritual',
    motif: 'food-matcha',
    category: 'Food',
    tags: 'food, matcha, cafe, drink, morning',
    description: 'Velvety microfoam over bright Uji matcha served in handcrafted stoneware.',
  },
  {
    file: 'food-citrus.svg',
    width: 600,
    height: 660,
    bg1: '#FFFBEB',
    bg2: '#FFE4E6',
    accent1: '#F59E0B',
    accent2: '#FB7185',
    label: 'Food',
    title: 'Blood Orange & Honey Tart',
    subtitle: 'Bright weekend patisserie notes',
    motif: 'food-citrus',
    category: 'Food',
    tags: 'food, baking, citrus, dessert, recipe',
    description: 'Crisp almond crust topped with whipped mascarpone and caramelized winter citrus slices.',
  },
  {
    file: 'travel-sunset.svg',
    width: 600,
    height: 900,
    bg1: '#FFEDD5',
    bg2: '#E9D5FF',
    accent1: '#F97316',
    accent2: '#7C3AED',
    label: 'Travel',
    title: 'Dolomites Golden Ridge',
    subtitle: 'Alpine dusk above the treeline',
    motif: 'travel-sunset',
    category: 'Travel',
    tags: 'travel, mountains, sunset, hiking, alpine',
    description: 'Twilight ridges glowing amber and violet along high-altitude northern Italian trails.',
  },
  {
    file: 'travel-amalfi.svg',
    width: 600,
    height: 740,
    bg1: '#E0F2FE',
    bg2: '#FEF3C7',
    accent1: '#0284C7',
    accent2: '#0EA5E9',
    label: 'Travel',
    title: 'Mediterranean Archway',
    subtitle: 'Sunlit coastal terrace views',
    motif: 'travel-amalfi',
    category: 'Travel',
    tags: 'travel, coast, mediterranean, summer, architecture',
    description: 'Whitewashed terraces overlooking calm cobalt water in late afternoon light.',
  },
  {
    file: 'interior-lamp.svg',
    width: 600,
    height: 840,
    bg1: '#F5F5F4',
    bg2: '#FFE4E6',
    accent1: '#E11D48',
    accent2: '#F59E0B',
    label: 'Interior Design',
    title: 'Sculptural Studio Corner',
    subtitle: 'Warm diffused ambient lighting',
    motif: 'interior-lamp',
    category: 'Interior Design',
    tags: 'interior design, lighting, studio, modern, decor',
    description: 'Pleated statement lamp paired with travertine curves and soft daylight plaster.',
  },
  {
    file: 'interior-vase.svg',
    width: 600,
    height: 680,
    bg1: '#FAF5FF',
    bg2: '#FCE7F3',
    accent1: '#D97706',
    accent2: '#059669',
    label: 'Interior Design',
    title: 'Terracotta & Olive Stems',
    subtitle: 'Organic wabi-sabi shelf styling',
    motif: 'interior-vase',
    category: 'Interior Design',
    tags: 'interior design, ceramics, wabisabi, home, minimal',
    description: 'Hand-thrown stoneware vessel balanced with botanical branches on natural oak shelving.',
  },
  {
    file: 'photo-lens.svg',
    width: 600,
    height: 760,
    bg1: '#E2E8F0',
    bg2: '#FCE7F3',
    accent1: '#E60023',
    accent2: '#6366F1',
    label: 'Photography',
    title: '35mm Street Rangefinder',
    subtitle: 'Analog film grain & crisp glass',
    motif: 'photo-lens',
    category: 'Photography',
    tags: 'photography, film, camera, 35mm, street',
    description: 'Classic manual optics built for candid city storytelling and golden-hour portraits.',
  },
  {
    file: 'photo-prism.svg',
    width: 600,
    height: 580,
    bg1: '#EFF6FF',
    bg2: '#FDF2F8',
    accent1: '#EC4899',
    accent2: '#3B82F6',
    label: 'Photography',
    title: 'Glass Prism Refraction',
    subtitle: 'Studio light & spectrum study',
    motif: 'photo-prism',
    category: 'Photography',
    tags: 'photography, light, prism, studio, editorial',
    description: 'Splitting crisp afternoon window rays across frosted acrylic for dreamy portrait flares.',
  },
  {
    file: 'tech-ui.svg',
    width: 600,
    height: 800,
    bg1: '#E0E7FF',
    bg2: '#F3E8FF',
    accent1: '#E60023',
    accent2: '#60A5FA',
    label: 'Technology',
    title: 'Glassmorphic Workspace UI',
    subtitle: 'Clean spatial interface tokens',
    motif: 'tech-ui',
    category: 'Technology',
    tags: 'technology, ui, design system, interface, darkmode',
    description: 'Translucent cards, subtle hairlines, and high-contrast typography for modern web apps.',
  },
  {
    file: 'tech-chip.svg',
    width: 600,
    height: 640,
    bg1: '#ECFEFF',
    bg2: '#EDE9FE',
    accent1: '#4F46E5',
    accent2: '#06B6D4',
    label: 'Technology',
    title: 'Next-Gen Silicon Core',
    subtitle: 'Minimalist hardware architecture',
    motif: 'tech-chip',
    category: 'Technology',
    tags: 'technology, hardware, ai, computing, minimal',
    description: 'High-efficiency compute layout rendered as a crisp technical poster.',
  },
  {
    file: 'diy-craft.svg',
    width: 600,
    height: 850,
    bg1: '#FEF2F2',
    bg2: '#FEF3C7',
    accent1: '#F43F5E',
    accent2: '#F59E0B',
    label: 'DIY and Crafts',
    title: 'Handmade Clay Coasters',
    subtitle: 'Weekend air-dry ceramic project',
    motif: 'diy-craft',
    category: 'DIY and Crafts',
    tags: 'diy, crafts, clay, handmade, ceramics',
    description: 'Speckled terrazzo-inspired coasters sculpted with simple kitchen tools and matte sealant.',
  },
  {
    file: 'diy-palette.svg',
    width: 600,
    height: 690,
    bg1: '#F0FDF4',
    bg2: '#FCE7F3',
    accent1: '#10B981',
    accent2: '#F472B6',
    label: 'DIY and Crafts',
    title: 'Block Print Color Swatches',
    subtitle: 'Linocut paper & fabric stamps',
    motif: 'diy-palette',
    category: 'DIY and Crafts',
    tags: 'diy, crafts, printmaking, stationery, pattern',
    description: 'Playful modular stamps carved for custom wrapping paper, tote bags, and journal covers.',
  },
  {
    file: 'nature-leaf.svg',
    width: 600,
    height: 880,
    bg1: '#DCFCE7',
    bg2: '#E0F2FE',
    accent1: '#16A34A',
    accent2: '#FBBF24',
    label: 'Nature',
    title: 'Botanical Canopy Study',
    subtitle: 'Morning dew & emerald veins',
    motif: 'nature-leaf',
    category: 'Nature',
    tags: 'nature, botanical, plants, green, calm',
    description: 'Sun-filtered rainforest foliage celebrating quiet natural symmetry and vibrant chlorophyll greens.',
  },
  {
    file: 'nature-peaks.svg',
    width: 600,
    height: 600,
    bg1: '#E0F2FE',
    bg2: '#ECFDF5',
    accent1: '#F97316',
    accent2: '#0F766E',
    label: 'Nature',
    title: 'Misty Pine Highlands',
    subtitle: 'Crisp mountain air & dawn light',
    motif: 'nature-peaks',
    category: 'Nature',
    tags: 'nature, mountains, landscape, forest, morning',
    description: 'Layered alpine valleys emerging through cool morning fog at first light.',
  },
];

function ensureSeedArtworks(targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const item of SEED_ARTWORKS) {
    const filePath = path.join(targetDir, item.file);
    fs.writeFileSync(filePath, buildEditorialSvg(item), 'utf8');
  }
}

module.exports = {
  SEED_ARTWORKS,
  ensureSeedArtworks,
};
