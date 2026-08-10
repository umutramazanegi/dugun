sed -i 's/<img/\{template.videoUrl ? ( <video src={template.videoUrl} autoPlay loop muted playsInline className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out" \/> ) : ( <img/g' src/pages/Templates.tsx
sed -i 's/ease-out"\n                      \/>/ease-out" \/> )}/g' src/pages/Templates.tsx
