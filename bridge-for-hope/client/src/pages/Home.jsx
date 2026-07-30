import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api.js';
import CampaignCard from '../components/CampaignCard.jsx';

export default function Home() {
  const { t } = useTranslation();
  const [campaigns, setCampaigns] = useState([]);

  useEffect(() => {
    api
      .get('/campaigns', { params: { pageSize: 3 } })
      .then(({ data }) => setCampaigns(data.data))
      .catch(() => setCampaigns([]));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="shell">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1>{t('home.title')}</h1>
          <p className="lede">{t('home.lede')}</p>

          <div className="btn-row" style={{ marginTop: '1.5rem' }}>
            <Link to="/campaigns" className="btn">
              {t('home.browse')}
            </Link>
            <Link to="/register" className="btn btn--ghost">
              {t('home.raise')}
            </Link>
          </div>
        </div>
      </section>

      <section className="shell page">
        <div className="page-head">
          <h2>{t('campaigns.title')}</h2>
          <Link to="/campaigns">{t('campaigns.backToAll')} →</Link>
        </div>

        <div className="grid grid-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>

        <div className="page-head" style={{ marginTop: '3.5rem' }}>
          <h2>{t('home.howTitle')}</h2>
        </div>

        {/* Numbered because the order is real: an organisation cannot reach
            step two before clearing step one. */}
        <ol className="grid grid-3" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {[1, 2, 3].map((step) => (
            <li key={step} className="card">
              <p className="eyebrow">Step {String(step).padStart(2, '0')}</p>
              <h3>{t(`home.step${step}Title`)}</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                {t(`home.step${step}Body`)}
              </p>
            </li>
          ))}
        </ol>

        <div className="card card--ruled" data-state="VERIFIED" style={{ marginTop: '2rem' }}>
          <h3>{t('home.privacyTitle')}</h3>
          <p className="muted" style={{ marginBottom: 0, maxWidth: '70ch' }}>
            {t('home.privacyBody')}
          </p>
        </div>
      </section>
    </>
  );
}
