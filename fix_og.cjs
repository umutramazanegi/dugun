const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  "desc = `${dayString ? `${dayString} · ` : ''}${timeString ? `${timeString}\\\\n` : ''}${invitation.location || ''}`.trim();",
  "desc = `${dayString ? `${dayString} · ` : ''}${timeString ? `${timeString} - ` : ''}${invitation.location || ''}`.trim();"
);

code = code.replace(
  "if (invitation.heroPhotoUrl) {",
  `if (invitation.heroPhotoUrl) {
            imageUrl = invitation.heroPhotoUrl.startsWith('http') ? invitation.heroPhotoUrl : \`https://dugun.polimersoft.com\${invitation.heroPhotoUrl}\`;
          } else if (invitation.templateId && defaultWeddingConfigs[invitation.templateId]) {
            imageUrl = defaultWeddingConfigs[invitation.templateId].heroPhotoUrl;
          } else if (defaultWeddingConfigs[slug]) {
            imageUrl = defaultWeddingConfigs[slug].heroPhotoUrl;
          }
          if (imageUrl && !imageUrl.startsWith('http')) {
             imageUrl = \`https://dugun.polimersoft.com\${imageUrl}\`;
          }
          if (false) {`
);

fs.writeFileSync('server.ts', code);
