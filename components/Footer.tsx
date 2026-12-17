"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function Footer() {
  const [year, setYear] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setYear(new Date().getFullYear().toString());
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText("liliya.liliya.29031980@mail.ru");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <footer style={{ background: '#1f2937', color: '#9ca3af', padding: '20px 15px', marginTop: 'auto', fontSize: '13px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '15px' }}>
        
        <div style={{ flex: '1 1 200px' }}>
          <span style={{ color: 'white', fontWeight: 'bold', fontSize: '16px', marginRight: '10px' }}>БезПосредников22</span>
          <span>Сервис аренды жилья без комиссии.</span>
        </div>

        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          <Link href="/terms" style={{ color: '#9ca3af', textDecoration: 'none' }}>Соглашение</Link>
          <Link href="/offer" style={{ color: '#9ca3af', textDecoration: 'none' }}>Оферта</Link>
          <Link href="/privacy" style={{ color: '#9ca3af', textDecoration: 'none' }}>Конфиденциальность</Link>
          <Link href="/requisites" style={{ color: '#9ca3af', textDecoration: 'none' }}>Реквизиты</Link>
          <Link href="/contacts" style={{ color: '#9ca3af', textDecoration: 'none' }}>Контакты</Link>
        </div>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={handleCopyEmail} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '13px', padding: 0, textDecoration: 'underline' }}>
            {copied ? "Скопировано!" : "Скопировать почту"}
          </button>
          <span>© {year || "2024"} БезПосредников22</span>
        </div>
      </div>
    </footer>
  );
}