import { env } from '../config/env.js';

const SENDGRID_ENDPOINT = 'https://api.sendgrid.com/v3/mail/send';

async function deliver({ to, subject, html, text }) {
  if (env.useMockIntegrations || !env.sendgrid.apiKey) {
    console.log('[email:mock]', { to, subject });
    return { mocked: true };
  }

  const response = await fetch(SENDGRID_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.sendgrid.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: env.sendgrid.fromEmail, name: env.sendgrid.fromName },
      subject,
      content: [
        { type: 'text/plain', value: text },
        { type: 'text/html', value: html }
      ]
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`SendGrid rejected the message (${response.status}): ${body}`);
  }
  return { mocked: false };
}

function layout(heading, bodyHtml) {
  return `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#101522">
  <h1 style="font-size:20px;margin:0 0 16px">${heading}</h1>
  ${bodyHtml}
  <p style="font-size:12px;color:#5B6779;margin-top:32px">Bridge for Hope</p>
</div>`;
}

export function sendWelcomeEmail(user) {
  return deliver({
    to: user.email,
    subject: 'Your Bridge for Hope account is ready',
    text: `Welcome, ${user.fullName}. Your account is ready.`,
    html: layout(
      `Welcome, ${user.fullName}`,
      '<p>Your account is ready. Sign in to browse campaigns and track where your support goes.</p>'
    )
  });
}

export function sendDonationReceipt(donation, campaign, donorEmail) {
  const amount = `${donation.currency} ${Number(donation.amount).toLocaleString()}`;
  return deliver({
    to: donorEmail,
    subject: `Receipt for your donation — ${donation.reference}`,
    text: `Thank you. We received ${amount} for ${campaign.title}. Reference ${donation.reference}.`,
    html: layout(
      'Thank you for your donation',
      `<p>We received <strong>${amount}</strong> for <strong>${campaign.title}</strong>.</p>
       <p>Reference: <code>${donation.reference}</code></p>
       <p>The organisation will post progress updates on the campaign page.</p>`
    )
  });
}

export function sendOrganizationStatusEmail(organization, status, notes) {
  const outcome =
    status === 'VERIFIED'
      ? 'Your organisation is verified and can now publish campaigns.'
      : `Your organisation review returned: ${status}.`;
  return deliver({
    to: organization.contactEmail,
    subject: `Verification update for ${organization.name}`,
    text: outcome,
    html: layout(
      `Verification update for ${organization.name}`,
      `<p>${outcome}</p>${notes ? `<p>Reviewer notes: ${notes}</p>` : ''}`
    )
  });
}
