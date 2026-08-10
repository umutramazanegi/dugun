import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

// Ensure state is imported
if (!content.includes('useState')) {
  content = content.replace('import { Link } from "react-router-dom";', 'import { Link } from "react-router-dom";\nimport { useState } from "react";');
}

// Add state to component
if (!content.includes('const [selectedTemplateId, setSelectedTemplateId]')) {
  content = content.replace('export function Templates() {', 'export function Templates() {\n  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);');
}

// Replace Mobile-Friendly buttons
const mobileButtons = `                  {/* Mobile-Friendly Visible Action Buttons */}
                  <div className="p-4 pt-0 grid grid-cols-2 gap-2 border-t border-brand-slate/5 bg-gray-50/50">
                    <Link 
                      to={\`/davetiye/\${template.id}\`}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-brand-gold hover:text-white text-brand-slate border border-brand-slate/15 font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5 text-brand-gold group-hover:text-white" /> Ön İzle
                    </Link>
                    <Link 
                      to={\`/siparis?sablon=\${template.id}\`}
                      className="py-2.5 px-3 rounded-xl bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Seç
                    </Link>
                  </div>`;

const newMobileButtons = `                  {/* Custom Action Buttons */}
                  <div className="p-4 pt-0 flex flex-col gap-2 bg-white rounded-b-3xl">
                    <Link 
                      to={\`/davetiye/\${template.id}?mode=preview\`}
                      className="w-full py-2.5 rounded-[10px] bg-[#FDFBF7] text-brand-slate border border-[#F2E8D5] font-medium text-xs text-center transition-all flex items-center justify-center shadow-sm hover:bg-[#F2E8D5]/50"
                    >
                      Tasarımı İncele
                    </Link>
                    <button 
                      onClick={() => setSelectedTemplateId(template.id)}
                      className={\`w-full py-2.5 rounded-[10px] font-medium text-xs text-center transition-all flex items-center justify-center shadow-sm \${selectedTemplateId === template.id ? 'bg-[#3B3A36] text-white' : 'bg-[#3B3A36]/80 text-white hover:bg-[#3B3A36]'}\`}
                    >
                      {selectedTemplateId === template.id ? '✓ Seçildi' : 'Bu tasarımı seç'}
                    </button>
                    <div className="text-center mt-2 flex flex-col gap-0.5">
                      <span className="text-xs text-brand-slate font-medium flex items-center justify-center gap-1">
                        ✨ {template.name}
                      </span>
                      <span className="text-[10px] text-brand-slate/40">Tek renk</span>
                    </div>
                  </div>`;

content = content.replace(mobileButtons, newMobileButtons);

// Replace Desktop Overlay Buttons
const desktopButtons = `                      {/* Desktop Hover Quick Action Overlay */}
                      <div className="absolute inset-0 bg-brand-slate/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm">
                        <Link 
                          to={\`/davetiye/\${template.id}\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-white text-brand-slate hover:bg-brand-gold hover:text-white font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <Eye className="w-4 h-4" /> Ön İzleme Yap
                        </Link>
                        <Link 
                          to={\`/siparis?sablon=\${template.id}\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Şablonu Seç
                        </Link>
                      </div>`;

const newDesktopButtons = `                      {/* Desktop Hover Quick Action Overlay */}
                      <div className="absolute inset-0 bg-brand-slate/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm z-10">
                        <Link 
                          to={\`/davetiye/\${template.id}?mode=preview\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-white text-brand-slate hover:bg-brand-gold hover:text-white font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <Eye className="w-4 h-4" /> Tasarımı İncele
                        </Link>
                        <button 
                          onClick={(e) => { e.preventDefault(); setSelectedTemplateId(template.id); }}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-[#3B3A36] text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> {selectedTemplateId === template.id ? '✓ Seçildi' : 'Bu tasarımı seç'}
                        </button>
                      </div>`;

content = content.replace(desktopButtons, newDesktopButtons);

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
