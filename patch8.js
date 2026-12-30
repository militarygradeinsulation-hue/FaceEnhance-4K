import fs from 'fs';
let content = fs.readFileSync('components/FaceZoomer.tsx', 'utf8');
content = content.replace(
  'const scaleX = (clientWidth * 0.75) / img.width;',
  'const scaleX = (clientWidth * 0.75) / (img.width || 1);'
);
content = content.replace(
  'const scaleY = (clientHeight * 0.75) / img.height;',
  'const scaleY = (clientHeight * 0.75) / (img.height || 1);'
);
content = content.replace(
  'const scaleX = (clientWidth * 0.75) / image.width;',
  'const scaleX = (clientWidth * 0.75) / (image.width || 1);'
);
content = content.replace(
  'const scaleY = (clientHeight * 0.75) / image.height;',
  'const scaleY = (clientHeight * 0.75) / (image.height || 1);'
);
fs.writeFileSync('components/FaceZoomer.tsx', content);
