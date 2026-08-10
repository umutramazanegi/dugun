export interface Theme {
  background: string;
  text: string;
  primary: string;
  secondary: string;
  accent: string;
  fontTitle: string;
  fontBody: string;
  cardStyle: string;
  buttonStyle: string;
  borderStyle: string;
}

export function getTheme(slug: string): Theme {
  switch (slug) {
    case 'kus-civiltisi':
      return {
        background: 'bg-[#F2F5F0]',
        text: 'text-[#2C3E2D]',
        primary: 'bg-[#4A6741]',
        secondary: 'bg-[#8CA881]',
        accent: 'text-[#4A6741]',
        fontTitle: 'font-sans font-bold tracking-tight',
        fontBody: 'font-sans font-light',
        cardStyle: 'rounded-[40px] shadow-xl bg-white/60 backdrop-blur-sm border-0',
        buttonStyle: 'rounded-full bg-[#4A6741] hover:bg-[#385130] text-white',
        borderStyle: 'border-[#8CA881]/30',
      };
    case 'cennet-bahcesi':
      return {
        background: 'bg-[#F0F5F1]',
        text: 'text-[#1A3320]',
        primary: 'bg-[#2E5939]',
        secondary: 'bg-[#A3C4AC]',
        accent: 'text-[#2E5939]',
        fontTitle: 'font-serif italic',
        fontBody: 'font-serif',
        cardStyle: 'rounded-tl-[60px] rounded-br-[60px] shadow-lg bg-white border-2 border-[#2E5939]/10',
        buttonStyle: 'rounded-tl-[20px] rounded-br-[20px] bg-[#2E5939] hover:bg-[#1A3320] text-white',
        borderStyle: 'border-[#2E5939]/20',
      };
    case 'sahil-masali':
      return {
        background: 'bg-[#F0F7FA]',
        text: 'text-[#1B3B59]',
        primary: 'bg-[#407B9E]',
        secondary: 'bg-[#B0D4E3]',
        accent: 'text-[#407B9E]',
        fontTitle: 'font-sans uppercase tracking-widest',
        fontBody: 'font-sans',
        cardStyle: 'rounded-2xl shadow-xl shadow-[#407B9E]/10 bg-white/90',
        buttonStyle: 'rounded-xl bg-[#407B9E] hover:bg-[#2C5A76] text-white',
        borderStyle: 'border-[#407B9E]/20',
      };
    case 'gelinin-ruyasi':
    case 'gul-cesmesi':
      return {
        background: 'bg-[#FFF5F7]',
        text: 'text-[#592631]',
        primary: 'bg-[#9E5A69]',
        secondary: 'bg-[#E3B0BA]',
        accent: 'text-[#9E5A69]',
        fontTitle: 'font-serif font-medium',
        fontBody: 'font-serif font-light',
        cardStyle: 'rounded-full px-8 pb-16 pt-8 shadow-sm bg-white border border-[#9E5A69]/20',
        buttonStyle: 'rounded-full bg-[#9E5A69] hover:bg-[#7D4551] text-white',
        borderStyle: 'border-[#9E5A69]/20',
      };
    case 'modern':
      return {
        background: 'bg-[#FAFAFA]',
        text: 'text-[#111111]',
        primary: 'bg-[#000000]',
        secondary: 'bg-[#E5E5E5]',
        accent: 'text-[#000000]',
        fontTitle: 'font-mono uppercase tracking-tighter',
        fontBody: 'font-sans',
        cardStyle: 'rounded-none border-2 border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]',
        buttonStyle: 'rounded-none bg-black hover:bg-gray-800 text-white border-2 border-black',
        borderStyle: 'border-black',
      };
    case 'klasik-davetiye':
    default:
      return {
        background: 'bg-brand-ivory',
        text: 'text-brand-slate',
        primary: 'bg-brand-gold',
        secondary: 'bg-brand-gold/20',
        accent: 'text-brand-gold',
        fontTitle: 'font-serif',
        fontBody: 'font-light',
        cardStyle: 'rounded-3xl shadow-xl bg-white border border-brand-gold/10',
        buttonStyle: 'rounded-xl bg-brand-gold hover:bg-brand-gold-light text-white',
        borderStyle: 'border-brand-gold/20',
      };
  }
}
