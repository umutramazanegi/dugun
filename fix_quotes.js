import fs from 'fs';
let content = fs.readFileSync('src/pages/Invitation.tsx', 'utf8');

// Replace className="...${...}..." with className={`...${...}...`}
content = content.replace(/className="([^"]*\$\{[^"]*)"/g, 'className={`$1`}');

fs.writeFileSync('src/pages/Invitation.tsx', content);
