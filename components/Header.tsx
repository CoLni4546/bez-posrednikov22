"use client";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, User, Menu, X } from "lucide-react";

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    setIsMobileMenuOpen(false);
    router.push("/");
  };

  return (
    <header style={{ backgroundColor: '#3883e9', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .desktop-nav { display: flex; align-items: center; height: 100%; margin-left: 20px; gap: 5px; }
        .mobile-menu-btn { display: none; }
        .brand-logo { display: flex; align-items: center; color: white; text-decoration: none; white-space: nowrap; }
        .brand-text { font-size: 26px; font-weight: 700; letter-spacing: -1px; }
        .nav-dropdown { position: relative; height: 100%; display: flex; align-items: center; }
        .nav-dropdown-trigger { padding: 0 15px; color: white; text-decoration: none; font-weight: 500; font-size: 15px; height: 100%; display: flex; align-items: center; cursor: pointer; }
        .nav-dropdown:hover .nav-dropdown-trigger { background-color: #2874dc; }
        .dropdown-menu-custom {
          position: absolute; top: 100%; left: 0; background-color: #2874dc;
          min-width: 340px; border-radius: 0 0 12px 12px; padding: 20px;
          display: none; box-shadow: 0 15px 30px rgba(0,0,0,0.2); z-index: 999;
        }
        .nav-dropdown:hover .dropdown-menu-custom { display: block; }
        .dropdown-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 20px; }
        .dropdown-link { color: white; text-decoration: none; font-size: 15px; display: block; transition: opacity 0.2s; }
        .dropdown-link:hover { opacity: 0.7; }
        @media (max-width: 900px) {
          .desktop-nav { display: none; }
          .mobile-menu-btn { display: flex; }
          .brand-text { font-size: 22px; }
          .mobile-nav-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
          .mobile-nav-link { color: white; text-decoration: none; padding: 12px 10px; font-size: 15px; background: rgba(255, 255, 255, 0.1); border-radius: 8px; text-align: center; display: flex; align-items: center; justify-content: center; }
        }
      `}} />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 15px', display: 'flex', alignItems: 'center', height: '60px', gap: '15px', justifyContent: 'space-between' }}>
        <Link href="/" className="brand-logo">
          <span className="brand-text">Без<span style={{ color: '#ff8b35' }}>!!!</span>Посредников22</span>
        </Link>
        
        <nav className="desktop-nav">
          <div className="nav-dropdown">
            <div className="nav-dropdown-trigger">Аренда</div>
            <div className="dropdown-menu-custom">
              <div className="dropdown-grid">
                <Link href="/?type=комната" className="dropdown-link">Комнаты</Link>
                <Link href="/?type=студия" className="dropdown-link">Студии</Link>
                <Link href="/?type=1-комнатная" className="dropdown-link">1-комнатные</Link>
                <Link href="/?type=2-комнатная" className="dropdown-link">2-комнатные</Link>
                <Link href="/?type=3-комнатная" className="dropdown-link">3-комнатные</Link>
                <Link href="/?type=4-комнатная" className="dropdown-link">4-комнатные</Link>
                <Link href="/?type=дом" className="dropdown-link">Дома</Link>
                <Link href="/?cat=rent" className="dropdown-link">Все квартиры</Link>
                <Link href="/?type=подселение" className="dropdown-link">Подселение</Link>
              </div>
            </div>
          </div>
          <Link href="/?cat=daily" className="nav-dropdown-trigger">Посуточно</Link>
          
          {/* Кнопка Сниму теперь ведет на форму подачи */}
          <Link href="/dashboard?tab=add" className="nav-dropdown-trigger">Сниму</Link>
          
          <Link href="/dashboard?tab=add" className="nav-dropdown-trigger">Подать</Link>
          
          <div className="nav-dropdown">
            <div className="nav-dropdown-trigger">О сайте</div>
            <div className="dropdown-menu-custom" style={{ right: 0, left: 'auto', minWidth: '280px' }}>
              <div className="dropdown-grid" style={{ gridTemplateColumns: '1fr' }}>
                <Link href="/about" className="dropdown-link">О проекте</Link>
                <Link href="/reviews" className="dropdown-link">Отзывы</Link>
                <Link href="/early-access" className="dropdown-link">Ранний доступ</Link>
                <Link href="/rules" className="dropdown-link">Правила и рекомендации</Link>
                <Link href="/contracts" className="dropdown-link">Образцы договоров</Link>
              </div>
            </div>
          </div>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button className="desktop-nav" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><Bell size={20} /></button>
          
          {user ? (
            <div className="desktop-nav" style={{ alignItems: 'center', gap: '12px' }}>
              <Link href="/dashboard" style={{ color: '#3883e9', backgroundColor: 'white', padding: '6px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>Кабинет</Link>
              <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '14px' }}>Выйти</button>
            </div>
          ) : (
            <Link href="/login" className="desktop-nav" style={{ color: '#3883e9', backgroundColor: 'white', padding: '6px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}><User size={16} /> Вход</Link>
          )}

          <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div style={{ background: '#2874dc', padding: '15px', display: 'flex', flexDirection: 'column' }}>
          <div className="mobile-nav-grid">
            <Link href="/?cat=rent" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Аренда</Link>
            <Link href="/?cat=daily" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Посуточно</Link>
            <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Сниму</Link>
            <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Подать</Link>
            <Link href="/about" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">О проекте</Link>
            <Link href="/reviews" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Отзывы</Link>
            <Link href="/early-access" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Ранний доступ</Link>
            <Link href="/rules" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Правила</Link>
            <Link href="/contracts" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">Договоры</Link>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.2)', margin: '15px 0' }}></div>
          {user ? (
            <>
              <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} style={{ color: 'white', textDecoration: 'none', padding: '12px', fontSize: '16px', fontWeight: 'bold', textAlign: 'center', background: 'rgba(255,255,255,0.2)', borderRadius: '8px', marginBottom: '10px' }}>Личный кабинет</Link>
              <button onClick={handleLogout} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', padding: '12px', fontSize: '16px', cursor: 'pointer', borderRadius: '8px', textAlign: 'center' }}>Выйти из аккаунта</button>
            </>
          ) : (
             <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} style={{ color: '#3883e9', background: 'white', textDecoration: 'none', padding: '12px', fontSize: '16px', fontWeight: 'bold', textAlign: 'center', borderRadius: '8px' }}>Вход и регистрация</Link>
          )}
        </div>
      )}
    </header>
  );
}