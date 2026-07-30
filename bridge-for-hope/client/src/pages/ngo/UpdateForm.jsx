import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';

export default function UpdateForm({ campaign, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ title: '', body: '', spentSoFar: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(`/campaigns/${campaign.id}/updates`, {
        title: form.title,
        body: form.body,
        spentSoFar: form.spentSoFar === '' ? null : Number(form.spentSoFar)
      });
      onSaved();
    } catch (err) {
      setError(readApiError(err));
      setBusy(false);
    }
  }

  return (
    <div className="form-card" style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: 'var(--step-2)' }}>{t('ngo.postUpdate')}</h2>
      <p className="muted">{campaign.title}</p>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      <form onSubmit={submit}>
        <Field
          label={t('ngo.updateTitle')}
          required
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
        <Field label={t('ngo.updateBody')}>
          <textarea
            required
            value={form.body}
            onChange={(event) => setForm({ ...form, body: event.target.value })}
          />
        </Field>
        <Field
          label={`${t('ngo.updateSpent')} (${campaign.currency})`}
          type="number"
          min="0"
          value={form.spentSoFar}
          onChange={(event) => setForm({ ...form, spentSoFar: event.target.value })}
        />

        <div className="btn-row">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? t('common.loading') : t('common.save')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}
