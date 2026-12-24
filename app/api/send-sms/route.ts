import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();
    const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      return NextResponse.json({ success: false, error: 'Некорректный номер' }, { status: 400 });
    }

    const apiKey = process.env.SMS_RU_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ success: false, error: 'SMS_RU_API_KEY не задан' }, { status: 500 });
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined;

    const params = new URLSearchParams({
      api_id: apiKey,
      phone: cleanPhone,
      json: '1',
    });
    if (ip) params.append('ip', ip);

    const url = `https://sms.ru/callcheck/add?${params.toString()}`;
    console.log('[SMS.RU callcheck/add] phone:', cleanPhone, 'ip:', ip || '—');

    const response = await fetch(url);
    const data = await response.json();
    console.log('[SMS.RU callcheck/add] response:', JSON.stringify(data));

    if (data.status === 'OK') {
      return NextResponse.json({
        success: true,
        checkId: data.check_id,
        callPhone: data.call_phone,
        callPhonePretty: data.call_phone_pretty,
        callPhoneHtml: data.call_phone_html,
        callPhone2: data.call_phone2 || null,
        callPhone2Pretty: data.call_phone2_pretty || null,
        callPhone2Html: data.call_phone2_html || null,
      });
    } else {
      return NextResponse.json(
        { success: false, error: data.status_text || 'Ошибка создания проверки звонком' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('send-sms error:', error);
    return NextResponse.json({ success: false, error: 'Ошибка сервера' }, { status: 500 });
  }
}