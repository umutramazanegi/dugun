import fs from 'fs';
let content = fs.readFileSync('src/pages/Order.tsx', 'utf8');

const targetStr = `      </div>
    </div>
  );
}   </div>

      </div>
    </div>
  );
}`;

content = content.replace(targetStr, `      </div>\n    </div>\n  );\n}`);
fs.writeFileSync('src/pages/Order.tsx', content);
