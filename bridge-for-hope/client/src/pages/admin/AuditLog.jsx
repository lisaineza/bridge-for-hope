import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import Notice from '../../components/Notice.jsx';

export default function AuditLog() {
  const { t, i18n } = useTranslation();
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/admin/audit-log')
      .then(({ data }) => setEntries(data.data))
      .catch((err) => setError(readApiError(err)));
  }, []);

  const timestamp = new Intl.DateTimeFormat(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
    dateStyle: 'short',
    timeStyle: 'short'
  });

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('admin.title')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('admin.auditTitle')}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {t('admin.auditLede')}
          </p>
        </div>
      </div>

      {error ? <Notice tone="error">{error.message}</Notice> : null}

      <div className="table-wrap">
        <table className="ledger">
          <thead>
            <tr>
              <th>{t('admin.colWhen')}</th>
              <th>{t('admin.colWho')}</th>
              <th>{t('admin.colAction')}</th>
              <th>{t('admin.colEntity')}</th>
              <th>{t('admin.colIp')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="figure">{timestamp.format(new Date(entry.createdAt))}</td>
                <td>{entry.actor?.fullName ?? 'System'}</td>
                <td className="figure">{entry.action}</td>
                <td className="figure" style={{ fontSize: '0.75rem' }}>
                  {entry.entityType}/{entry.entityId.slice(0, 8)}
                </td>
                <td className="figure">{entry.ipAddress ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
