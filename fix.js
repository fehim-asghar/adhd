const fs = require('fs');
const path = require('path');
const files = [
  'src/app/setup-study.tsx',
  'src/app/setup-gym.tsx',
  'src/app/index.tsx',
  'src/app/explore.tsx',
  'src/hooks/useMountEngine.ts'
];
files.forEach(f => {
  const p = path.join(__dirname, f);
  if (fs.existsSync(p)) {
    let content = fs.readFileSync(p, 'utf8');
    content = content.replace(/\\`/g, '`');
    fs.writeFileSync(p, content);
  }
});
console.log('Fixed backticks');
