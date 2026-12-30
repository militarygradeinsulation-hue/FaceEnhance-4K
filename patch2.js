import fs from 'fs';
let content = fs.readFileSync('App.tsx', 'utf8');
content = content.replace(
  'originalUrl: URL.createObjectURL(file),',
  'originalUrl: reader.result as string,'
);
fs.writeFileSync('App.tsx', content);
