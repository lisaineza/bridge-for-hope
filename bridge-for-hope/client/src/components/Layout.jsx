import { NavLink, Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

function navClass({ isActive }) {
  return isActive ? 'nav-link is-active' : 'nav-link';
}

export default function Layout() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();

  return (
    <>
      <header className="masthead">
        <div className="shell masthead-inner">
          <Link to="/" className="wordmark">
            Bridge for Hope
          </Link>

          <nav aria-label="Main">
            <NavLink to="/campaigns" className={navClass}>
              {t('nav.campaigns')}
            </NavLink>

            {user?.role === 'DONOR' ? (
              <NavLink to="/giving" className={navClass}>
                {t('nav.dashboard')}
              </NavLink>
            ) : null}

            {user?.role === 'NGO_ADMIN' ? (
              <>
                <NavLink to="/organization" className={navClass}>
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink to="/organization/beneficiaries" className={navClass}>
                  {t('nav.beneficiaries')}
                </NavLink>
              </>
            ) : null}

            {user?.role === 'PLATFORM_ADMIN' ? (
              <>
                <NavLink to="/admin" className={navClass}>
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink to="/admin/organizations" className={navClass}>
                  {t('nav.organizations')}
                </NavLink>
                <NavLink to="/admin/users" className={navClass}>
                  {t('nav.users')}
                </NavLink>
                <NavLink to="/admin/audit-log" className={navClass}>
                  {t('nav.auditLog')}
                </NavLink>
              </>
            ) : null}

            <LanguageSwitcher />

            {user ? (
              <button type="button" className="btn btn--ghost btn--sm" onClick={signOut}>
                {t('nav.signOut')}
              </button>
            ) : (
              <>
                <NavLink to="/sign-in" className={navClass}>
                  {t('nav.signIn')}
                </NavLink>
                <Link to="/register" className="btn btn--sm">
                  {t('nav.register')}
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="shell footer-inner">
          <span>Bridge for Hope — {t('footer.tagline')}</span>
          <span>{t('footer.compliance')}</span>
        </div>
      </footer>
    </>
  );
}
