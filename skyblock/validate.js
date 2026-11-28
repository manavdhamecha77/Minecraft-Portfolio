// Validation script to check all integrations
const fs = require('fs');

console.log('=== Skyblock Portfolio Validation ===\n');

// 1. Check resources.js exists and size
console.log('1. Checking resources.js...');
try {
  const stats = fs.statSync('dist/resources.js');
  console.log(`   ✓ File exists: ${(stats.size / 1024).toFixed(1)} KB`);
  const content = fs.readFileSync('dist/resources.js', 'utf-8');
  const hasTextures = content.includes('"textures":{');
  const hasModels = content.includes('"models":{');
  const hasStates = content.includes('"states":{');
  if (hasTextures && hasModels && hasStates) {
    console.log('   ✓ Contains textures, models, and states');
  } else {
    console.log('   ✗ Missing data sections');
  }
} catch (e) {
  console.log(`   ✗ Error: ${e.message}`);
}

// 2. Check critical block names appear in resources
console.log('\n2. Checking critical block presence...');
try {
  const resourcesContent = fs.readFileSync('dist/resources.js', 'utf-8');
  const criticalBlocks = [
    'grass_block', 'spruce_stairs', 'oak_log', 'glass_pane',
    'lantern', 'enchanting_table', 'chest', 'lectern'
  ];
  let found = 0;
  for (const block of criticalBlocks) {
    if (resourcesContent.includes(`"${block}":`)) found++;
  }
  console.log(`   ✓ ${found}/${criticalBlocks.length} critical blocks found in pack`);
} catch (e) {
  console.log(`   ✗ Error: ${e.message}`);
}

// 3. Check layout.js exports
console.log('\n3. Checking layout.js structure...');
const layoutContent = fs.readFileSync('dist/layout.js', 'utf-8');
const requiredExports = [
  'CONFIG', 'blocks', 'heights', 'stations', 'signs', 'effects',
  'key', 'elevation', 'random', 'place',
  'makeTerrain', 'pavilion', 'cottage', 'sanctuary', 'workshop',
  'journeyGarden', 'postalStation', 'landmarkOak'
];
let missingExports = [];
for (const exp of requiredExports) {
  if (!layoutContent.includes(exp)) {
    missingExports.push(exp);
  }
}
if (missingExports.length) {
  console.log(`   ✗ Missing exports: ${missingExports.join(', ')}`);
} else {
  console.log(`   ✓ All ${requiredExports.length} required exports present`);
}

// 4. Check mesh.js exports
console.log('\n4. Checking mesh.js exports...');
const meshContent = fs.readFileSync('dist/mesh.js', 'utf-8');
const meshExports = ['modelGeometry', 'collide', 'compileWorld'];
let missingMesh = [];
for (const exp of meshExports) {
  if (!meshContent.includes(`function ${exp}`)) {
    missingMesh.push(exp);
  }
}
if (missingMesh.length) {
  console.log(`   ✗ Missing functions: ${missingMesh.join(', ')}`);
} else {
  console.log(`   ✓ All ${meshExports.length} required functions present`);
}

// 5. Check game.js integration
console.log('\n5. Checking game.js integration...');
const gameContent = fs.readFileSync('dist/game.js', 'utf-8');
const gameFeatures = [
  'buildAtlas', 'layer', 'resolveBlockModels',
  'initWorld', 'compileWorld', 'move',
  'WebGL', 'shader', 'texture'
];
let missingFeatures = [];
for (const feature of gameFeatures) {
  if (!gameContent.includes(feature)) {
    missingFeatures.push(feature);
  }
}
if (missingFeatures.length) {
  console.log(`   ✗ Missing features: ${missingFeatures.join(', ')}`);
} else {
  console.log(`   ✓ All ${gameFeatures.length} core features present`);
}

// 6. Check HTML script order
console.log('\n6. Checking HTML script load order...');
const htmlContent = fs.readFileSync('dist/index.html', 'utf-8');
const expectedOrder = ['resources.js', 'portfolio.js', 'layout.js', 'mesh.js', 'appearance.js', 'interface.js', 'game.js'];
let orderCorrect = true;
let lastIndex = -1;
for (const script of expectedOrder) {
  const index = htmlContent.indexOf(`src="${script}"`);
  if (index === -1 || index < lastIndex) {
    orderCorrect = false;
    break;
  }
  lastIndex = index;
}
if (orderCorrect) {
  console.log(`   ✓ Script load order correct: ${expectedOrder.join(' → ')}`);
} else {
  console.log(`   ✗ Script load order incorrect`);
}

// 7. File size check
console.log('\n7. Checking file sizes...');
const files = [
  'dist/resources.js',
  'dist/game.js',
  'dist/layout.js',
  'dist/mesh.js',
  'dist/portfolio.js',
  'dist/index.html',
  'dist/style.css'
];
let totalSize = 0;
for (const file of files) {
  const stats = fs.statSync(file);
  const kb = (stats.size / 1024).toFixed(1);
  console.log(`   ${file.padEnd(25)} ${kb.padStart(6)} KB`);
  totalSize += stats.size;
}
console.log(`   ${'TOTAL'.padEnd(25)} ${(totalSize / 1024).toFixed(1).padStart(6)} KB`);

console.log('\n=== Validation Complete ===');
console.log('\nTo test the application:');
console.log('1. Navigate to: http://localhost:8000');
console.log('2. Enter the world and verify the island renders correctly');
console.log('3. Use right-click on designated objects to open portfolio interfaces');
console.log('4. Press E to open the inventory and Escape to open the game menu');
console.log('5. Check void respawn by jumping off the island');
