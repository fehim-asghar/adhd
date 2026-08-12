const fs = require('fs');
const path = require('path');

const files = [
  'src/db/database.ts',
  'src/constants/theme.ts',
  'src/app/_layout.tsx',
  'src/components/app-tabs.tsx',
  'src/hooks/useMountEngine.ts',
  'src/app/index.tsx',
  'src/app/setup-study.tsx',
  'src/app/setup-gym.tsx',
  'src/app/explore.tsx',
  'src/app/braindump.tsx'
];

let mdContent = '# Life OS: Code for the 12 Slices\n\nThis document contains the complete source code for all the files created and modified to implement the 12-step MVP.\n\n';

for (const file of files) {
  const p = path.join(__dirname, file);
  if (fs.existsSync(p)) {
    const code = fs.readFileSync(p, 'utf8');
    mdContent += `## \${file}\n\n\`\`\`typescript\n\${code}\n\`\`\`\n\n`;
  }
}

const outPath = 'C:\\\\Users\\\\faheem\\\\.gemini\\\\antigravity-ide\\\\brain\\\\68c6d2c1-8b3f-49cb-b7cc-b00ce841a682\\\\all_source_code.md';
fs.writeFileSync(outPath, mdContent);
