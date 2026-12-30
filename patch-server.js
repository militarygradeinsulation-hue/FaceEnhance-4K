import fs from 'fs';
let content = fs.readFileSync('server.ts', 'utf8');
content = content.replace(
  /base64Result = \`data:image\/png;base64,\$\{part\.inlineData\.data\}\`;/g,
  'base64Result = \`data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}\`;'
);
fs.writeFileSync('server.ts', content);
