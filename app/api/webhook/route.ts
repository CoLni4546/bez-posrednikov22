// app/api/webhook/route.ts
import { NextResponse } from 'next/server';

const SERVICE_DURATION_DAYS = 21;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    console.log('Webhook от ЮKassa:', JSON.stringify(body, null, 2));

    if (body.event === 'payment.succeeded') {
      const payment = body.object;
      const paymentId = payment.id;
      const amount = payment.amount.value;
      const description = payment.description;
      const metadata = payment.metadata || {};
      const userId = metadata.userId;
      const serviceId = metadata.serviceId;

      const startedAt = new Date();
      const expiresAt = new Date(
        startedAt.getTime() + SERVICE_DURATION_DAYS * 24 * 60 * 60 * 1000
      );

      console.log(
        `✅ Оплата прошла! ID: ${paymentId}, сумма: ${amount}₽, услуга: ${serviceId}, ` +
        `пользователь: ${userId}, действует до: ${expiresAt.toISOString()} (${SERVICE_DURATION_DAYS} дн.)`
      );

      // TODO: сохранить в БД
      // await db.userServices.create({
      //   data: {
      //     userId,
      //     serviceId,
      //     paymentId,
      //     startedAt,
      //     expiresAt,
      //   },
      // });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Ошибка обработки вебхука:', error);
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
}