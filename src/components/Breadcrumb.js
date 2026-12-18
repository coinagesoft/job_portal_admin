import Link from 'next/link';
import { Home, ChevronRight } from 'lucide-react';

/**
 * Modern flex breadcrumb pill used across admin pages.
 * @param {{ items: Array<{ label: string, href?: string }> }} props
 */
export default function Breadcrumb({ items = [] }) {
  return (
    <div className="box-breadcrumb">
      <nav aria-label="Breadcrumb" className="modern-breadcrumb">
        {items.map((item, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === items.length - 1;

          return (
            <span key={`${item.label}-${idx}`} className="modern-breadcrumb-item">
              {!isFirst && (
                <ChevronRight
                  size={14}
                  color="#94a3b8"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              {item.href && !isLast ? (
                <Link href={item.href} className="modern-breadcrumb-link">
                  {isFirst && <Home size={14} strokeWidth={2} aria-hidden="true" />}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span className="modern-breadcrumb-current">
                  {isFirst && <Home size={14} strokeWidth={2} aria-hidden="true" />}
                  <span>{item.label}</span>
                </span>
              )}
            </span>
          );
        })}
      </nav>
    </div>
  );
}
