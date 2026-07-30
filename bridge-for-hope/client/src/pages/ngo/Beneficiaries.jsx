import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import Field from '../../components/Field.jsx';
import Chip from '../../components/Chip.jsx';
import Notice from '../../components/Notice.jsx';
import EmptyState from '../../components/EmptyState.jsx';

const AGE_BANDS = ['0-5', '6-9', '10-13', '14-16', '17-18'];

const EMPTY_RECORD = {
  publicAlias: '',
  ageBand: AGE_BANDS[0],
  district: '',
  needSummary: '',
  privateProfile: {
    givenName: '',
    familyName: '',
    dateOfBirth: '',
    guardianName: '',
    guardianPhone: '',
    homeAddress: '',
    notes: ''
  }
};

export default function Beneficiaries() {
  const { t, i18n } = useTranslation();
  const [records, setRecords] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_RECORD);
  const [opened, setOpened] = useState(null);
  const [consentFor, setConsentFor] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/beneficiaries');
      setRecords(data.data);
      setError(null);
    } catch (err) {
      setError(readApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create(event) {
    event.preventDefault();
    try {
      await api.post('/beneficiaries', {
        publicAlias: form.publicAlias,
        ageBand: form.ageBand,
        district: form.district,
        needSummary: form.needSummary,
        privateProfile: form.privateProfile.givenName ? form.privateProfile : undefined
      });
      setForm(EMPTY_RECORD);
      setCreating(false);
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  // Opening identifying details is a logged action, so the reason is asked
  // for before the request is made rather than after.
  async function openPrivate(record) {
    const reason = window.prompt(t('beneficiaries.viewReason'));
    if (reason === null) return;
    try {
      const { data } = await api.get(`/beneficiaries/${record.id}/private`, {
        params: { reason }
      });
      setOpened(data);
    } catch (err) {
      setError(readApiError(err));
    }
  }

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('nav.dashboard')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('beneficiaries.title')}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {t('beneficiaries.lede')}
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setCreating((value) => !value)}>
          {t('beneficiaries.add')}
        </button>
      </div>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      {creating ? (
        <form className="form-card" onSubmit={create} style={{ marginBottom: '2rem' }}>
          <Field
            label={t('beneficiaries.alias')}
            hint={t('beneficiaries.aliasHint')}
            required
            value={form.publicAlias}
            onChange={(event) => setForm({ ...form, publicAlias: event.target.value })}
          />

          <div className="grid grid-2">
            <Field label={t('beneficiaries.ageBand')}>
              <select
                value={form.ageBand}
                onChange={(event) => setForm({ ...form, ageBand: event.target.value })}
              >
                {AGE_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={t('beneficiaries.district')}
              required
              value={form.district}
              onChange={(event) => setForm({ ...form, district: event.target.value })}
            />
          </div>

          <Field label={t('beneficiaries.need')} hint={t('beneficiaries.needHint')}>
            <textarea
              required
              value={form.needSummary}
              onChange={(event) => setForm({ ...form, needSummary: event.target.value })}
            />
          </Field>

          <h3 style={{ fontSize: 'var(--step-1)', marginTop: '1.75rem' }}>
            {t('beneficiaries.privateSection')}
          </h3>
          <Notice tone="info">{t('beneficiaries.privateHint')}</Notice>

          <div className="grid grid-2">
            {[
              ['givenName', t('beneficiaries.givenName'), 'text'],
              ['familyName', t('beneficiaries.familyName'), 'text'],
              ['dateOfBirth', t('beneficiaries.dob'), 'date'],
              ['guardianName', t('beneficiaries.guardian'), 'text'],
              ['guardianPhone', t('beneficiaries.guardianPhone'), 'tel'],
              ['homeAddress', t('beneficiaries.address'), 'text']
            ].map(([key, label, type]) => (
              <Field
                key={key}
                label={label}
                type={type}
                value={form.privateProfile[key]}
                onChange={(event) =>
                  setForm({
                    ...form,
                    privateProfile: { ...form.privateProfile, [key]: event.target.value }
                  })
                }
              />
            ))}
          </div>

          <div className="btn-row">
            <button type="submit" className="btn">
              {t('beneficiaries.save')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setCreating(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : null}

      {opened ? (
        <div className="form-card" style={{ marginBottom: '2rem' }}>
          <div className="spread">
            <h2 style={{ fontSize: 'var(--step-2)', margin: 0 }}>
              {t('beneficiaries.privateSection')} — {opened.beneficiary.publicAlias}
            </h2>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpened(null)}>
              {t('beneficiaries.closePrivate')}
            </button>
          </div>

          {opened.privateProfile ? (
            <dl className="grid grid-2" style={{ marginTop: '1rem' }}>
              {[
                [t('beneficiaries.givenName'), opened.privateProfile.givenName],
                [t('beneficiaries.familyName'), opened.privateProfile.familyName],
                [t('beneficiaries.dob'), formatDate(opened.privateProfile.dateOfBirth, i18n.language)],
                [t('beneficiaries.guardian'), opened.privateProfile.guardianName],
                [t('beneficiaries.guardianPhone'), opened.privateProfile.guardianPhone],
                [t('beneficiaries.address'), opened.privateProfile.homeAddress]
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="eyebrow">{label}</dt>
                  <dd style={{ margin: 0 }}>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="muted">No identifying details are stored for this record.</p>
          )}
        </div>
      ) : null}

      {consentFor ? (
        <ConsentForm
          beneficiary={consentFor}
          onCancel={() => setConsentFor(null)}
          onSaved={async () => {
            setConsentFor(null);
            await load();
          }}
        />
      ) : null}

      {loading ? <p className="muted">{t('common.loading')}</p> : null}

      {!loading && records.length === 0 ? (
        <EmptyState title={t('beneficiaries.emptyTitle')} body={t('beneficiaries.emptyBody')} />
      ) : (
        <div className="grid grid-2">
          {records.map((record) => (
            <article
              key={record.id}
              className="card card--ruled"
              data-state={record.hasActiveConsent ? 'GRANTED' : 'PENDING'}
            >
              <div className="spread" style={{ marginBottom: '0.5rem' }}>
                <h3 style={{ marginBottom: 0 }}>{record.publicAlias}</h3>
                <Chip status={record.hasActiveConsent ? 'GRANTED' : 'PENDING'}>
                  {record.hasActiveConsent
                    ? t('beneficiaries.consentGranted')
                    : t('beneficiaries.consentMissing')}
                </Chip>
              </div>

              <p className="muted" style={{ fontSize: '0.8125rem', margin: '0 0 0.5rem' }}>
                <span className="figure">{record.ageBand}</span> · {record.district}
              </p>
              <p style={{ fontSize: '0.9375rem' }}>{record.needSummary}</p>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => openPrivate(record)}
                >
                  {t('beneficiaries.viewPrivate')}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setConsentFor(record)}
                >
                  {t('beneficiaries.recordConsent')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ConsentForm({ beneficiary, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    guardianName: '',
    relationship: '',
    scope: '',
    documentUrl: '',
    status: 'GRANTED',
    expiresAt: ''
  });
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    try {
      await api.post(`/beneficiaries/${beneficiary.id}/consent`, {
        ...form,
        documentUrl: form.documentUrl || null,
        expiresAt: form.expiresAt || null
      });
      onSaved();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  return (
    <form className="form-card" onSubmit={submit} style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: 'var(--step-2)' }}>
        {t('beneficiaries.recordConsent')} — {beneficiary.publicAlias}
      </h2>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      <div className="grid grid-2">
        <Field
          label={t('beneficiaries.guardian')}
          required
          value={form.guardianName}
          onChange={(event) => setForm({ ...form, guardianName: event.target.value })}
        />
        <Field
          label={t('beneficiaries.guardianRelationship')}
          required
          value={form.relationship}
          onChange={(event) => setForm({ ...form, relationship: event.target.value })}
        />
      </div>

      <Field label={t('beneficiaries.consentScope')}>
        <textarea
          required
          style={{ minHeight: 80 }}
          value={form.scope}
          onChange={(event) => setForm({ ...form, scope: event.target.value })}
        />
      </Field>

      <div className="grid grid-2">
        <Field
          label={t('beneficiaries.consentDoc')}
          type="url"
          placeholder="https://"
          value={form.documentUrl}
          onChange={(event) => setForm({ ...form, documentUrl: event.target.value })}
        />
        <Field
          label={t('beneficiaries.consentExpiry')}
          type="date"
          value={form.expiresAt}
          onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
        />
      </div>

      <div className="btn-row">
        <button type="submit" className="btn">
          {t('common.save')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
