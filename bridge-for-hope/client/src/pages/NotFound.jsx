import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="shell page">
      <EmptyState
        title={t('common.notFoundTitle')}
        body={t('common.notFoundBody')}
        action={
          <Link to="/campaigns" className="btn">
            {t('campaigns.backToAll')}
          </Link>
        }
      />
    </div>
  );
}
