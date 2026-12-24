"use client";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, User, Menu, X, ChevronDown, ChevronUp } from "lucide-react";

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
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

  const toggleSection = (section: string) => {
    setOpenSection(openSection === section ? null : section);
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
          .brand-text { font-size: 20px; }

          .mobile-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.5);
            z-index: 1000;
            display: flex;
          }
          .mobile-drawer {
            width: 75%;
            max-width: 320px;
            height: 100%;
            background-color: #2874dc;
            color: white;
            padding: 20px 15px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            box-shadow: 2px 0 10px rgba(0,0,0,0.3);
          }
          .drawer-close {
            background: none; border: none; color: white; cursor: pointer;
            align-self: flex-end;
            margin-bottom: 10px;
          }
          .mobile-section-title {
            font-size: 16px;
            font-weight: 600;
            padding: 10px 0;
            display: flex;
            justify-content: flex-start;
            align-items: center;
            gap: 6px;
            cursor: pointer;
            text-align: left;
            width: 100%;
          }
          .mobile-submenu {
            padding-left: 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-bottom: 5px;
          }
          .mobile-submenu a {
            color: #e0e7ff;
            text-decoration: none;
            font-size: 15px;
            padding: 4px 0;
          }
          .mobile-link {
            color: white;
            text-decoration: none;
            font-size: 16px;
            padding: 10px 0;
            display: block;
            text-align: left;
          }
          .mobile-link:hover { opacity: 0.8; }
        }
      `}} />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 15px', display: 'flex', alignItems: 'center', height: '60px', gap: '15px', justifyContent: 'space-between' }}>
        
        <button 
          className="mobile-menu-btn" 
          onClick={() => setIsMobileMenuOpen(true)} 
          style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
        >
          <Menu size={28} />
        </button>

        <Link href="/" className="brand-logo">
          <span className="brand-text">Без<span style={{ color: '#ff8b35' }}>!!!</span>Посредников22</span>
        </Link>
        
        <nav className="desktop-nav">
          {/* Аренда — выпадашка */}
          <div className="nav-dropdown">
            <div className="nav-dropdown-trigger">Аренда</div>
            <div className="dropdown-menu-custom">
              <div className="dropdown-grid">
                <Link href="/?cat=rent&type=комната" className="dropdown-link">Комнаты</Link>
                <Link href="/?cat=rent&type=студия" className="dropdown-link">Студии</Link>
                <Link href="/?cat=rent&type=1-комнатная" className="dropdown-link">1-комнатные</Link>
                <Link href="/?cat=rent&type=2-комнатная" className="dropdown-link">2-комнатные</Link>
                <Link href="/?cat=rent&type=3-комнатная" className="dropdown-link">3-комнатные</Link>
                <Link href="/?cat=rent&type=4-комнатная" className="dropdown-link">4-комнатные</Link>
                <Link href="/?cat=rent&type=дом" className="dropdown-link">Дома</Link>
                <Link href="/?cat=rent" className="dropdown-link">Все квартиры</Link>
                <Link href="/?cat=rent&type=подселение" className="dropdown-link">Подселение</Link>
              </div>
            </div>
          </div>

          {/* Посуточно — теперь тоже выпадашка */}
          <div className="nav-dropdown">
            <div className="nav-dropdown-trigger">Посуточно</div>
            <div className="dropdown-menu-custom">
              <div className="dropdown-grid">
                <Link href="/?cat=daily&type=комната" className="dropdown-link">Комнаты</Link>
                <Link href="/?cat=daily&type=студия" className="dropdown-link">Студии</Link>
                <Link href="/?cat=daily&type=1-комнатная" className="dropdown-link">1-комнатные</Link>
                <Link href="/?cat=daily&type=2-комнатная" className="dropdown-link">2-комнатные</Link>
                <Link href="/?cat=daily&type=3-комнатная" className="dropdown-link">3-комнатные</Link>
                <Link href="/?cat=daily&type=4-комнатная" className="dropdown-link">4-комнатные</Link>
                <Link href="/?cat=daily&type=дом" className="dropdown-link">Дома</Link>
                <Link href="/?cat=daily" className="dropdown-link">Все посуточно</Link>
                <Link href="/?cat=daily&type=подселение" className="dropdown-link">Подселение</Link>
              </div>
            </div>
          </div>

          <Link href="/dashboard?tab=add" className="nav-dropdown-trigger">Сниму</Link>
          <Link href="/dashboard?tab=add" className="nav-dropdown-trigger">Подать</Link>
          
          <div className="nav-dropdown">
            <div className="nav-dropdown-trigger">О сайте</div>
            <div className="dropdown-menu-custom" style={{ right: 0, left: 'auto', minWidth: '280px' }}>
              <div className="dropdown-grid" style={{ gridTemplateColumns: '1fr' }}>
                <Link href="/about" className="dropdown-link">О проекте</Link>
                <Link href="/reviews" className="dropdown-link">Отзывы</Link>
                <Link href="/contacts" className="dropdown-link">Контакты</Link>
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
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <button className="drawer-close" onClick={() => setIsMobileMenuOpen(false)}>
              <X size={24} />
            </button>

            <div className="mobile-section-title" onClick={() => toggleSection('rent')}>
              <span>Аренда</span>
              {openSection === 'rent' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
            {openSection === 'rent' && (
              <div className="mobile-submenu">
                <Link href="/?cat=rent" onClick={() => setIsMobileMenuOpen(false)}>Долгосрочная аренда</Link>
                <Link href="/?cat=rent&type=студия" onClick={() => setIsMobileMenuOpen(false)}>Студии</Link>
                <Link href="/?cat=rent&type=1-комнатная" onClick={() => setIsMobileMenuOpen(false)}>1-комнатные</Link>
                <Link href="/?cat=rent&type=2-комнатная" onClick={() => setIsMobileMenuOpen(false)}>2-комнатные</Link>
                <Link href="/?cat=rent&type=3-комнатная" onClick={() => setIsMobileMenuOpen(false)}>3-комнатные</Link>
                <Link href="/?cat=rent&type=дом" onClick={() => setIsMobileMenuOpen(false)}>Дома</Link>
              </div>
            )}

            <div className="mobile-section-title" onClick={() => toggleSection('daily')}>
              <span>Посуточно</span>
              {openSection === 'daily' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
            {openSection === 'daily' && (
              <div className="mobile-submenu">
                <Link href="/?cat=daily" onClick={() => setIsMobileMenuOpen(false)}>Посуточная аренда</Link>
                <Link href="/?cat=daily&type=студия" onClick={() => setIsMobileMenuOpen(false)}>Студии</Link>
                <Link href="/?cat=daily&type=1-комнатная" onClick={() => setIsMobileMenuOpen(false)}>1-комнатные</Link>
                <Link href="/?cat=daily&type=2-комнатная" onClick={() => setIsMobileMenuOpen(false)}>2-комнатные</Link>
                <Link href="/?cat=daily&type=3-комнатная" onClick={() => setIsMobileMenuOpen(false)}>3-комнатные</Link>
                <Link href="/?cat=daily&type=дом" onClick={() => setIsMobileMenuOpen(false)}>Дома</Link>
              </div>
            )}

            <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Сниму</Link>
            <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Подать</Link>

            <div className="mobile-section-title" onClick={() => toggleSection('about')}>
              <span>О сайте</span>
              {openSection === 'about' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
            {openSection === 'about' && (
              <div className="mobile-submenu">
                <Link href="/about" onClick={() => setIsMobileMenuOpen(false)}>О проекте</Link>
                <Link href="/reviews" onClick={() => setIsMobileMenuOpen(false)}>Отзывы</Link>
                <Link href="/contacts" onClick={() => setIsMobileMenuOpen(false)}>Контакты</Link>
                <Link href="/early-access" onClick={() => setIsMobileMenuOpen(false)}>Ранний доступ</Link>
                <Link href="/rules" onClick={() => setIsMobileMenuOpen(false)}>Правила и рекомендации</Link>
                <Link href="/contracts" onClick={() => setIsMobileMenuOpen(false)}>Образцы договоров</Link>
              </div>
            )}

            <Link href="/social" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold' }}>
              Соцсети
            </Link>

            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold' }}>Личный кабинет</Link>
                <button onClick={handleLogout} className="mobile-link" style={{ background: 'rgba(255,255,255,0.1)', border: 'none', textAlign: 'left', width: '100%', cursor: 'pointer' }}>Выйти из аккаунта</button>
              </>
            ) : (
              <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ background: 'white', color: '#3883e9', textAlign: 'center', borderRadius: '8px', fontWeight: 'bold', padding: '12px' }}>Вход / Регистрация</Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}