import fs from 'fs';
let content = fs.readFileSync('components/ImageUploader.tsx', 'utf8');
content = content.replace(
  'url: URL.createObjectURL(file),',
  'url: reader.result as string,'
);
fs.writeFileSync('components/ImageUploader.tsx', content);
