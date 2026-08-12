const fs = require('fs');
let code = fs.readFileSync('src/pages/Admin.tsx', 'utf8');

// Replace states
code = code.replace(
  "const [activeTab, setActiveTab] = useState<'invitations' | 'users' | 'rsvps' | 'wall' | 'settings' | 'platform_stats'>('invitations');",
  "const [activeTab, setActiveTab] = useState<'invitations' | 'users' | 'rsvps' | 'wall' | 'settings' | 'platform_stats'>(() => (localStorage.getItem('adminActiveTab') as any) || 'invitations');"
);
code = code.replace(
  "const [isLoggedIn, setIsLoggedIn] = useState(false);",
  "const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('adminLoggedIn') === 'true');"
);
code = code.replace(
  "const [userRole, setUserRole] = useState<'admin' | 'company' | 'couple' | null>(null);",
  "const [userRole, setUserRole] = useState<'admin' | 'company' | 'couple' | null>(() => localStorage.getItem('adminRole') as any || null);"
);
code = code.replace(
  "const [editingSlug, setEditingSlug] = useState<string | null>(null);",
  "const [editingSlug, setEditingSlug] = useState<string | null>(() => localStorage.getItem('adminEditingSlug') || null);"
);

// handleLogin persistence
code = code.replace(
  /const data = await response\.json\(\)\.catch\(\(\) => \(\{ success: false, message: 'Sunucu yanıtı okunamadı' \}\)\);\s*if \(data\.success\) \{\s*setIsLoggedIn\(true\);\s*setUserRole\(data\.user\.role\);/,
  `const data = await response.json().catch(() => ({ success: false, message: 'Sunucu yanıtı okunamadı' }));
      
      if (data.success) {
        setIsLoggedIn(true);
        setUserRole(data.user.role);
        localStorage.setItem('adminLoggedIn', 'true');
        localStorage.setItem('adminRole', data.user.role);
`
);

// Add useEffect for tab and slug persistence
const useEffectCode = `
  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (editingSlug) {
      localStorage.setItem('adminEditingSlug', editingSlug);
    } else {
      localStorage.removeItem('adminEditingSlug');
    }
  }, [editingSlug]);
`;

code = code.replace(
  "const fetchUsers = () => {",
  useEffectCode + "\n  const fetchUsers = () => {"
);

// Handle logout
code = code.replace(
  /onClick=\{\(\) => \{\s*setIsLoggedIn\(false\);\s*setUserRole\(null\);\s*setActiveTab\('invitations'\);\s*\}\}/,
  `onClick={() => {
                  setIsLoggedIn(false);
                  setUserRole(null);
                  setActiveTab('invitations');
                  setEditingSlug(null);
                  localStorage.removeItem('adminLoggedIn');
                  localStorage.removeItem('adminRole');
                  localStorage.removeItem('adminActiveTab');
                  localStorage.removeItem('adminEditingSlug');
                }}`
);

fs.writeFileSync('src/pages/Admin.tsx', code);
