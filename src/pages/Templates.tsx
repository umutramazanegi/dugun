import { useState } from "react";
import { Link } from "react-router-dom";
import { templates } from "../data/mockData";
import { Eye, CheckCircle } from "lucide-react";

export function Templates() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  
  const categories = ['Tümü', ...new Set(templates.map(t => t.category))];
  
  const filteredTemplates = selectedCategory === 'Tümü' 
    ? templates 
    : templates.filter(t => t.category === selectedCategory);

  return (
    <div className="min-h-screen bg-brand-ivory pt-12 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-serif text-brand-slate mb-4">Davetiye Şablonları</h1>
          <p className="text-brand-slate/60 font-light max-w-2xl mx-auto">
            Tarzınıza en uygun tasarımı seçin. Seçtiğiniz şablon, anı duvarı ve masa kartlarınızla bir bütün olarak tasarlanır.
          </p>
        </div>

        {/* Categories Filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                selectedCategory === category
                  ? 'bg-brand-slate text-white shadow-md'
                  : 'bg-white text-brand-slate/70 hover:bg-gray-50 border border-brand-slate/10'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {filteredTemplates.map(template => (
            <div key={template.id} className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-brand-slate/10 flex flex-col justify-between">
              <div>
                <div className="relative aspect-[4/5] overflow-hidden bg-gray-100">
                  <img 
                    src={template.imgUrl} 
                    alt={template.name}
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  {/* Category Badge */}
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-brand-slate shadow-sm">
                    {template.category}
                  </div>

                  {/* Desktop Hover Quick Action Overlay */}
                  <div className="absolute inset-0 bg-brand-slate/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm">
                    <Link 
                      to={`/davetiye/${template.id}`} 
                      className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-white text-brand-slate hover:bg-brand-gold hover:text-white font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" /> Ön İzleme Yap
                    </Link>
                    <Link 
                      to={`/siparis?sablon=${template.id}`} 
                      className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" /> Şablonu Seç
                    </Link>
                  </div>
                </div>

                <div className="p-5 text-center">
                  <h3 className="font-serif text-xl text-brand-slate mb-1">{template.name}</h3>
                  <span className="text-xs uppercase tracking-wider text-brand-slate/50 font-semibold">{template.category}</span>
                </div>
              </div>

              {/* Mobile-Friendly Visible Action Buttons */}
              <div className="p-4 pt-0 grid grid-cols-2 gap-2 border-t border-brand-slate/5 bg-gray-50/50">
                <Link 
                  to={`/davetiye/${template.id}`} 
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-brand-gold hover:text-white text-brand-slate border border-brand-slate/15 font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Eye className="w-3.5 h-3.5 text-brand-gold group-hover:text-white" /> Ön İzle
                </Link>
                <Link 
                  to={`/siparis?sablon=${template.id}`} 
                  className="py-2.5 px-3 rounded-xl bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Seç
                </Link>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
