import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Meter from './Meter.jsx';
import Chip from './Chip.jsx';
import { formatMoney } from '../lib/format.js';

export default function CampaignCard({ campaign }) {
  const { t, i18n } = useTranslation();

  return (
    <Link
      to={`/campaigns/${campaign.slug}`}
      className="card card--ruled card-link"
      data-state={campaign.status}
    >
      <div className="spread" style={{ marginBottom: '0.5rem' }}>
        <span className="eyebrow" style={{ margin: 0 }}>
          {campaign.category}
        </span>
        {campaign.status !== 'PUBLISHED' ? <Chip status={campaign.status} /> : null}
      </div>

      <h3>{campaign.title}</h3>
      <p className="muted" style={{ fontSize: '0.9375rem' }}>
        {campaign.summary}
      </p>

      <Meter
        raised={campaign.raisedAmount}
        goal={campaign.goalAmount}
        currency={campaign.currency}
      />

      <div className="meter-legend" style={{ marginTop: '0.35rem' }}>
        <span>
          {t('campaigns.of')}{' '}
          <span className="figure">
            {formatMoney(campaign.goalAmount, campaign.currency, i18n.language)}
          </span>{' '}
          {t('campaigns.goal')}
        </span>
        {campaign.donorCount !== undefined ? (
          <span>
            <span className="figure">{campaign.donorCount}</span> {t('campaigns.donors')}
          </span>
        ) : null}
      </div>

      {campaign.organization ? (
        <p className="muted" style={{ fontSize: '0.8125rem', margin: '0.75rem 0 0' }}>
          {campaign.organization.name} · {campaign.organization.country}
        </p>
      ) : null}
    </Link>
  );
}
