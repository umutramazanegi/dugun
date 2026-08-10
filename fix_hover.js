import fs from 'fs';
let content = fs.readFileSync('src/pages/Templates.tsx', 'utf8');

const targetStr = `                      {/* Desktop Hover Quick Action Overlay */}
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

const replacementStr = `                      {/* Desktop Hover Quick Action Overlay */}
                      <div className="absolute inset-0 bg-brand-slate/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm z-10">
                        <Link 
                          to={\`/davetiye/\${template.id}?mode=preview\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-white text-brand-slate hover:bg-brand-gold hover:text-white font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <Eye className="w-4 h-4" /> Tasarımı İncele
                        </Link>
                        <Link 
                          to={\`/siparis?sablon=\${template.id}\`}
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-[#3B3A36] text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Bu tasarımı seç
                        </Link>
                      </div>`;

content = content.replace(targetStr, replacementStr);
fs.writeFileSync('src/pages/Templates.tsx', content);
