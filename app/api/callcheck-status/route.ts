
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { checkId } = await req.json();

    if (!checkId) {
      return NextResponse.json(
        {
          success: false,
          error: "Не указан checkId",
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.SMS_RU_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "SMS_RU_API_KEY не задан",
        },
        { status: 500 }
      );
    }

    const params = new URLSearchParams({
      api_id: apiKey,
      check_id: String(checkId),
      json: "1",
    });

    const url = `https://sms.ru/callcheck/status?${params.toString()}`;

    const response = await fetch(url, {
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "[callcheck/status] HTTP error:",
        response.status
      );

      return NextResponse.json(
        {
          success: false,
          error: "Ошибка ответа SMS.ru",
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    console.log("[callcheck/status]", JSON.stringify(data));

    if (String(data.status) === "OK") {
      const checkStatus =
        data.check_status === undefined ||
        data.check_status === null
          ? ""
          : String(data.check_status);

      return NextResponse.json({
        success: true,
        checkStatus,
        checkStatusText: String(
          data.check_status_text || ""
        ),
      });
    }

    return NextResponse.json(
      {
        success: false,
        error:
          data.status_text ||
          "Ошибка проверки статуса звонка",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error("[callcheck-status] error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Ошибка сервера при проверке звонка",
      },
      { status: 500 }
    );
  }
}
