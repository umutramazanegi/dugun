import fs from 'fs';
let content = fs.readFileSync('src/pages/Order.tsx', 'utf8');

const targetStr = `<img 
                src={selectedTemplate.imgUrl} 
                alt={selectedTemplate.name}
                className="absolute inset-0 w-full h-full object-cover"
              />`;

const replacementStr = `{selectedTemplate.videoUrl ? (
                <video 
                  src={selectedTemplate.videoUrl}
                  autoPlay loop muted playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img 
                  src={selectedTemplate.imgUrl || undefined} 
                  alt={selectedTemplate.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}`;

content = content.replace(targetStr, replacementStr);
fs.writeFileSync('src/pages/Order.tsx', content);
