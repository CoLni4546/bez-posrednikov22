"use client";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, User, Menu, X, ChevronDown, ChevronUp } from "lucide-react";

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();

  // По умолчанию всё открыто
  const [openMain, setOpenMain] = useState<Record<string, boolean>>({
    listings: true,
    cabinet: true,
    about: true,
  });
  const [openRent, setOpenRent] = useState<Record<string, boolean>>({
    long: true,
    daily: true,
  });

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    await auth.signOut();
    setIsMobileMenuOpen(false);
    router.push("/");
  };

  const toggleMain = (key: string) =>
    setOpenMain(prev => ({ ...prev, [key]: !prev[key] }));

  const toggleRent = (key: string) =>
    setOpenRent(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <header style={{ backgroundColor: '#3883e9', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .desktop-nav { display: flex; align-items: center; height: 100%; margin-left: 20px; gap: 5px; }
        .mobile-menu-btn { display: none; }
        .brand-logo { display: flex; align-items: center; color: white; text-decoration: none; white-space: nowrap; min-width: 0; }
        .brand-text { font-size: 34px; font-weight: 700; letter-spacing: -1px; }
        .header-inner { max-width: 1240px; margin: 0 auto; padding: 0 15px; display: flex; align-items: center; height: 60px; gap: 15px; justify-content: space-between; }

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

        .mobile-cabinet-btn { display: none; }

        @media (max-width: 900px) {
          .desktop-nav { display: none; }
          .mobile-menu-btn { display: flex; flex-shrink: 0; }
          .brand-text { font-size: 22px; letter-spacing: -0.5px; }
          .header-inner { height: 54px; padding: 0 10px; gap: 8px; }

          .mobile-cabinet-btn {
            display: inline-flex; align-items: center; gap: 4px;
            background: white; color: #3883e9;
            padding: 5px 10px; border-radius: 20px;
            font-size: 12px; font-weight: 600; text-decoration: none;
            white-space: nowrap; flex-shrink: 0; max-width: 96px;
            overflow: hidden; text-overflow: ellipsis;
          }
          .mobile-cabinet-btn.login {
            background: transparent; color: white;
            border: 1px solid rgba(255,255,255,0.6);
          }

          .mobile-overlay {
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.5); z-index: 1000; display: flex;
          }
          .mobile-drawer {
            width: 86%; max-width: 360px; height: 100%;
            background-color: #3883e9; color: white;
            padding: 14px 16px 30px; overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            display: flex; flex-direction: column;
            box-shadow: 2px 0 10px rgba(0,0,0,0.3);
          }
          .drawer-close {
            background: none; border: none; color: white; cursor: pointer;
            align-self: flex-end; margin-bottom: 8px;
          }
          .mobile-top-login {
            display: block; text-align: center;
            background: white; color: #3883e9;
            padding: 10px; border-radius: 8px; font-weight: 700;
            text-decoration: none; margin-bottom: 14px;
          }
          .mobile-section-title {
            font-size: 17px; font-weight: 600;
            padding: 8px 0; display: flex; align-items: center;
            justify-content: space-between; width: 100%;
            cursor: pointer; background: none; border: none; color: white;
          }
          .mobile-submenu {
            padding-left: 12px; display: flex; flex-direction: column; gap: 2px;
            margin-bottom: 8px;
          }
          .mobile-submenu a, .mobile-submenu button {
            color: #e0e7ff; text-decoration: none; font-size: 15px;
            padding: 5px 0; display: block; text-align: left;
            background: none; border: none; cursor: pointer;
          }
          .mobile-sublabel {
            display: flex; align-items: center; justify-content: space-between;
            color: #cfe0ff; font-size: 14px; font-weight: 600;
            margin-top: 6px; margin-bottom: 2px; cursor: pointer;
            background: none; border: none; padding: 4px 0; width: 100%;
          }
          .mobile-subsub {
            padding-left: 12px; display: flex; flex-direction: column; gap: 2px;
          }
          .mobile-link {
            color: white; text-decoration: none; font-size: 16px;
            padding: 8px 0; display: block; text-align: left;
            background: none; border: none; width: 100%; cursor: pointer;
          }
          .mobile-plus { color: #ffd966; font-weight: 600; }
        }
      `}} />

      <div className="header-inner">
        <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(true)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
          <Menu size={26} />
        </button>

        <Link href="/" className="brand-logo">
          <span className="brand-text">
            Без<span style={{ color: "#ffffff" }}></span>
            <span style={{ color: "#ff8b35" }}>!!!</span>
            <span style={{ color: "#ffffff" }}>Посредников22</span>
          </span>
        </Link>

        <nav className="desktop-nav">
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          <button className="desktop-nav" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><Bell size={20} /></button>

          {user ? (
            <>
              <div className="desktop-nav" style={{ alignItems: 'center', gap: '12px' }}>
                <Link href="/dashboard" style={{ color: '#3883e9', backgroundColor: 'white', padding: '6px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>Кабинет</Link>
                <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '14px' }}>Выйти</button>
              </div>
              <Link href="/dashboard" className="mobile-cabinet-btn"><User size={13} /> Кабинет</Link>
            </>
          ) : (
            <>
              <Link href="/login" className="desktop-nav" style={{ color: '#3883e9', backgroundColor: 'white', padding: '6px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}><User size={16} /> Вход</Link>
              <Link href="/login" className="mobile-cabinet-btn login"><User size={13} /> Вход</Link>
            </>
          )}
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <button className="drawer-close" onClick={() => setIsMobileMenuOpen(false)}>
              <X size={24} />
            </button>

            {!user && (
              <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="mobile-top-login">
                Вход и регистрация
              </Link>
            )}

            {/* ОБЪЯВЛЕНИЯ */}
            <button className="mobile-section-title" onClick={() => toggleMain('listings')}>
              <span>Объявления</span>
              {openMain.listings ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {openMain.listings && (
              <div className="mobile-submenu">
                <button className="mobile-sublabel" onClick={() => toggleRent('long')}>
                  <span>Долгосрочная аренда</span>
                  {openRent.long ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openRent.long && (
                  <div className="mobile-subsub">
                    <Link href="/?cat=rent" onClick={() => setIsMobileMenuOpen(false)}>Все квартиры</Link>
                    <Link href="/?cat=rent&type=студия" onClick={() => setIsMobileMenuOpen(false)}>Студии</Link>
                    <Link href="/?cat=rent&type=1-комнатная" onClick={() => setIsMobileMenuOpen(false)}>1-комнатные</Link>
                    <Link href="/?cat=rent&type=2-комнатная" onClick={() => setIsMobileMenuOpen(false)}>2-комнатные</Link>
                    <Link href="/?cat=rent&type=3-комнатная" onClick={() => setIsMobileMenuOpen(false)}>3-комнатные</Link>
                    <Link href="/?cat=rent&type=дом" onClick={() => setIsMobileMenuOpen(false)}>Дома</Link>
                  </div>
                )}

                <button className="mobile-sublabel" onClick={() => toggleRent('daily')}>
                  <span>Посуточная аренда</span>
                  {openRent.daily ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openRent.daily && (
                  <div className="mobile-subsub">
                    <Link href="/?cat=daily" onClick={() => setIsMobileMenuOpen(false)}>Все посуточно</Link>
                    <Link href="/?cat=daily&type=студия" onClick={() => setIsMobileMenuOpen(false)}>Студии</Link>
                    <Link href="/?cat=daily&type=1-комнатная" onClick={() => setIsMobileMenuOpen(false)}>1-комнатные</Link>
                    <Link href="/?cat=daily&type=2-комнатная" onClick={() => setIsMobileMenuOpen(false)}>2-комнатные</Link>
                  </div>
                )}

                <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)}>Сниму</Link>
                <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)}>Подать</Link>
              </div>
            )}

            {/* ЛИЧНЫЙ КАБИНЕТ */}
            <button className="mobile-section-title" onClick={() => toggleMain('cabinet')}>
              <span>Личный кабинет</span>
              {openMain.cabinet ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {openMain.cabinet && (
              <div className="mobile-submenu">
                {user ? (
                  <>
                    <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)}>Личный кабинет</Link>
                    <button onClick={handleLogout}>Выйти из аккаунта</button>
                  </>
                ) : (
                  <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>Вход/Регистрация</Link>
                )}
                <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-plus">
                  + Подать объявление бесплатно
                </Link>
              </div>
            )}

            {/* О САЙТЕ */}
            <button className="mobile-section-title" onClick={() => toggleMain('about')}>
              <span>О сайте</span>
              {openMain.about ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {openMain.about && (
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
          </div>
        </div>
      )}
    </header>
  );
}