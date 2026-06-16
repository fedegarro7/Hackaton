interface PageContainerProps {
  children: React.ReactNode;
  /** Extra Tailwind classes to apply to the container. */
  className?: string;
}

/**
 * Shared page wrapper that provides consistent max-width, padding and centering
 * for all authenticated page-level views.
 */
export default function PageContainer({ children, className = '' }: PageContainerProps) {
  return (
    <div className={`max-w-5xl mx-auto px-6 py-8 ${className}`.trim()}>
      {children}
    </div>
  );
}
