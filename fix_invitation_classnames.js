import fs from 'fs';
let content = fs.readFileSync('src/pages/Invitation.tsx', 'utf8');

// The script broke className={`... ${theme... by not adding the closing `} at the end of className
content = content.replace(/className=\{\`text-3xl sm:text-5xl mb-4 \$\{theme\.fontTitle\} \$\{theme\.text\}/g, 'className={`text-3xl sm:text-5xl mb-4 ${theme.fontTitle} ${theme.text}`}');
content = content.replace(/className=\{\`text-center py-12 px-6 \$\{theme\.background\}/g, 'className={`text-center py-12 px-6 ${theme.background}`}');

// Also wait, I replaced font-serif with ${theme.fontTitle}
// But if it was inside a normal string "font-serif text-xl" -> it became "${theme.fontTitle} text-xl", which is not a template literal if the string started with ".
// This is why I have so many errors.
// I should just pull the file from git or reset it, and then do it correctly.
