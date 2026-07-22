import React from 'react';

export default function PageHeader({ title, subtitle, breadcrumb }) {
  return (
    <div className="mb-4">
      {breadcrumb && (
        <div className="flex items-center gap-2 text-xs font-semibold text-secondary mb-1">
          {breadcrumb.map((item, idx) => (
            <React.Fragment key={idx}>
              <span className={idx === breadcrumb.length - 1 ? 'text-text-primary' : 'hover:text-primary cursor-pointer transition-colors'}>
                {item}
              </span>
              {idx < breadcrumb.length - 1 && <span className="text-text-muted">/</span>}
            </React.Fragment>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-dark">{title}</h1>
          {subtitle && <p className="text-sm text-text-secondary mt-0.5">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
