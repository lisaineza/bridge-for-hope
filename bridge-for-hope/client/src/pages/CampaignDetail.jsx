import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Meter from '../components/Meter.jsx';
import Chip from '../components/Chip.jsx';
import Notice from '../components/Notice.jsx';
import Field from '../components/Field.jsx';
import { formatMoney, formatDate } from '../lib/format.js';

export default function CampaignDetail() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const [state, setState] = useState({ loading: true, campaign: null, updates: [], donations: [] });
  const [error, setError] = useState(null);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/campaigns/${slug}`)
      .then(({ data }) => {
        if (cancelled) return;
        setState({
          loading: false,
          campaign: data.campaign,
          updates: data.updates,
          donations: data.recentDonations
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(readApiError(err));
        setState((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function donate(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const { data } = await api.post('/donations', {
        campaignId: state.campaign.id,
        amount: Number(amount),
        currency: state.campaign.currency,
        isAnonymous: anonymous,
        message: message || null
      });
      // Flutterwave hosts the card form, so the browser leaves the app here.
      window.location.assign(data.paymentLink);
    } catch (err) {
      setError(readApiError(err));
      setSubmitting(false);
    }
  }

  if (state.loading) {
    return (
      <div className="shell page">
        <p className="muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (!state.campaign) {
    return (
      <div className="shell page">
        <Notice tone="error">{error?.message ?? t('common.notFoundTitle')}</Notice>
        <Link to="/campaigns">← {t('campaigns.backToAll')}</Link>
      </div>
    );
  }

  const { campaign, updates, donations } = state;
  const canDonate = campaign.status === 'PUBLISHED';

  return (
    <div className="shell page">
      <p style={{ marginBottom: '1.25rem' }}>
        <Link to="/campaigns">← {t('campaigns.backToAll')}</Link>
      </p>

      <div className="split">
        <div>
          <div className="row" style={{ marginBottom: '0.75rem' }}>
            <span className="eyebrow" style={{ margin: 0 }}>
              {campaign.category}
            </span>
            <Chip status={campaign.status} />
          </div>

          <h1 style={{ fontSize: 'var(--step-3)' }}>{campaign.title}</h1>
          <p className="lede">{campaign.summary}</p>

          {campaign.coverImageUrl ? (
            <img
              src={campaign.coverImageUrl}
              alt=""
              style={{
                width: '100%',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--line)',
                margin: '1.5rem 0'
              }}
            />
          ) : null}

          {campaign.description.split('\n\n').map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}

          <h2 style={{ fontSize: 'var(--step-2)', marginTop: '2.5rem' }}>
            {t('campaigns.updates')}
          </h2>

          {updates.length === 0 ? (
            <p className="muted">{t('campaigns.noUpdates')}</p>
          ) : (
            <div className="stack">
              {updates.map((update) => (
                <article key={update.id} className="card card--ruled" data-state="PUBLISHED">
                  <div className="spread">
                    <h3 style={{ marginBottom: 0 }}>{update.title}</h3>
                    <span className="figure muted" style={{ fontSize: '0.8125rem' }}>
                      {formatDate(update.createdAt, i18n.language)}
                    </span>
                  </div>
                  <p style={{ margin: '0.6rem 0 0' }}>{update.body}</p>
                  {update.spentSoFar != null ? (
                    <p className="muted" style={{ margin: '0.6rem 0 0', fontSize: '0.875rem' }}>
                      {t('campaigns.spentSoFar')}:{' '}
                      <span className="figure">
                        {formatMoney(Number(update.spentSoFar), campaign.currency, i18n.language)}
                      </span>
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="stack">
          <div className="card">
            <span className="figure figure--lg">
              {formatMoney(campaign.raisedAmount, campaign.currency, i18n.language)}
            </span>
            <p className="muted" style={{ fontSize: '0.875rem' }}>
              {t('campaigns.of')}{' '}
              {formatMoney(campaign.goalAmount, campaign.currency, i18n.language)}{' '}
              {t('campaigns.goal')}
            </p>

            <Meter
              raised={campaign.raisedAmount}
              goal={campaign.goalAmount}
              currency={campaign.currency}
            />

            {error ? (
              <Notice tone="error" details={error.details}>
                {error.message}
              </Notice>
            ) : null}

            {!canDonate ? null : !user ? (
              <Link to="/sign-in" state={{ from: `/campaigns/${slug}` }} className="btn">
                {t('donate.signInFirst')}
              </Link>
            ) : (
              <form onSubmit={donate} style={{ marginTop: '1rem' }}>
                <h3 style={{ fontSize: '1rem' }}>{t('donate.title')}</h3>

                <Field
                  label={`${t('donate.amount')} (${campaign.currency})`}
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />

                <Field label={t('donate.message')} hint={t('donate.messageHint')}>
                  <textarea
                    value={message}
                    maxLength={500}
                    style={{ minHeight: 80 }}
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </Field>

                <div className="field checkbox">
                  <input
                    type="checkbox"
                    id="anon"
                    checked={anonymous}
                    onChange={(event) => setAnonymous(event.target.checked)}
                  />
                  <label htmlFor="anon" style={{ fontWeight: 400 }}>
                    {t('donate.anonymous')}
                    <span className="hint" style={{ display: 'block' }}>
                      {t('donate.anonymousHint')}
                    </span>
                  </label>
                </div>

                <button type="submit" className="btn" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? t('donate.processing') : t('donate.submit')}
                </button>
              </form>
            )}
          </div>

          {campaign.organization ? (
            <div className="card card--ruled" data-state={campaign.organization.status}>
              <p className="eyebrow">{t('campaigns.aboutOrg')}</p>
              <h3 style={{ fontSize: '1rem' }}>{campaign.organization.name}</h3>
              <div className="row">
                <span className="muted" style={{ fontSize: '0.875rem' }}>
                  {campaign.organization.country}
                </span>
                <Chip status={campaign.organization.status} />
              </div>
            </div>
          ) : null}

          <div className="card">
            <p className="eyebrow">{t('campaigns.recentDonations')}</p>
            {donations.length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: '0.875rem' }}>
                {t('campaigns.noDonations')}
              </p>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {donations.map((donation) => (
                  <li
                    key={donation.id}
                    style={{ padding: '0.6rem 0', borderTop: '1px solid var(--line)' }}
                  >
                    <div className="spread">
                      <span style={{ fontSize: '0.875rem' }}>
                        {donation.donorName ?? t('campaigns.anonymous')}
                      </span>
                      <span className="figure" style={{ fontSize: '0.875rem' }}>
                        {formatMoney(donation.amount, donation.currency, i18n.language)}
                      </span>
                    </div>
                    {donation.message ? (
                      <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem' }}>
                        {donation.message}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
