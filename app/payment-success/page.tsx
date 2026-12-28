"use client";
import Link from "next/link";

export default function PaymentSuccess() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <div style={{ background: 'white', padding: '40px', borderRadius: '16px', textAlign: 'center', maxWidth: '480px' }}>
        <h1 style={{ color: '#65bd0c', marginBottom: '16px' }}>Оплата прошла успешно ✅</h1>
        <p style={{ color: '#4c5967', marginBottom: '24px' }}>
          Спасибо! Доступ активирован. Если услуга не появилась сразу — подождите пару минут, вебхук может идти с задержкой.
        </p>
        <Link href="/" style={{ color: '#3883e9', textDecoration: 'underline' }}>
          Вернуться на главную
        </Link>
      </div>
    </div>
  );
}