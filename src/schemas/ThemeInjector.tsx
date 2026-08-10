import { useEffect, ReactNode, CSSProperties } from 'react';
import { SchemaConfig } from './types';

interface ThemeInjectorProps {
  config: SchemaConfig;
  children: ReactNode;
  className?: string;
}

export function ThemeInjector({ config, children, className = '' }: ThemeInjectorProps) {
  // Dynamically load Google Fonts required by this schema
  useEffect(() => {
    if (!config.typography.fontImports || config.typography.fontImports.length === 0) return;

    config.typography.fontImports.forEach(fontUrl => {
      if (!document.querySelector(`link[href="${fontUrl}"]`)) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = fontUrl;
        document.head.appendChild(link);
      }
    });
  }, [config]);

  const schemaId = config.id;
  const { colors, typography } = config;

  // Generate CSS Variables strictly scoped to [data-schema="schemaId"]
  const styleVars = {
    '--theme-primary': colors.primary,
    '--theme-secondary': colors.secondary,
    '--theme-bg': colors.background,
    '--theme-surface': colors.surface,
    '--theme-text': colors.text,
    '--theme-text-muted': colors.textMuted,
    '--theme-accent': colors.accent,
    '--theme-overlay': colors.overlay,
    '--theme-card-bg': colors.cardBg,
    '--theme-card-border': colors.cardBorder,
    '--theme-button-bg': colors.buttonBg,
    '--theme-button-text': colors.buttonText,
    '--theme-font-heading': typography.headingFont,
    '--theme-font-body': typography.bodyFont,
    '--theme-font-script': typography.scriptFont,
    '--theme-heading-size': typography.headingSize,
    '--theme-body-size': typography.bodySize,
    '--theme-letter-spacing': typography.letterSpacing,
  } as CSSProperties;

  return (
    <div 
      data-schema={schemaId}
      style={styleVars}
      className={`theme-isolated-container relative transition-colors duration-700 ${className}`}
    >
      {/* Dynamic Scoped CSS Styles */}
      <style>{`
        [data-schema="${schemaId}"] {
          background-color: var(--theme-bg);
          color: var(--theme-text);
          font-family: var(--theme-font-body), sans-serif;
        }

        [data-schema="${schemaId}"] h1,
        [data-schema="${schemaId}"] h2,
        [data-schema="${schemaId}"] h3,
        [data-schema="${schemaId}"] h4,
        [data-schema="${schemaId}"] h5,
        [data-schema="${schemaId}"] h6,
        [data-schema="${schemaId}"] .schema-heading {
          font-family: var(--theme-font-heading), serif !important;
          color: var(--theme-text) !important;
          letter-spacing: var(--theme-letter-spacing) !important;
        }

        [data-schema="${schemaId}"] .schema-script {
          font-family: var(--theme-font-script), cursive !important;
          color: var(--theme-primary) !important;
        }

        [data-schema="${schemaId}"] p,
        [data-schema="${schemaId}"] span,
        [data-schema="${schemaId}"] div,
        [data-schema="${schemaId}"] label {
          font-family: var(--theme-font-body), sans-serif;
        }

        [data-schema="${schemaId}"] .schema-card {
          background-color: var(--theme-card-bg) !important;
          border-color: var(--theme-card-border) !important;
          color: var(--theme-text) !important;
        }

        [data-schema="${schemaId}"] .schema-btn-primary {
          background-color: var(--theme-button-bg) !important;
          color: var(--theme-button-text) !important;
          border-color: var(--theme-primary) !important;
        }

        [data-schema="${schemaId}"] .schema-accent-text {
          color: var(--theme-primary) !important;
        }

        [data-schema="${schemaId}"] .schema-muted-text {
          color: var(--theme-text-muted) !important;
        }
      `}</style>
      
      {children}
    </div>
  );
}
