import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();

    // Генерируем случайный 4-значный код
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const isTestMode = process.env.NEXT_PUBLIC_SMS_MODE === 'test';

    if (isTestMode) {
      // В тестовом режиме просто возвращаем код на сайт
      console.log(`[ТЕСТ] Код для ${phone}: ${code}`);
      return NextResponse.json({ success: true, code: code, message: "Тестовый режим" });
    }

    // Боевой режим (для будущего)
    const apiKey = process.env.SMS_RU_API_KEY;
    const url = `https://sms.ru/sms/send?api_id=${apiKey}&to=${phone}&msg=${encodeURIComponent(`Код для входа: ${code}`)}&json=1`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === "OK") {
      return NextResponse.json({ success: true, code: code });
    } else {
      return NextResponse.json({ success: false, error: data.status_text }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ success: false, error: "Ошибка сервера" }, { status: 500 });
  }
}