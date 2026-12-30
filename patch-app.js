import fs from 'fs';
let content = fs.readFileSync('App.tsx', 'utf8');
content = content.replace(
  'const activeEnhancedUrl = mode === \'SINGLE_ENHANCE\'',
  'console.log("App render: activeEnhancedUrl length=", (mode === \'SINGLE_ENHANCE\' ? (imageState?.history?.[imageState.currentVersionIndex ?? 0]?.url || imageState?.enhancedUrl) : (multiState.history?.[multiState.currentVersionIndex ?? 0]?.url || multiState.enhancedUrl))?.length);\n  const activeEnhancedUrl = mode === \'SINGLE_ENHANCE\''
);
fs.writeFileSync('App.tsx', content);
