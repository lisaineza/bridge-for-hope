import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import Chip from '../../components/Chip.jsx';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';

const EMPTY_STAFF = {
  email: '',
  password: '',
  fullName: '',
  role: 'NGO_ADMIN',
  organizationId: ''
};

export default function Users() {
  const { t, i18n } = useTranslation();
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [form, setForm] = useState(EMPTY_STAFF);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [userRes, orgRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/organizations')
      ]);
      setUsers(userRes.data.data);
      setOrganizations(orgRes.data.data);
    } catch (err) {
      setError(readApiError(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createStaff(event) {
    event.preventDefault();
    setError(null);
    try {
      await api.post('/admin/users', {
        ...form,
        organizationId: form.role === 'NGO_ADMIN' ? form.organizationId : null
      });
      setForm(EMPTY_STAFF);
      setCreating(false);
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  async function toggleActive(user) {
    try {
      await api.patch(`/admin/users/${user.id}/active`, { isActive: !user.isActive });
      await load();
    } catch (err) {
      setError(readApiError(err));
    }
  }

  return (
    <div className="shell page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('admin.title')}</p>
          <h1 style={{ fontSize: 'var(--step-3)' }}>{t('admin.usersTitle')}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {t('admin.usersLede')}
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setCreating((value) => !value)}>
          {t('admin.newStaff')}
        </button>
      </div>

      {error ? (
        <Notice tone="error" details={error.details}>
          {error.message}
        </Notice>
      ) : null}

      {creating ? (
        <form className="form-card" onSubmit={createStaff} style={{ marginBottom: '2rem' }}>
          <div className="grid grid-2">
            <Field
              label={t('auth.fullName')}
              required
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            />
            <Field
              label={t('auth.email')}
              type="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
            <Field
              label={t('auth.password')}
              type="password"
              required
              hint={t('auth.passwordHint')}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <Field label={t('admin.role')}>
              <select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}
              >
                <option value="NGO_ADMIN">NGO administrator</option>
                <option value="PLATFORM_ADMIN">Platform administrator</option>
              </select>
            </Field>
          </div>

          {form.role === 'NGO_ADMIN' ? (
            <Field label={t('admin.organization')}>
              <select
                required
                value={form.organizationId}
                onChange={(event) => setForm({ ...form, organizationId: event.target.value })}
              >
                <option value="">—</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}

          <div className="btn-row">
            <button type="submit" className="btn">
              {t('common.save')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setCreating(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : null}

      <div className="table-wrap">
        <table className="ledger">
          <thead>
            <tr>
              <th>{t('auth.fullName')}</th>
              <th>{t('auth.email')}</th>
              <th>{t('admin.role')}</th>
              <th>{t('admin.organization')}</th>
              <th>{t('admin.colRegistered')}</th>
              <th>{t('admin.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td className="figure">{user.email}</td>
                <td>
                  <Chip status={user.role === 'DONOR' ? 'PENDING' : 'VERIFIED'}>
                    {user.role.replace('_', ' ')}
                  </Chip>
                </td>
                <td>{user.organization?.name ?? '—'}</td>
                <td className="figure">{formatDate(user.createdAt, i18n.language)}</td>
                <td>
                  <button
                    type="button"
                    className={user.isActive ? 'btn btn--danger btn--sm' : 'btn btn--sm'}
                    onClick={() => toggleActive(user)}
                  >
                    {user.isActive ? t('admin.deactivate') : t('admin.reactivate')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
