import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { readApiError } from '../lib/api.js';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';

const LANDING_BY_ROLE = {
  DONOR: '/giving',
  NGO_ADMIN: '/organization',
  PLATFORM_ADMIN: '/admin'
};

export default function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await signIn(form);
      navigate(location.state?.from ?? LANDING_BY_ROLE[user.role] ?? '/', { replace: true });
    } catch (err) {
      setError(readApiError(err));
      setBusy(false);
    }
  }

  return (
    <div className="shell page">
      <div className="form-card" style={{ maxWidth: 460, margin: '0 auto' }}>
        <p className="eyebrow">Bridge for Hope</p>
        <h1 style={{ fontSize: 'var(--step-3)' }}>{t('auth.signInTitle')}</h1>
        <p className="muted">{t('auth.signInLede')}</p>

        {error ? (
          <Notice tone="error" details={error.details}>
            {error.message}
          </Notice>
        ) : null}

        <form onSubmit={submit}>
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
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <button type="submit" className="btn" disabled={busy} style={{ width: '100%' }}>
            {busy ? t('common.loading') : t('auth.signIn')}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.875rem' }}>
          {t('auth.noAccount')} <Link to="/register">{t('auth.createAccount')}</Link>
        </p>
      </div>
    </div>
  );
}
