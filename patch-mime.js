import fs from 'fs';
let content = fs.readFileSync('server.ts', 'utf8');

// Replace in /api/refine
content = content.replace(
  'const rawBase64 = imageBase64OrUrl.includes(\',\') \n        ? imageBase64OrUrl.split(\',\')[1] \n        : imageBase64OrUrl;',
  'const rawBase64 = imageBase64OrUrl.includes(\',\') \n        ? imageBase64OrUrl.split(\',\')[1] \n        : imageBase64OrUrl;\n      const mimeType = imageBase64OrUrl.startsWith(\'data:\') ? imageBase64OrUrl.split(\';\')[0].split(\':\')[1] : \'image/png\';'
);

content = content.replace(
  'inlineData: {\n                data: rawBase64,\n                mimeType: \'image/png\',\n              },',
  'inlineData: {\n                data: rawBase64,\n                mimeType: mimeType,\n              },'
);

fs.writeFileSync('server.ts', content);
