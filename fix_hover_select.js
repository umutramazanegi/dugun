import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

const targetStr = `<Link 
                          to={\`/siparis?sablon=\${template.id}\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-[#3B3A36] text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Bu tasarımı seç
                        </Link>`;

const replacementStr = `<button 
                          onClick={(e) => { e.preventDefault(); setSelectedTemplateId(template.id); }}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-[#3B3A36] text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> {selectedTemplateId === template.id ? '✓ Seçildi' : 'Bu tasarımı seç'}
                        </button>`;

content = content.replace(targetStr, replacementStr);
fs.writeFileSync('src/pages/Templates.tsx', content);
