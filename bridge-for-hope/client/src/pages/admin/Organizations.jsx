import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import Chip from '../../components/Chip.jsx';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';

export default function Organizations() {
  const { t, i18n } = useTranslation();
  const [organizations, setOrganizations] = useState([]);
  const [reviewing, setReviewing] = useState(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/organizations');
      setOrganizations(data.data);
    } catch (err) {
      setError(readApiError(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function review(organization, status) {
    setError(null);
    try {
      await api.patch(`/admin/organizations/${organization.id}`, {
        status,
        verificationNotes: notes || null
      });
      setMessage(`${organization.name}: ${status.toLowerCase()}. The contact address has been notified.`);
      setReviewing(null);
      setNotes('');
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('admin.title')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('admin.orgTitle')}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {t('admin.orgLede')}
          </p>
        </div>
      </div>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}
      {message ? <Notice tone="success">{message}</Notice> : null}

      <div className="stack">
        {organizations.map((organization) => (
          <article key={organization.id} className="card card--ruled" data-state={organization.status}>
            <div className="spread">
              <div>
                <h3 style={{ marginBottom: '0.25rem' }}>{organization.name}</h3>
                <p className="muted" style={{ fontSize: '0.875rem', margin: 0 }}>
                  <span className="figure">{organization.registrationNo}</span> ·{' '}
                  {organization.city ? `${organization.city}, ` : ''}
                  {organization.country} · {t('admin.colRegistered')}{' '}
                  {formatDate(organization.createdAt, i18n.language)}
                </p>
              </div>
              <Chip status={organization.status} />
            </div>

            <p style={{ margin: '0.9rem 0', maxWidth: '75ch' }}>{organization.mission}</p>

            <p className="muted" style={{ fontSize: '0.875rem' }}>
              {organization.contactEmail}
              {organization.website ? (
                <>
                  {' · '}
                  <a href={organization.website} target="_blank" rel="noreferrer noopener">
                    {organization.website}
                  </a>
                </>
              ) : null}
            </p>

            <p className="muted" style={{ fontSize: '0.8125rem' }}>
              <span className="figure">{organization._count.campaigns}</span> campaigns ·{' '}
              <span className="figure">{organization._count.admins}</span> staff ·{' '}
              <span className="figure">{organization._count.beneficiaries}</span> child records
            </p>

            {organization.verificationNotes ? (
              <p className="muted" style={{ fontSize: '0.875rem' }}>
                {t('admin.reviewNotes')}: {organization.verificationNotes}
              </p>
            ) : null}

            {reviewing === organization.id ? (
              <div style={{ marginTop: '1rem' }}>
                <Field label={t('admin.reviewNotes')} hint={t('admin.reviewNotesHint')}>
                  <textarea
                    style={{ minHeight: 80 }}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </Field>
                <div className="btn-row">
                  <button type="button" className="btn" onClick={() => review(organization, 'VERIFIED')}>
                    {t('admin.verify')}
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => review(organization, 'REJECTED')}
                  >
                    {t('admin.reject')}
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => review(organization, 'SUSPENDED')}
                  >
                    {t('admin.suspend')}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setReviewing(null);
                      setNotes('');
                    }}
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setReviewing(organization.id)}
                >
                  {t('admin.colActions')}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
