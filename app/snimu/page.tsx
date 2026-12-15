"use client";
import Header from "@/components/Header";
import { AlertCircle } from "lucide-react";
import Link from "next/link";

export default function Snimu() {
  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', textAlign: 'center' }}>
          
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
             <div style={{ background: '#fff3cd', padding: '20px', borderRadius: '50%' }}>
                <AlertCircle size={50} color="#ff9f43" />
             </div>
          </div>

          <h1 style={{ fontSize: '28px', marginBottom: '15px', color: '#202b38' }}>Раздел «Сниму» (Посуточно)</h1>
          
          <p style={{ fontSize: '16px', color: '#4c5967', lineHeight: 1.6, marginBottom: '30px' }}>
            В этом разделе размещаются объявления от людей, которые ищут жилье на короткий срок (посуточно). 
            <br/><br/>
            Размещение объявлений в этом разделе <b>платное</b>. Просмотр контактов доступен всем зарегистрированным пользователям.
          </p>

          <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '12px', marginBottom: '30px', border: '1px solid #e7e9ed' }}>
             <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', color: '#202b38' }}>Услуга: Размещение в разделе «Сниму»</h3>
             <p style={{ margin: 0, color: '#e53935', fontWeight: 'bold', fontSize: '20px' }}>499 рублей / 3 недели</p>
          </div>

          <Link href="/early-access" style={{ display: 'inline-block', background: '#65bd0c', color: 'white', padding: '15px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '18px', fontWeight: 'bold', transition: 'background 0.2s' }}>
            Перейти к оплате
          </Link>

        </div>
      </div>
    </div>
  );
}