"use client";
import Header from "@/components/Header";

export default function Requisites() {
  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <h1 style={{ fontSize: '24px', marginBottom: '20px', color: '#202b38' }}>Реквизиты</h1>
          
          <div style={{ fontSize: '16px', lineHeight: 1.8, color: '#4c5967' }}>
            <p style={{ marginBottom: '15px' }}>
              <b>Наименование:</b> Самозанятый (плательщик НПД)<br/>
              <b>ФИО:</b> Станкевич Валерия Евгеньевна
            </p>
            
            <p style={{ marginBottom: '15px' }}>
              <b>ИНН:</b> 222408054396
            </p>
            
            <p style={{ marginBottom: '15px' }}>
              <b>ОГРНИП:</b> Отсутствует (в соответствии с ФЗ-422 «О проведении эксперимента по установлению специального налогового режима "Налог на профессиональный доход"»)
            </p>

            <p style={{ marginBottom: '15px' }}>
              <b>Email:</b> liliya.liliya.29031980@mail.ru<br/>
              <b>Телефон:</b> +7 (960) 940-00-96
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}