import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { formatMoney, formatDate } from '../../lib/format.js';
import Chip from '../../components/Chip.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Notice from '../../components/Notice.jsx';

export default function Giving() {
  const { t, i18n } = useTranslation();
  const [donations, setDonations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/donations/mine')
      .then(({ data }) => {
        setDonations(data.data);
        setSummary(data.summary);
      })
      .catch((err) => setError(readApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const successful = donations.filter((donation) => donation.status === 'SUCCESSFUL');

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('nav.dashboard')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('donor.title')}</h1>
        </div>
        <Link to="/campaigns" className="btn btn--ghost">
          {t('campaigns.backToAll')}
        </Link>
      </div>

      {error ? <Notice tone="error">{error.message}</Notice> : null}

      <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
        <div className="stat">
          <p className="eyebrow">{t('donor.totalGiven')}</p>
          <span className="figure figure--lg">
            {formatMoney(summary?.totalGiven ?? 0, 'RWF', i18n.language)}
          </span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('donor.campaignsSupported')}</p>
          <span className="figure figure--lg">{summary?.campaignsSupported ?? 0}</span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('donor.donationCount')}</p>
          <span className="figure figure--lg">{successful.length}</span>
        </div>
      </div>

      <h2 style={{ fontSize: 'var(--step-2)' }}>{t('donor.history')}</h2>

      {loading ? <p className="muted">{t('common.loading')}</p> : null}

      {!loading && donations.length === 0 ? (
        <EmptyState
          title={t('donor.emptyTitle')}
          body={t('donor.emptyBody')}
          action={
            <Link to="/campaigns" className="btn">
              {t('home.browse')}
            </Link>
          }
        />
      ) : null}

      {donations.length > 0 ? (
        <div className="table-wrap">
          <table className="ledger">
            <thead>
              <tr>
                <th>{t('donor.colDate')}</th>
                <th>{t('donor.colCampaign')}</th>
                <th>{t('donor.colReference')}</th>
                <th>{t('donor.colStatus')}</th>
                <th style={{ textAlign: 'right' }}>{t('donor.colAmount')}</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((donation) => (
                <tr key={donation.id}>
                  <td className="figure">
                    {formatDate(donation.paidAt ?? donation.createdAt, i18n.language)}
                  </td>
                  <td>
                    {donation.campaign ? (
                      <Link to={`/campaigns/${donation.campaign.slug}`}>
                        {donation.campaign.title}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="figure">{donation.reference}</td>
                  <td>
                    <Chip status={donation.status} />
                  </td>
                  <td className="num">
                    {formatMoney(donation.amount, donation.currency, i18n.language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
