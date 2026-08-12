const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  "imageUrl = invitation.heroPhotoUrl;\n          }",
  ""
);

fs.writeFileSync('server.ts', code);
