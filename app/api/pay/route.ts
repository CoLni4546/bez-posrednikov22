// app/api/pay/route.ts
import { NextResponse } from 'next/server';

const SERVICE_DURATION_DAYS = 21;

export async function POST(request: Request) {
  const { amount, description, userId, serviceId } = await request.json();

  const shopId = process.env.YOOKASSA_SHOP_ID!;
  const secretKey = process.env.YOOKASSA_SECRET_KEY!;
  const auth = Buffer.from(`${shopId}:${secretKey}`).toString('base64');

  const origin = request.headers.get('origin') || 'https://bezposrednikov22.site';
  const returnUrl = `${origin}/payment-success`;

  const res = await fetch('https://api.yookassa.ru/v3/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotence-Key': crypto.randomUUID(),
      'Authorization': `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount: { value: amount.toFixed(2), currency: 'RUB' },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: returnUrl,
      },
      description,
      metadata: {
        userId: userId || 'anonymous',
        serviceId: serviceId || 'unknown',
        durationDays: String(SERVICE_DURATION_DAYS),
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data }, { status: 400 });

  return NextResponse.json({ url: data.confirmation.confirmation_url });
}