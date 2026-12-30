import fs from 'fs';
let content = fs.readFileSync('components/FaceZoomer.tsx', 'utf8');
content = content.replace(
  'img.onerror = (e) => console.error("Img load error", e);\n    img.onload = () => {\n      console.log("Image loaded", img.width, img.height);',
  'img.onload = () => {'
);
content = content.replace(
  'const draw = useCallback(() => {\n    if (containerRef.current && canvasRef.current) {\n      console.log("DRAW: width=", containerRef.current.clientWidth, " height=", containerRef.current.clientHeight, " img=", !!image);\n    }',
  'const draw = useCallback(() => {'
);
fs.writeFileSync('components/FaceZoomer.tsx', content);
