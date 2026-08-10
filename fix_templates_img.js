import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

const targetStr = `src={template.imgUrl}`;
const replacementStr = `src={template.imgUrl || undefined}`;

content = content.replace(targetStr, replacementStr);
fs.writeFileSync('src/pages/Templates.tsx', content);
