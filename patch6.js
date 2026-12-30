import fs from 'fs';
let content = fs.readFileSync('components/FaceZoomer.tsx', 'utf8');
content = content.replace(
  'const { clientWidth, clientHeight } = containerRef.current;',
  'const clientWidth = Math.max(containerRef.current.clientWidth, 300);\n        const clientHeight = Math.max(containerRef.current.clientHeight, 300);'
);
fs.writeFileSync('components/FaceZoomer.tsx', content);
