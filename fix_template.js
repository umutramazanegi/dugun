import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

content = content.replace(')} ) : ( <img', ') : ( <img');
content = content.replace('className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"\n                      />', 'className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"\n                      />\n                      )}');

fs.writeFileSync('src/pages/Templates.tsx', content);
