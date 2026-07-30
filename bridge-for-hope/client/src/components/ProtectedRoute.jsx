import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import EmptyState from './EmptyState.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, initialising } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (initialising) {
    return (
      <div className="shell page">
        <p className="muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="shell page">
        <EmptyState
          title={t('common.accessDeniedTitle')}
          body={t('common.accessDeniedBody')}
        />
      </div>
    );
  }

  return children;
}
