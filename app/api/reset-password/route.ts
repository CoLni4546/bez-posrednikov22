import { NextResponse } from "next/server";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function getAdminAuth() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON не задан");
    initializeApp({ credential: cert(JSON.parse(raw)) });
  }
  return getAuth();
}

export async function POST(req: Request) {
  try {
    const { phone, newPassword } = await req.json();
    const clean = String(phone || "").replace(/[^0-9]/g, "");
    if (clean.length < 10 || !newPassword || newPassword.length < 6) {
      return NextResponse.json({ success: false, error: "Некорректные данные" }, { status: 400 });
    }

    const fakeEmail = `${clean}@phone.site`;
    const auth = getAdminAuth();

    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(fakeEmail);
    } catch {
      return NextResponse.json({ success: false, error: "Аккаунт не найден" }, { status: 404 });
    }

    await auth.updateUser(userRecord.uid, { password: newPassword });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("reset-password error:", e);
    return NextResponse.json({ success: false, error: e.message || "Ошибка сервера" }, { status: 500 });
  }
}