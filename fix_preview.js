import fs from 'fs';
let content = fs.readFileSync('src/pages/Invitation.tsx', 'utf8');

// Add useLocation
if (content.includes('import { useParams, Link } from "react-router-dom";')) {
  content = content.replace('import { useParams, Link } from "react-router-dom";', 'import { useParams, Link, useLocation } from "react-router-dom";');
} else if (content.includes('import { useParams, Link,')) {
  if (!content.includes('useLocation')) {
    content = content.replace('import { useParams, Link,', 'import { useParams, Link, useLocation,');
  }
}

content = content.replace('export function Invitation() {\n  const { slug } = useParams<{ slug: string }>();', 'export function Invitation() {\n  const { slug } = useParams<{ slug: string }>();\n  const location = useLocation();\n  const isPreviewMode = new URLSearchParams(location.search).get("mode") === "preview";');

// Find the <main> tag and close it, then add preview panel at the end of the root div.
// The root div is `<div className="..."> ... </main> </div>`
const previewBar = `

      {/* PREVIEW MODE FLOATING BAR */}
      {isPreviewMode && (
        <div className="fixed bottom-6 left-0 right-0 z-[100] px-4 pointer-events-none">
          <div className="bg-[#2A2926] text-white rounded-3xl max-w-sm mx-auto p-5 shadow-2xl border border-white/10 pointer-events-auto">
            <h4 className="text-brand-gold text-sm font-medium flex items-center justify-center gap-1.5 mb-1">
              ✨ {config.couple.bride} & {config.couple.groom} Davetiyesi
            </h4>
            <p className="text-[11px] text-white/60 text-center mb-4 leading-relaxed px-2">
              Önce tasarımı gezin, beğendiyseniz seçip sipariş adımına geçin.
            </p>
            <div className="flex flex-col gap-2">
              <Link
                to={\`/siparis?sablon=\${activeSlug}\`}
                className="w-full py-3 bg-[#44423E] hover:bg-[#55534E] text-white rounded-xl font-medium text-xs text-center transition-colors shadow-sm"
              >
                Bu Tasarımı Seç
              </Link>
              <Link
                to={\`/siparis?sablon=\${activeSlug}&paket=tam-paket\`}
                className="w-full py-3 bg-brand-gold hover:bg-brand-gold-light text-white rounded-xl font-medium text-xs text-center transition-colors shadow-sm"
              >
                Siparişe geç - 650 TL
              </Link>
            </div>
          </div>
        </div>
      )}
`;

content = content.replace('      </main>\n    </div>\n  );\n}', '      </main>' + previewBar + '\n    </div>\n  );\n}');

fs.writeFileSync('src/pages/Invitation.tsx', content);
