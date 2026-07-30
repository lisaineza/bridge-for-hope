import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatMoney, formatDate } from '../../lib/format.js';
import CampaignForm from './CampaignForm.jsx';
import UpdateForm from './UpdateForm.jsx';
import Chip from '../../components/Chip.jsx';
import Meter from '../../components/Meter.jsx';
import Notice from '../../components/Notice.jsx';
import EmptyState from '../../components/EmptyState.jsx';

export default function OrganizationDashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const [campaigns, setCampaigns] = useState([]);
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [updatingCampaign, setUpdatingCampaign] = useState(null);

  const orgStatus = user?.organization?.status;
  const canPublish = orgStatus === 'VERIFIED';

  const load = useCallback(async () => {
    try {
      const [campaignRes, statsRes, donationRes] = await Promise.all([
        api.get('/campaigns', { params: { pageSize: 50 } }),
        api.get('/admin/stats/organization'),
        api.get('/donations/organization')
      ]);
      setCampaigns(campaignRes.data.data);
      setStats(statsRes.data);
      setDonations(donationRes.data.data);
      setError(null);
    } catch (err) {
      setError(readApiError(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(campaign, status) {
    try {
      await api.patch(`/campaigns/${campaign.id}`, { status });
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  async function remove(campaign) {
    if (!window.confirm(t('ngo.deleteConfirm'))) return;
    try {
      await api.delete(`/campaigns/${campaign.id}`);
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{user?.organization?.name}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('ngo.title')}</h1>
        </div>
        <div className="btn-row">
          <Link to="/organization/beneficiaries" className="btn btn--ghost">
            {t('nav.beneficiaries')}
          </Link>
          <button type="button" className="btn" onClick={() => setEditing({})}>
            {t('ngo.newCampaign')}
          </button>
        </div>
      </div>

      {orgStatus === 'PENDING' ? <Notice tone="info">{t('ngo.pendingNotice')}</Notice> : null}
      {orgStatus === 'SUSPENDED' || orgStatus === 'REJECTED' ? (
        <Notice tone="error">{t('ngo.suspendedNotice')}</Notice>
      ) : null}
      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      <div className="grid grid-4" style={{ marginBottom: '2rem' }}>
        <div className="stat">
          <p className="eyebrow">{t('ngo.totalRaised')}</p>
          <span className="figure figure--lg">
            {formatMoney(stats?.totalRaised ?? 0, 'RWF', i18n.language)}
          </span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('ngo.donations')}</p>
          <span className="figure figure--lg">{stats?.donationCount ?? 0}</span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('ngo.campaignCount')}</p>
          <span className="figure figure--lg">{campaigns.length}</span>
        </div>
        <div className="stat">
          <p className="eyebrow">{t('ngo.beneficiaryCount')}</p>
          <span className="figure figure--lg">{stats?.beneficiaries ?? 0}</span>
        </div>
      </div>

      {editing ? (
        <CampaignForm
          campaign={editing.id ? editing : null}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      ) : null}

      {updatingCampaign ? (
        <UpdateForm
          campaign={updatingCampaign}
          onCancel={() => setUpdatingCampaign(null)}
          onSaved={async () => {
            setUpdatingCampaign(null);
            await load();
          }}
        />
      ) : null}

      <h2 style={{ fontSize: 'var(--step-2)' }}>{t('ngo.yourCampaigns')}</h2>

      {campaigns.length === 0 ? (
        <EmptyState title={t('ngo.emptyTitle')} body={t('ngo.emptyBody')} />
      ) : (
        <div className="grid grid-2">
          {campaigns.map((campaign) => (
            <article key={campaign.id} className="card card--ruled" data-state={campaign.status}>
              <div className="spread" style={{ marginBottom: '0.5rem' }}>
                <span className="eyebrow" style={{ margin: 0 }}>
                  {campaign.category}
                </span>
                <Chip status={campaign.status} />
              </div>

              <h3>{campaign.title}</h3>
              <Meter
                raised={campaign.raisedAmount}
                goal={campaign.goalAmount}
                currency={campaign.currency}
              />

              <div className="btn-row" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setEditing(campaign)}
                >
                  {t('ngo.editCampaign')}
                </button>

                {campaign.status === 'DRAFT' ? (
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={!canPublish}
                    title={canPublish ? undefined : t('ngo.pendingNotice')}
                    onClick={() => setStatus(campaign, 'PUBLISHED')}
                  >
                    {t('ngo.publish')}
                  </button>
                ) : null}

                {campaign.status === 'PUBLISHED' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setUpdatingCampaign(campaign)}
                    >
                      {t('ngo.postUpdate')}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setStatus(campaign, 'CLOSED')}
                    >
                      {t('ngo.close')}
                    </button>
                  </>
                ) : null}

                {campaign.status === 'DRAFT' ? (
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => remove(campaign)}
                  >
                    {t('ngo.delete')}
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {donations.length > 0 ? (
        <>
          <h2 style={{ fontSize: 'var(--step-2)', marginTop: '2.5rem' }}>
            {t('ngo.recentDonations')}
          </h2>
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>{t('donor.colDate')}</th>
                  <th>{t('donor.colCampaign')}</th>
                  <th>{t('donor.colReference')}</th>
                  <th style={{ textAlign: 'right' }}>{t('donor.colAmount')}</th>
                </tr>
              </thead>
              <tbody>
                {donations.slice(0, 25).map((donation) => (
                  <tr key={donation.id}>
                    <td className="figure">{formatDate(donation.paidAt, i18n.language)}</td>
                    <td>{donation.campaign?.title ?? '—'}</td>
                    <td className="figure">{donation.reference}</td>
                    <td className="num">
                      {formatMoney(donation.amount, donation.currency, i18n.language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
