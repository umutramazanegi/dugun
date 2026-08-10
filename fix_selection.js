import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

// Add state import if needed
if (!content.includes('useState')) {
  content = content.replace('import { Link }', 'import { Link, useState }');
}

// Add state variable
content = content.replace('export function Templates() {', 'export function Templates() {\n  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);');

// Fix the card buttons
const targetStr = `                    <Link 
                      to={\`/siparis?sablon=\${template.id}\`}
                      className="w-full py-2.5 rounded-[10px] bg-[#3B3A36] text-white font-medium text-xs text-center transition-all flex items-center justify-center shadow-sm hover:bg-[#2A2926]"
                    >
                      Bu tasarımı seç
                    </Link>`;

const replacementStr = `                    <button 
                      onClick={() => setSelectedTemplateId(template.id)}
                      className={\`w-full py-2.5 rounded-[10px] font-medium text-xs text-center transition-all flex items-center justify-center shadow-sm \${selectedTemplateId === template.id ? 'bg-[#3B3A36] text-white' : 'bg-[#3B3A36]/80 text-white hover:bg-[#3B3A36]'}\`}
                    >
                      {selectedTemplateId === template.id ? '✓ Seçildi' : 'Bu tasarımı seç'}
                    </button>`;

content = content.replace(targetStr, replacementStr);

// Add the sticky bar before the last </div>
const stickyBarStr = `
      {/* Sticky Bottom Bar for Selection */}
      {selectedTemplateId && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-brand-gold/20 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50 animate-fade-in-up py-4 px-4">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <span className="text-xs text-brand-slate/60 font-medium">Seçilen: </span>
              <span className="font-serif text-brand-gold font-bold">{templates.find(t => t.id === selectedTemplateId)?.name}</span>
            </div>
            <div className="flex w-full sm:w-auto items-center gap-3">
              <Link 
                to={\`/davetiye/\${selectedTemplateId}?mode=preview\`}
                className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#FDFBF7] text-brand-slate border border-[#F2E8D5] font-medium text-sm text-center transition-all shadow-sm hover:bg-[#F2E8D5]/50"
              >
                Tasarımı İncele &rarr;
              </Link>
              <Link 
                to={\`/siparis?sablon=\${selectedTemplateId}\`}
                className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#3B3A36] text-white font-medium text-sm text-center transition-all shadow-sm hover:bg-[#2A2926]"
              >
                Siparişe geç &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
`;

content = content.replace('    </div>\n  );\n}', stickyBarStr + '    </div>\n  );\n}');

fs.writeFileSync('src/pages/Templates.tsx', content);
