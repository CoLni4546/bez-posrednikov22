"use client";
import { useState } from "react";
import Header from "@/components/Header";
import Link from "next/link";

export default function EarlyAccess() {
  const [loading, setLoading] = useState(false);

  const handlePay = async (amount: number, description: string, serviceId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, description, serviceId }),
      });
      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        alert("Ошибка при создании платежа: " + JSON.stringify(data.error));
      }
    } catch (e) {
      alert("Ошибка сети");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '900px', margin: '40px auto', padding: '0 20px', width: '100%' }}>
        <h1 style={{ fontSize: '28px', marginBottom: '30px', color: '#202b38' }}>Платные услуги</h1>

        {/* Услуга 1 */}
        <div style={{ background: 'white', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '22px', marginBottom: '15px', color: '#202b38' }}>1. Просмотр контактов долгосрочных квартир</h2>
          <p style={{ color: '#4c5967', lineHeight: 1.6, marginBottom: '20px' }}>
            В течение первых двух суток после размещения объявления в разделе "Долгосрочная аренда", контактная информация в нем открыта только для тех, кто оказал помощь нашему проекту, подключив услугу "Ранний доступ". После оплаты Вы сможете просматривать контактную информацию в объявлениях сразу же после их появления на сайте.
          </p>
          <p style={{ fontWeight: 'bold', color: '#e53935', marginBottom: '15px' }}>Стоимость услуги: 499 рублей на 3 недели. Автопродление не предусмотрено.</p>

          <button
            onClick={() => handlePay(499, "Ранний доступ (21 день)", "early_access")}
            disabled={loading}
            style={{ display: 'inline-block', background: '#65bd0c', color: 'white', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Загрузка...' : 'Подключить'}
          </button>
        </div>

        {/* Услуга 2 */}
        <div style={{ background: 'white', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '22px', marginBottom: '15px', color: '#202b38' }}>2. Размещение объявлений в разделе «Посуточно»</h2>
          <p style={{ color: '#4c5967', lineHeight: 1.6, marginBottom: '20px' }}>
            Для размещения объявлений в разделе «Посуточная аренда» необходимо оплатить данную услугу. (Просмотр контактов посуточных квартир остается бесплатным для всех зарегистрированных пользователей).
          </p>
          <p style={{ fontWeight: 'bold', color: '#e53935', marginBottom: '15px' }}>Стоимость услуги: 499 рублей на 3 недели.</p>

          <button
            onClick={() => handlePay(499, "Размещение посуточно (21 день)", "daily_listing")}
            disabled={loading}
            style={{ display: 'inline-block', background: '#ff9f43', color: 'white', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Загрузка...' : 'Оплатить'}
          </button>
        </div>

        {/* Блок с офертой */}
        <div style={{ textAlign: 'center', marginTop: '20px', color: '#788391', fontSize: '13px' }}>
          Нажимая кнопку «Оплатить» или «Подключить», вы принимаете условия{' '}
          <Link href="/offer" style={{ color: '#3883e9', textDecoration: 'underline' }}>Публичной оферты</Link>{' '}
          и <Link href="/terms" style={{ color: '#3883e9', textDecoration: 'underline' }}>Пользовательского соглашения</Link>.
        </div>
      </main>
    </div>
  );
}