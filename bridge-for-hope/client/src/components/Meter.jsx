import { useTranslation } from 'react-i18next';
import { formatMoney, percentFunded } from '../lib/format.js';

export default function Meter({ raised, goal, currency }) {
  const { t, i18n } = useTranslation();
  const percent = percentFunded(raised, goal);

  return (
    <div>
      <div
        className="meter"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${percent}% ${t('campaigns.raised')}`}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="meter-legend">
        <span>
          <span className="figure">{formatMoney(raised, currency, i18n.language)}</span>{' '}
          {t('campaigns.raised')}
        </span>
        <span className="figure">{percent}%</span>
      </div>
    </div>
  );
}
