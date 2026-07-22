import React from 'react';
import AccessDenied from './AccessDenied';

export default function ProtectedRoute({ user, allowedRoles = [], onBack, children }) {
  if (!user) {
    // If we're somehow missing user state, we should prompt re-login.
    // In App.jsx this state usually forces a full unmount, but as a safeguard we return null or generic message.
    return (
      <div className="h-full flex items-center justify-center bg-[var(--bg-base)]">
        <div className="p-8 text-center text-[var(--text-muted)] animate-pulse">
          Session expired. Please log in again.
        </div>
      </div>
    );
  }

  // If no allowed roles specified, we assume any authenticated user can view
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <AccessDenied onBack={onBack} />;
  }

  return <>{children}</>;
}
