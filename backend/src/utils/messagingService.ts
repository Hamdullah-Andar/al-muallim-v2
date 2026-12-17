/**
 * Messaging Service for SMS & WhatsApp Notifications (Twilio / Meta WhatsApp Cloud API)
 * Falls back to clean console logging in local development when provider keys are not configured.
 */

export interface AlertResult {
  channel: 'whatsapp' | 'sms' | 'dev-log';
  delivered: boolean;
  recipient: string;
  error?: string;
}

const formatPhoneE164 = (phone: string): string => {
  const cleaned = phone.trim().replace(/[^\d+]/g, '');
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
};

export const sendParentAlert = async (
  toPhone: string,
  messageBody: string,
  preferWhatsApp = true
): Promise<AlertResult> => {
  const recipient = formatPhoneE164(toPhone);

  // 1. Meta WhatsApp Cloud API (if configured)
  const waToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (preferWhatsApp && waToken && waPhoneId) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v19.0/${waPhoneId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: recipient.replace('+', ''),
            type: 'text',
            text: { body: messageBody },
          }),
        }
      );

      if (res.ok) {
        return { channel: 'whatsapp', delivered: true, recipient };
      }
      const errText = await res.text();
      console.error('Meta WhatsApp API error:', errText);
    } catch (err: any) {
      console.error('Meta WhatsApp send failed:', err?.message || err);
    }
  }

  // 2. Twilio SMS or WhatsApp (if configured)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioWhatsAppFrom = process.env.TWILIO_WHATSAPP_FROM;
  const twilioSmsFrom = process.env.TWILIO_FROM_NUMBER;

  if (twilioSid && twilioToken && (twilioWhatsAppFrom || twilioSmsFrom)) {
    const useWhatsApp = Boolean(preferWhatsApp && twilioWhatsAppFrom);
    const from = useWhatsApp
      ? twilioWhatsAppFrom!.startsWith('whatsapp:')
        ? twilioWhatsAppFrom!
        : `whatsapp:${twilioWhatsAppFrom!}`
      : twilioSmsFrom!;
    const to = useWhatsApp ? `whatsapp:${recipient}` : recipient;

    try {
      const form = new URLSearchParams({
        To: to,
        From: from,
        Body: messageBody,
      });

      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );

      if (res.ok) {
        return {
          channel: useWhatsApp ? 'whatsapp' : 'sms',
          delivered: true,
          recipient,
        };
      }
      const errText = await res.text();
      return {
        channel: useWhatsApp ? 'whatsapp' : 'sms',
        delivered: false,
        recipient,
        error: errText,
      };
    } catch (err: any) {
      return {
        channel: useWhatsApp ? 'whatsapp' : 'sms',
        delivered: false,
        recipient,
        error: err?.message || 'Twilio request failed',
      };
    }
  }

  // 3. Development Console Fallback
  console.log('\n======================================================');
  console.log(`📱 [DEV SMS / WHATSAPP ALERT] To: ${recipient}`);
  console.log(`💬 Message: ${messageBody}`);
  console.log('======================================================\n');

  return { channel: 'dev-log', delivered: true, recipient };
};

export const sendAbsenceAlert = async (params: {
  studentName: string;
  className: string;
  date: string;
  parentPhone?: string | null;
  remarks?: string | null;
}): Promise<AlertResult | null> => {
  if (!params.parentPhone) {
    return null;
  }

  const remarksSuffix = params.remarks ? ` Note: ${params.remarks}` : '';
  const body = `Assalamu Alaikum. This is Al-Mu'allim Academy notifying you that ${params.studentName} was marked ABSENT for ${params.className} on ${params.date}.${remarksSuffix}`;

  return sendParentAlert(params.parentPhone, body, true);
};
