import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const { user, setUser } = useAuth();

  async function change(event) {
    const code = event.target.value;
    await i18n.changeLanguage(code);

    // Signed-in users keep their choice on the account so emails match.
    if (user) {
      const apiLocale = SUPPORTED_LANGUAGES.find((l) => l.code === code)?.apiLocale ?? 'EN';
      try {
        const { data } = await api.patch('/auth/me', { locale: apiLocale });
        setUser(data.user);
      } catch {
        // A failed preference save should not interrupt the language change.
      }
    }
  }

  return (
    <>
      <label className="visually-hidden" htmlFor="lang-select">
        {t('common.language')}
      </label>
      <select id="lang-select" className="lang" value={i18n.language.slice(0, 2)} onChange={change}>
        {SUPPORTED_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </>
  );
}
