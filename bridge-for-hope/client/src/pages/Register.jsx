import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { readApiError } from '../lib/api.js';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';

const EMPTY_ORG = {
  name: '',
  registrationNo: '',
  country: '',
  city: '',
  website: '',
  contactEmail: '',
  mission: ''
};

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [asNgo, setAsNgo] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', fullName: '', phone: '' });
  const [org, setOrg] = useState(EMPTY_ORG);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const localeMap = { en: 'EN', fr: 'FR', rw: 'RW' };
    const payload = {
      ...form,
      phone: form.phone || undefined,
      locale: localeMap[i18n.language.slice(0, 2)] ?? 'EN',
      organization: asNgo
        ? {
            ...org,
            city: org.city || undefined,
            website: org.website || undefined
          }
        : undefined
    };

    try {
      const user = await signUp(payload);
      navigate(user.role === 'NGO_ADMIN' ? '/organization' : '/giving', { replace: true });
    } catch (err) {
      setError(readApiError(err));
      setBusy(false);
    }
  }

  return (
    <div className="shell page">
      <div className="form-card" style={{ maxWidth: 620, margin: '0 auto' }}>
        <p className="eyebrow">Bridge for Hope</p>
        <h1 style={{ fontSize: 'var(--step-3)' }}>{t('auth.registerTitle')}</h1>
        <p className="muted">{t('auth.registerLede')}</p>

        {error ? (
          <Notice tone="error" details={error.details}>
            {error.message}
          </Notice>
        ) : null}

        <form onSubmit={submit}>
          <Field label={t('auth.accountType')}>
            <select value={asNgo ? 'ngo' : 'donor'} onChange={(e) => setAsNgo(e.target.value === 'ngo')}>
              <option value="donor">{t('auth.asDonor')}</option>
              <option value="ngo">{t('auth.asNgo')}</option>
            </select>
          </Field>

          <Field
            label={t('auth.fullName')}
            autoComplete="name"
            required
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
          />
          <Field
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <Field
            label={t('auth.password')}
            type="password"
            autoComplete="new-password"
            required
            hint={t('auth.passwordHint')}
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <Field
            label={t('auth.phone')}
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />

          {asNgo ? (
            <>
              <h2 style={{ fontSize: 'var(--step-2)', marginTop: '2rem' }}>
                {t('auth.orgSection')}
              </h2>
              <Notice tone="info">{t('auth.orgNotice')}</Notice>

              <Field
                label={t('auth.orgName')}
                required
                value={org.name}
                onChange={(event) => setOrg({ ...org, name: event.target.value })}
              />
              <div className="grid grid-2">
                <Field
                  label={t('auth.orgReg')}
                  required
                  value={org.registrationNo}
                  onChange={(event) => setOrg({ ...org, registrationNo: event.target.value })}
                />
                <Field
                  label={t('auth.orgCountry')}
                  required
                  value={org.country}
                  onChange={(event) => setOrg({ ...org, country: event.target.value })}
                />
                <Field
                  label={t('auth.orgCity')}
                  value={org.city}
                  onChange={(event) => setOrg({ ...org, city: event.target.value })}
                />
                <Field
                  label={t('auth.orgWebsite')}
                  type="url"
                  placeholder="https://"
                  value={org.website}
                  onChange={(event) => setOrg({ ...org, website: event.target.value })}
                />
              </div>
              <Field
                label={t('auth.orgEmail')}
                type="email"
                required
                value={org.contactEmail}
                onChange={(event) => setOrg({ ...org, contactEmail: event.target.value })}
              />
              <Field label={t('auth.orgMission')}>
                <textarea
                  required
                  value={org.mission}
                  onChange={(event) => setOrg({ ...org, mission: event.target.value })}
                />
              </Field>
            </>
          ) : null}

          <button type="submit" className="btn" disabled={busy} style={{ width: '100%' }}>
            {busy ? t('common.loading') : t('auth.createAccount')}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.875rem' }}>
          {t('auth.haveAccount')} <Link to="/sign-in">{t('auth.signIn')}</Link>
        </p>
      </div>
    </div>
  );
}
