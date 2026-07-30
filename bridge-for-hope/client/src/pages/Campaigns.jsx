import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../lib/api.js';
import CampaignCard from '../components/CampaignCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Notice from '../components/Notice.jsx';
import Field from '../components/Field.jsx';

const CATEGORIES = ['Education', 'Health', 'Nutrition', 'Shelter', 'Protection'];

export default function Campaigns() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const page = Number(params.get('page') ?? 1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .get('/campaigns', { params: { q: q || undefined, category: category || undefined, page } })
      .then(({ data }) => {
        if (cancelled) return;
        setCampaigns(data.data);
        setMeta(data.meta);
        setError(null);
      })
      .catch((err) => !cancelled && setError(readApiError(err)))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [q, category, page]);

  function update(next) {
    const merged = { q, category, ...next, page: next.page ?? 1 };
    const cleaned = Object.fromEntries(
      Object.entries(merged).filter(([, value]) => value !== '' && value !== undefined)
    );
    setParams(cleaned);
  }

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('campaigns.title')}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {t('campaigns.lede')}
          </p>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: '1.75rem' }}>
        <Field
          label={t('campaigns.search')}
          type="search"
          value={q}
          placeholder={t('campaigns.searchPlaceholder')}
          onChange={(event) => update({ q: event.target.value })}
        />
        <Field label={t('campaigns.allCategories')}>
          <select value={category} onChange={(event) => update({ category: event.target.value })}>
            <option value="">{t('campaigns.allCategories')}</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error ? <Notice tone="error">{error.message}</Notice> : null}
      {loading ? <p className="muted">{t('common.loading')}</p> : null}

      {!loading && campaigns.length === 0 ? (
        <EmptyState title={t('campaigns.emptyTitle')} body={t('campaigns.emptyBody')} />
      ) : (
        <div className="grid grid-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}

      {meta && meta.pageCount > 1 ? (
        <div className="btn-row" style={{ marginTop: '2rem', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={page <= 1}
            onClick={() => update({ page: page - 1 })}
          >
            ← Previous
          </button>
          <span className="figure" style={{ alignSelf: 'center' }}>
            {page} / {meta.pageCount}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={page >= meta.pageCount}
            onClick={() => update({ page: page + 1 })}
          >
            Next →
          </button>
        </div>
      ) : null}
    </div>
  );
}
