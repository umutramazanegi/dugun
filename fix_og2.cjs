const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  "if (false) {",
  ""
);

fs.writeFileSync('server.ts', code);
