"use client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Mail, Phone } from "lucide-react";

export default function Contacts() {
  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, padding: '40px 20px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <h1 style={{ fontSize: '28px', marginBottom: '20px', color: '#202b38' }}>Контакты</h1>
          <p style={{ fontSize: '16px', color: '#4c5967', marginBottom: '30px' }}>
            Если у вас возникли вопросы по работе сайта, оплате или размещению объявлений, вы можете связаться с нами любым удобным способом.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '20px', background: '#f8f9fa', borderRadius: '12px' }}>
              <div style={{ background: '#e3f2fd', padding: '15px', borderRadius: '50%' }}><Mail size={24} color="#3883e9" /></div>
              <div>
                <p style={{ margin: 0, fontSize: '14px', color: 'gray' }}>Электронная почта</p>
                <a href="mailto:liliya.liliya.29031980@mail.ru" style={{ fontSize: '18px', fontWeight: 'bold', color: '#202b38', textDecoration: 'none' }}>liliya.liliya.29031980@mail.ru</a>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '20px', background: '#f8f9fa', borderRadius: '12px' }}>
              <div style={{ background: '#e8f5e9', padding: '15px', borderRadius: '50%' }}><Phone size={24} color="#2e7d32" /></div>
              <div>
                <p style={{ margin: 0, fontSize: '14px', color: 'gray' }}>Телефон</p>
                <a href="tel:+7 (960) 940-00-96" style={{ fontSize: '18px', fontWeight: 'bold', color: '#202b38', textDecoration: 'none' }}>+7 (960) 940-00-96</a>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}