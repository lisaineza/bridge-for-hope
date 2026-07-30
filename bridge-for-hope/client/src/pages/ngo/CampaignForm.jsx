import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';

const CATEGORIES = ['Education', 'Health', 'Nutrition', 'Shelter', 'Protection'];
const CURRENCIES = ['RWF', 'KES', 'UGX', 'USD', 'EUR'];

function toDateInput(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

export default function CampaignForm({ campaign, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    title: campaign?.title ?? '',
    summary: campaign?.summary ?? '',
    description: campaign?.description ?? '',
    category: campaign?.category ?? CATEGORIES[0],
    goalAmount: campaign?.goalAmount ?? '',
    currency: campaign?.currency ?? 'RWF',
    coverImageUrl: campaign?.coverImageUrl ?? '',
    startsAt: toDateInput(campaign?.startsAt),
    endsAt: toDateInput(campaign?.endsAt)
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function set(key) {
    return (event) => setForm({ ...form, [key]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const payload = {
      ...form,
      goalAmount: Number(form.goalAmount),
      coverImageUrl: form.coverImageUrl || null,
      startsAt: form.startsAt || null,
      endsAt: form.endsAt || null
    };

    try {
      if (campaign?.id) await api.patch(`/campaigns/${campaign.id}`, payload);
      else await api.post('/campaigns', payload);
      onSaved();
    } catch (err) {
      setError(readApiError(err));
      setBusy(false);
    }
  }

  return (
    <div className="form-card" style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: 'var(--step-2)' }}>
        {campaign?.id ? t('ngo.editCampaign') : t('ngo.newCampaign')}
      </h2>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      <form onSubmit={submit}>
        <Field label={t('ngo.form.title')} required value={form.title} onChange={set('title')} />

        <Field label={t('ngo.form.summary')} hint={t('ngo.form.summaryHint')}>
          <textarea
            required
            maxLength={300}
            style={{ minHeight: 70 }}
            value={form.summary}
            onChange={set('summary')}
          />
        </Field>

        <Field label={t('ngo.form.description')} hint={t('ngo.form.descriptionHint')}>
          <textarea required value={form.description} onChange={set('description')} />
        </Field>

        <div className="grid grid-2">
          <Field label={t('ngo.form.category')}>
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t('ngo.form.currency')}>
            <select value={form.currency} onChange={set('currency')}>
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label={t('ngo.form.goal')}
            type="number"
            min="1"
            required
            value={form.goalAmount}
            onChange={set('goalAmount')}
          />

          <Field
            label={t('ngo.form.cover')}
            type="url"
            placeholder="https://"
            hint={t('ngo.form.coverHint')}
            value={form.coverImageUrl}
            onChange={set('coverImageUrl')}
          />

          <Field
            label={t('ngo.form.starts')}
            type="date"
            value={form.startsAt}
            onChange={set('startsAt')}
          />
          <Field
            label={t('ngo.form.ends')}
            type="date"
            value={form.endsAt}
            onChange={set('endsAt')}
          />
        </div>

        <div className="btn-row">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? t('common.loading') : t('ngo.form.save')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            {t('ngo.form.cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}
