"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem("cookie_accepted");
    if (!accepted) {
      setIsVisible(true);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem("cookie_accepted", "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: 0, right: 0,
      background: '#1f2937', color: 'white', padding: '15px 20px',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      flexWrap: 'wrap', gap: '15px', zIndex: 9999, fontSize: '14px',
      boxShadow: '0 -2px 10px rgba(0,0,0,0.2)'
    }}>
      <div>
        Мы используем файлы cookie для улучшения работы сайта. Продолжая использовать сайт, вы соглашаетесь с{' '}
        <Link href="/cookie" style={{ color: '#60a5fa', textDecoration: 'underline' }}>
          Политикой использования cookie
        </Link>.
      </div>
      <button 
        onClick={acceptCookies}
        style={{ background: '#3883e9', color: 'white', border: 'none', padding: '8px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
      >
        Принять
      </button>
    </div>
  );
}