import crypto from 'node:crypto';
import { env } from '../config/env.js';

// Wraps the Flutterwave Standard flow. In mock mode it returns a local URL so
// the donation journey can be walked end to end without live API keys.
export async function createPaymentLink({ donation, campaign, donor, redirectUrl }) {
  if (env.useMockIntegrations || !env.flutterwave.secretKey) {
    console.log('[payments:mock] created checkout for', donation.reference);
    return {
      mocked: true,
      paymentLink: `${redirectUrl}?status=successful&tx_ref=${donation.reference}&transaction_id=mock_${donation.reference}`
    };
  }

  const response = await fetch(`${env.flutterwave.baseUrl}/payments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.flutterwave.secretKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      tx_ref: donation.reference,
      amount: Number(donation.amount),
      currency: donation.currency,
      redirect_url: redirectUrl,
      customer: {
        email: donor.email,
        name: donation.isAnonymous ? 'Anonymous donor' : donor.fullName
      },
      customizations: {
        title: 'Bridge for Hope',
        description: `Donation to ${campaign.title}`
      }
    })
  });

  const payload = await response.json();
  if (!response.ok || payload.status !== 'success') {
    throw new Error(payload.message ?? 'Flutterwave could not create the payment link.');
  }

  return { mocked: false, paymentLink: payload.data.link };
}

export async function verifyTransaction(transactionId) {
  if (env.useMockIntegrations || !env.flutterwave.secretKey) {
    return { status: 'successful', amount: null, currency: null, txRef: null, mocked: true };
  }

  const response = await fetch(
    `${env.flutterwave.baseUrl}/transactions/${transactionId}/verify`,
    { headers: { Authorization: `Bearer ${env.flutterwave.secretKey}` } }
  );
  const payload = await response.json();
  if (!response.ok || payload.status !== 'success') {
    throw new Error(payload.message ?? 'Could not verify that transaction.');
  }

  return {
    status: payload.data.status,
    amount: payload.data.amount,
    currency: payload.data.currency,
    txRef: payload.data.tx_ref,
    mocked: false
  };
}

// Flutterwave signs webhooks with a shared secret in the verif-hash header.
export function isValidWebhookSignature(req) {
  const signature = req.headers['verif-hash'];
  const expected = env.flutterwave.webhookHash;
  if (!expected) return false;
  if (!signature || signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
