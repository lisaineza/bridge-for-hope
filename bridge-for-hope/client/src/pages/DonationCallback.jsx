import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, readApiError } from '../lib/api.js';
import Notice from '../components/Notice.jsx';

// Flutterwave sends the donor back here with the transaction in the query
// string. The webhook is what actually settles the donation; this page just
// asks the server for the outcome so the donor sees it immediately.
export default function DonationCallback() {
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const [result, setResult] = useState({ state: 'checking' });
  const requested = useRef(false);

  const txRef = params.get('tx_ref');
  const transactionId = params.get('transaction_id');
  const status = params.get('status');

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;

    api
      .post('/donations/confirm', { tx_ref: txRef, transaction_id: transactionId, status })
      .then(({ data }) => setResult({ state: data.status, donation: data.donation }))
      .catch((error) => setResult({ state: 'ERROR', error: readApiError(error) }));
  }, [txRef, transactionId, status]);

  return (
    <div className="shell page">
      <div className="card card--ruled" data-state={result.state} style={{ maxWidth: 560 }}>
        {result.state === 'checking' ? (
          <p className="muted" style={{ margin: 0 }}>
            {t('donate.confirming')}
          </p>
        ) : null}

        {result.state === 'SUCCESSFUL' ? (
          <>
            <h2 style={{ fontSize: 'var(--step-2)' }}>{t('donate.successTitle')}</h2>
            <p>{t('donate.successBody')}</p>
            {result.donation ? (
              <p className="muted" style={{ fontSize: '0.875rem' }}>
                {t('donate.reference')}:{' '}
                <span className="figure">{result.donation.reference}</span>
              </p>
            ) : null}
            <div className="btn-row">
              <Link to="/giving" className="btn">
                {t('donor.title')}
              </Link>
              <Link to="/campaigns" className="btn btn--ghost">
                {t('campaigns.backToAll')}
              </Link>
            </div>
          </>
        ) : null}

        {result.state === 'FAILED' ? (
          <>
            <h2 style={{ fontSize: 'var(--step-2)' }}>{t('donate.failedTitle')}</h2>
            <p>{t('donate.failedBody')}</p>
            <Link to="/campaigns" className="btn btn--ghost">
              {t('campaigns.backToAll')}
            </Link>
          </>
        ) : null}

        {result.state === 'ERROR' ? (
          <Notice tone="error">{result.error.message}</Notice>
        ) : null}
      </div>
    </div>
  );
}
