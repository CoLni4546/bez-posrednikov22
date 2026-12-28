"use client";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { Bell, User, Menu, X, ChevronDown, ChevronUp } from "lucide-react";

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (u) => {
      setUser(u);
      if (u) {
        try {
          const { getDocs, query, collection, where, orderBy, limit } = await import("firebase/firestore");
          const { db } = await import("@/lib/firebase");
          const q = query(
            collection(db, "notifications"),
            where("userId", "==", u.uid),
            orderBy("createdAt", "desc"),
            limit(20)
          );
          const snap = await getDocs(q);
          setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (e) {
          console.error("Ошибка загрузки уведомлений:", e);
        }
      } else {
        setNotifications([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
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

  const unreadCount = notifications.filter(n => !n.read).length;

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

        .notif-dropdown {
          position: absolute; right: 0; top: 100%; margin-top: 10px;
          background: white; border-radius: 12px; min-width: 320px; max-width: 360px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2); z-index: 1000;
          max-height: 400px; overflow-y: auto; padding: 10px 0;
        }
        .notif-item {
          padding: 10px 15px; cursor: pointer; border-bottom: 1px solid #e7e9ed;
        }
        .notif-item:hover { background: #f8f9fa; }
        .notif-badge {
          position: absolute; top: -4px; right: -6px;
          background: #ff8d34; color: white; font-size: 10px; font-weight: 700;
          border-radius: 10px; padding: 1px 5px;
        }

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
          {user && (
            <div ref={notifRef} className="desktop-nav" style={{ position: 'relative' }}>
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', position: 'relative' }}
              >
                <Bell size={20} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {isNotifOpen && (
                <div className="notif-dropdown">
                  {notifications.length === 0 ? (
                    <p style={{ padding: '10px 15px', color: '#788391', fontSize: 13 }}>Уведомлений нет</p>
                  ) : notifications.map(n => (
                    <div
                      key={n.id}
                      className="notif-item"
                      style={{ background: n.read ? 'white' : '#f0f7ff' }}
                      onClick={async () => {
                        const { doc, updateDoc } = await import("firebase/firestore");
                        const { db } = await import("@/lib/firebase");
                        if (!n.read) {
                          await updateDoc(doc(db, "notifications", n.id), { read: true });
                          setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x));
                        }
                        if (n.link) router.push(n.link);
                        setIsNotifOpen(false);
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#202b38' }}>{n.title}</div>
                      <div style={{ fontSize: 13, color: '#4c5967' }}>{n.text}</div>
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                        {n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleString() : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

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

            <div className="mobile-group">
              <div className="mobile-group-title">Объявления</div>
              <Link href="/?cat=rent" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Все квартиры</Link>
              <Link href="/?cat=rent&type=студия" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Студии</Link>
              <Link href="/?cat=rent&type=1-комнатная" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">1-комнатные</Link>
              <Link href="/?cat=rent&type=2-комнатная" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">2-комнатные</Link>
              <Link href="/?cat=rent&type=3-комнатная" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">3-комнатные</Link>
              <Link href="/?cat=rent&type=дом" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Дома</Link>
              <Link href="/?cat=daily" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Посуточно</Link>
              <Link href="/dashboard?tab=add" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold', color: '#ffd966' }}>Подать бесплатно</Link>
            </div>

            <div className="mobile-group">
              <div className="mobile-group-title">Личный кабинет</div>
              {user ? (
                <>
                  <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold' }}>Личный кабинет</Link>
                  <button onClick={handleLogout} className="mobile-link" style={{ background: 'rgba(255,255,255,0.1)', textAlign: 'left', borderRadius: 6, padding: '8px 10px' }}>Выйти из аккаунта</button>
                </>
              ) : (
                <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold' }}>Вход/Регистрация</Link>
              )}
            </div>

            <div className="mobile-group">
              <div className="mobile-group-title">О сайте</div>
              <Link href="/about" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">О проекте</Link>
              <Link href="/reviews" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Отзывы</Link>
              <Link href="/contacts" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Контакты</Link>
              <Link href="/early-access" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Ранний доступ</Link>
              <Link href="/rules" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Правила</Link>
              <Link href="/contracts" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link">Образцы договоров</Link>
            </div>

            <Link href="/social" onClick={() => setIsMobileMenuOpen(false)} className="mobile-link" style={{ fontWeight: 'bold' }}>
              Соцсети
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}