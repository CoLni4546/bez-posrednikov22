"use client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { MessageSquare } from "lucide-react";
import Script from "next/script";

export default function Reviews() {
  const initVKWidget = () => {
    // @ts-ignore
    if (window.VK && window.VK.Widgets && window.VK.Widgets.Comments) {
      // @ts-ignore
      window.VK.init({ apiId: 54964639, onlyWidgets: true });
      // @ts-ignore
      window.VK.Widgets.Comments("vk_comments", { limit: 10, attach: "*" });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '800px', margin: '40px auto', padding: '0 20px', width: '100%' }}>
        
        <div style={{ background: 'white', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '24px', marginBottom: '10px', color: '#202b38' }}>Отзывы</h1>
          <p style={{ color: '#4c5967', fontSize: '15px', lineHeight: 1.6, marginBottom: '15px' }}>
            Отзывы, расположенные на этой странице, написаны реальными пользователями. 
            У каждого отзыва есть ссылка на профиль автора ВКонтакте.
          </p>
          <p style={{ color: '#4c5967', fontSize: '15px', lineHeight: 1.6, marginBottom: '25px' }}>
            Мы будем благодарны, если вы оставите свой отзыв о работе нашего сайта!
          </p>

          <a 
            href="#vk_comments" 
            style={{ 
              display: 'inline-flex', alignItems: 'center', gap: '10px',
              background: '#4C75A3', color: 'white', padding: '12px 24px', 
              borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', fontSize: '16px' 
            }}
          >
            <MessageSquare size={20} /> Написать отзыв (ВКонтакте)
          </a>

          <div style={{ marginTop: '30px', padding: '15px', background: '#fff3cd', borderRadius: '8px', borderLeft: '4px solid #e53935' }}>
            <p style={{ margin: 0, color: '#856404', fontSize: '14px' }}>
              <b>ВНИМАНИЕ!</b> Это место для отзывов о работе сайта. Сообщения, не относящиеся к этой теме, будут удаляться. Мат, грубость, оскорбления не допускаются.
            </p>
          </div>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontSize: '18px', marginBottom: '20px', color: '#202b38' }}>Отзывы пользователей</h2>

          <div id="vk_comments"></div>

          <Script
            id="vk-openapi"
            src="https://vk.ru/js/api/openapi.js?168"
            strategy="afterInteractive"
            onLoad={initVKWidget}
          />
        </div>

      </main>
      <Footer />
    </div>
  );
}