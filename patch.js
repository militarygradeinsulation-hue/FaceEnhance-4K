import fs from 'fs';
let content = fs.readFileSync('components/FaceZoomer.tsx', 'utf8');
content = content.replace(
  'const draw = useCallback(() => {',
  'const draw = useCallback(() => {\n    if (containerRef.current && canvasRef.current) {\n      console.log("DRAW: width=", containerRef.current.clientWidth, " height=", containerRef.current.clientHeight, " img=", !!image);\n    }'
);
content = content.replace(
  'img.onload = () => {',
  'img.onload = () => {\n      console.log("Image loaded", img.width, img.height);'
);
fs.writeFileSync('components/FaceZoomer.tsx', content);
