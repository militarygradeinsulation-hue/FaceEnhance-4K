import fs from 'fs';
let content = fs.readFileSync('components/MultiImageSynthesizer.tsx', 'utf8');
content = content.replace(
  'url: URL.createObjectURL(file),',
  'url: ev.target?.result as string,'
);
fs.writeFileSync('components/MultiImageSynthesizer.tsx', content);
