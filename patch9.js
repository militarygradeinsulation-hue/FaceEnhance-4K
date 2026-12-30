import fs from 'fs';
let content = fs.readFileSync('components/FaceZoomer.tsx', 'utf8');
content = content.replace(
  'img.src = imageSrc;\n    img.onload = () => {',
  'img.src = imageSrc;\n    img.onerror = () => { console.error("Failed to load image"); if(onCancel) onCancel(); };\n    img.onload = () => {'
);
fs.writeFileSync('components/FaceZoomer.tsx', content);
