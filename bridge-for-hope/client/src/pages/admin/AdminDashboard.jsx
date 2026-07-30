import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { formatMoney } from '../../lib/format.js';
import Notice from '../../components/Notice.jsx';

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setStats(data))
      .catch((err) => setError(readApiError(err)));
  }, []);

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Bridge for Hope</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('admin.title')}</h1>
        </div>
        <div className="btn-row">
          <Link to="/admin/organizations" className="btn">
            {t('admin.orgTitle')}
          </Link>
          <Link to="/admin/audit-log" className="btn btn--ghost">
            {t('admin.auditTitle')}
          </Link>
        </div>
      </div>

      {error ? <Notice tone="error">{error.message}</Notice> : null}

      <div className="grid grid-4">
        <div className="stat">
          <p className="eyebrow">{t('admin.pendingVerifications')}</p>
          <span className="figure figure--lg">{stats?.pendingVerifications ?? '—'}</span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('admin.totalRaised')}</p>
          <span className="figure figure--lg">
            {formatMoney(stats?.totalRaised ?? 0, 'RWF', i18n.language)}
          </span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('admin.publishedCampaigns')}</p>
          <span className="figure figure--lg">{stats?.publishedCampaigns ?? '—'}</span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('admin.users')}</p>
          <span className="figure figure--lg">{stats?.users ?? '—'}</span>
        </div>
      </div>

      {stats?.organizationsByStatus ? (
        <>
          <h2 style={{ fontSize: 'var(--step-2)', marginTop: '2.5rem' }}>{t('admin.orgTitle')}</h2>
          <div className="grid grid-4">
            {Object.entries(stats.organizationsByStatus).map(([status, count]) => (
              <div key={status} className="stat card--ruled" data-state={status}>
                <p className="eyebrow">{status}</p>
                <span className="figure figure--lg">{count}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
