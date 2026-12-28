"use client";
import { useEffect, useState, Suspense, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReviewsWidget from "@/components/ReviewsWidget";
import SocialBlock from "@/components/SocialBlock";
import { auth, db } from "@/lib/firebase";
import { collection, getDocs, doc, getDoc, updateDoc, arrayUnion, arrayRemove, deleteDoc } from "firebase/firestore";
import { Phone, Heart, List, ArrowDownUp, Check, Map as MapIcon, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const DISTRICTS = ["Центральный", "Октябрьский", "Железнодорожный", "Индустриальный", "Пригород"];

function formatDate(v: any) {
  if (!v) return "";
  const d = v.seconds ? new Date(v.seconds * 1000) : new Date(v);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yest = new Date(now); yest.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yest.toDateString();
  const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Сегодня в ${time}`;
  if (isYesterday) return `Вчера в ${time}`;
  return d.toLocaleDateString("ru-RU") + " " + time;
}

function HomeContent() {
  const [listings, setListings] = useState<any[]>([]);
  const [filteredListings, setFilteredListings] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [userFavorites, setUserFavorites] = useState<string[]>([]);

  const [sortBy, setSortBy] = useState("recommended");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [filterRooms, setFilterRooms] = useState<string[]>([]);
  const [filterDistricts, setFilterDistricts] = useState<string[]>([]);
  const [filterFurniture, setFilterFurniture] = useState(false);
  const [filterNoFurniture, setFilterNoFurniture] = useState(false);
  const [filterDeposit, setFilterDeposit] = useState(false);
  const [filterNoDeposit, setFilterNoDeposit] = useState(false);
  const [filterUtilities, setFilterUtilities] = useState(false);
  const [filterNoUtilities, setFilterNoUtilities] = useState(false);

  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const sortRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const catParam = searchParams.get("cat") || "rent";
  const typeParam = searchParams.get("type");

  useEffect(() => {
    setMinPrice(""); setMaxPrice("");
    setFilterRooms([]); setFilterDistricts([]);
    setFilterFurniture(false); setFilterNoFurniture(false);
    setFilterDeposit(false); setFilterNoDeposit(false);
    setFilterUtilities(false); setFilterNoUtilities(false);
    setCurrentPage(1);
  }, [catParam]);

  useEffect(() => {
    if (typeParam) setFilterRooms([typeParam]);
    else setFilterRooms([]);
    setCurrentPage(1);
  }, [typeParam]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (u) => {
      setUser(u);
      if (u) {
        const userDoc = await getDoc(doc(db, "users", u.uid));
        if (userDoc.exists()) setUserFavorites(userDoc.data().favorites || []);
      }
    });
    fetchListings();
    return () => unsubscribe();
  }, [catParam]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) setIsSortOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getTime = (v: any) => {
    if (!v) return 0;
    if (v.seconds) return v.seconds * 1000;
    const t = new Date(v).getTime();
    return isNaN(t) ? 0 : t;
  };

  useEffect(() => {
    let result = [...listings];
    if (sortBy === "cheap") result.sort((a, b) => a.price - b.price);
    if (sortBy === "expensive") result.sort((a, b) => b.price - a.price);
    if (sortBy === "new") result.sort((a, b) => getTime(b.createdAt) - getTime(a.createdAt));
    if (sortBy === "old") result.sort((a, b) => getTime(a.createdAt) - getTime(b.createdAt));

    if (minPrice) result = result.filter(l => l.price >= Number(minPrice));
    if (maxPrice) result = result.filter(l => l.price <= Number(maxPrice));
    if (filterRooms.length > 0) result = result.filter(l => filterRooms.includes(l.roomsType));
    if (filterDistricts.length > 0) result = result.filter(l => filterDistricts.includes(l.district));
    if (filterFurniture) result = result.filter(l => l.furniture === "С мебелью");
    if (filterNoFurniture) result = result.filter(l => l.furniture === "Без мебели");
    if (filterDeposit) result = result.filter(l => l.deposit === "Нужен");
    if (filterNoDeposit) result = result.filter(l => l.deposit === "Не требуется");
    if (filterUtilities) result = result.filter(l => l.utilities === "Включены");
    if (filterNoUtilities) result = result.filter(l => l.utilities === "Не включены");

    setFilteredListings(result);
    setCurrentPage(1);
  }, [listings, sortBy, minPrice, maxPrice, filterRooms, filterDistricts, filterFurniture, filterNoFurniture, filterDeposit, filterNoDeposit, filterUtilities, filterNoUtilities]);

  const fetchListings = async () => {
    const querySnapshot = await getDocs(collection(db, "listings"));
    const allListings = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
    const now = new Date().getTime();
    const validListings: any[] = [];

    for (const item of allListings) {
      let isExpired = false;
      if (item.expiresAt) {
        const expiresTime = item.expiresAt.seconds ? item.expiresAt.seconds * 1000 : new Date(item.expiresAt).getTime();
        if (now > expiresTime) {
          isExpired = true;
          await deleteDoc(doc(db, "listings", item.id));
        }
      }
      if (!isExpired) validListings.push(item);
    }

    let baseListings = validListings.filter((l: any) => l.status === "active" || l.status === "archived");

    const normalize = (v: any) => String(v ?? "").trim().toLowerCase();
    if (catParam === "daily") {
      baseListings = baseListings.filter((l: any) => {
        const c = normalize(l.category);
        return c === "посуточно" || c === "daily" || c === "посуточная";
      });
    } else {
      baseListings = baseListings.filter((l: any) => {
        const c = normalize(l.category);
        return c === "аренда" || c === "rent" || c === "долгосрочная" || c === "";
      });
    }
    setListings(baseListings);
  };

  const toggleFavorite = async (e: React.MouseEvent, listingId: string) => {
    e.preventDefault();
    if (!user) return alert("Войдите, чтобы добавить в избранное!");
    const userRef = doc(db, "users", user.uid);
    const isFav = userFavorites.includes(listingId);
    if (isFav) {
      await updateDoc(userRef, { favorites: arrayRemove(listingId) });
      setUserFavorites(userFavorites.filter(id => id !== listingId));
    } else {
      await updateDoc(userRef, { favorites: arrayUnion(listingId) });
      setUserFavorites([...userFavorites, listingId]);
    }
  };

  const handleShowContacts = async (e: React.MouseEvent, sellerPhone: string, category: string, status: string) => {
    e.preventDefault();
    if (status === "archived") return alert("Это объявление находится в архиве. Контакты недоступны.");
    if (!user) { alert("Чтобы увидеть контакты, зарегистрируйтесь!"); router.push("/login"); return; }

    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);
    if (!userDoc.exists()) return;
    const userData = userDoc.data();

    if (category === "аренда" && !userData.isPaid) {
      alert("Для просмотра контактов долгосрочной аренды необходимо оплатить услугу.");
      router.push("/early-access");
      return;
    }

    if (userData.isBlocked === true) return alert("Ваш аккаунт заблокирован!");

    const now = new Date().getTime();
    const views = userData.contactViews || [];
    const last10Min = views.filter((t: number) => now - t < 10 * 60 * 1000);
    if (last10Min.length >= 10) {
      await updateDoc(userRef, { isBlocked: true });
      return alert("Вы открыли более 10 контактов за 10 минут. Аккаунт заблокирован!");
    }

    const last21Days = views.filter((t: number) => now - t < 21 * 24 * 60 * 60 * 1000);
    if (last21Days.length >= 25) {
      await updateDoc(userRef, { isBlocked: true });
      return alert("Вы открыли более 25 контактов за 21 день. Аккаунт заблокирован!");
    }

    await updateDoc(userRef, { contactViews: arrayUnion(now) });
    alert(`Телефон владельца: ${sellerPhone}`);
  };

  const handleRoomCheckbox = (room: string) => {
    if (filterRooms.includes(room)) setFilterRooms(filterRooms.filter(r => r !== room));
    else setFilterRooms([...filterRooms, room]);
  };

  const handleDistrictCheckbox = (d: string) => {
    if (filterDistricts.includes(d)) setFilterDistricts(filterDistricts.filter(x => x !== d));
    else setFilterDistricts([...filterDistricts, d]);
  };

  const sortLabels: any = {
    recommended: "Рекомендуемые",
    cheap: "Дешевле",
    expensive: "Дороже",
    new: "Сначала новые",
    old: "Сначала старые",
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentListings = filteredListings.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredListings.length / itemsPerPage);

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <style dangerouslySetInnerHTML={{__html: `
        .main-layout { display: flex; gap: 20px; max-width: 1200px; margin: 0 auto; padding: 20px; flex: 1; width: 100%; }
        .content-area { flex: 1; min-width: 0; }
        .sidebar-area { width: 320px; flex-shrink: 0; }
        .checkbox-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; color: #333; margin-bottom: 8px; }
        .checkbox-label input { accent-color: #3883e9; width: 18px; height: 18px; }

        .description-text { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; position: relative; }
        .description-text.expanded { display: block; -webkit-line-clamp: unset; }

        .pagination { display: flex; justify-content: center; gap: 5px; margin-top: 30px; margin-bottom: 40px; }
        .page-btn { padding: 8px 14px; border: 1px solid #e7e9ed; background: white; cursor: pointer; border-radius: 6px; color: #e67e22; font-weight: bold; }
        .page-btn.active { background: #e67e22; color: white; border-color: #e67e22; }
        .page-btn:hover:not(.active) { background: #fdf2e9; }

        .filters-toggle-btn { display: none; }

        @media (max-width: 850px) {
          .main-layout { flex-direction: column; padding: 15px; }
          .sidebar-area { width: 100%; order: -1; }
          .card-images img { width: 100px !important; height: 80px !important; }
          .card-actions { flex-direction: column; }
          .card-actions button { width: 100% !important; }
          .desktop-only-widgets { display: none !important; }

          .filters-toggle-btn {
            display: flex; align-items: center; justify-content: center; gap: 8px;
            width: 100%; height: 44px; background: white;
            border: 1px solid #e7e9ed; border-radius: 8px; color: #202b38;
            font-size: 15px; font-weight: 500; cursor: pointer;
            margin-bottom: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.05);
          }

          .filters-panel { display: none; }
          .filters-panel.open { display: block; }
        }
      `}} />

      <main className="main-layout">
        <div className="content-area">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '10px' }}>
            <h2 style={{ fontSize: '22px', color: '#202b38', margin: 0 }}>
              {catParam === 'daily' ? "Аренда посуточно" : (typeParam ? `${typeParam.charAt(0).toUpperCase() + typeParam.slice(1)}` : "Аренда квартир")}
            </h2>
            <div ref={sortRef} style={{ position: 'relative', cursor: 'pointer', color: '#2874dc', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div onClick={() => setIsSortOpen(!isSortOpen)} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <ArrowDownUp size={16} /> Сортировка: {sortLabels[sortBy]}
              </div>
              {isSortOpen && (
                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '10px', background: 'white', borderRadius: '12px', boxShadow: '0 5px 20px rgba(0,0,0,0.15)', padding: '10px 0', zIndex: 50, minWidth: '220px' }}>
                  {Object.keys(sortLabels).map((key) => (
                    <div key={key} onClick={() => { setSortBy(key); setIsSortOpen(false); }} style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', color: sortBy === key ? '#3883e9' : '#333', background: sortBy === key ? '#f0f7ff' : 'white' }}>
                      {sortBy === key ? <Check size={18} /> : <div style={{ width: 18 }}></div>} {sortLabels[key]}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <Link href="/?cat=rent" style={{ flex: 1, textAlign: 'center', padding: '10px', background: catParam !== 'daily' ? '#65bd0c' : 'white', color: catParam !== 'daily' ? 'white' : '#333', borderRadius: '8px', textDecoration: 'none', fontWeight: 500 }}>Аренда</Link>
            <Link href="/?cat=daily" style={{ flex: 1, textAlign: 'center', padding: '10px', background: catParam === 'daily' ? '#65bd0c' : 'white', color: catParam === 'daily' ? 'white' : '#333', borderRadius: '8px', textDecoration: 'none', fontWeight: 500 }}>Посуточно</Link>
          </div>

          <div style={{ display: 'flex', marginBottom: '20px', border: '1px solid #65bd0c', borderRadius: '8px', overflow: 'hidden', width: 'fit-content' }}>
            <button onClick={() => {}} style={{ padding: '8px 16px', background: '#65bd0c', color: 'white', border: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <List size={16} /> Список
            </button>
            <Link href="/map" style={{ padding: '8px 16px', background: 'white', color: '#333', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <MapIcon size={16} /> Карта
            </Link>
          </div>

          <div key={catParam} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {filteredListings.length === 0 ? (
              <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>Ничего не найдено</div>
            ) : (
              currentListings.map((item) => (
                <ListingCard
                  key={item.id}
                  item={item}
                  userFavorites={userFavorites}
                  toggleFavorite={toggleFavorite}
                  handleShowContacts={handleShowContacts}
                />
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
              <button className="page-btn" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button key={page} className={`page-btn ${currentPage === page ? 'active' : ''}`} onClick={() => setCurrentPage(page)}>{page}</button>
              ))}
              <button className="page-btn" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}>›</button>
              <button className="page-btn" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>»</button>
            </div>
          )}
        </div>

        <div className="sidebar-area">
          <div className="desktop-only-widgets">
            <ReviewsWidget />
          </div>

          <button
            className="filters-toggle-btn"
            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
          >
            <SlidersHorizontal size={18} />
            {isFiltersOpen ? "Скрыть фильтры" : "Фильтры"}
          </button>

          <div className={`filters-panel ${isFiltersOpen ? 'open' : ''}`} style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '15px' }}>
            <h2 style={{ margin: '0 0 20px 0', fontSize: '20px', color: '#202b38' }}>Поиск</h2>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Цена за месяц (руб.)</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="number" placeholder="от" value={minPrice} onChange={e => setMinPrice(e.target.value)} style={{ width: '50%', padding: '10px', border: '1px solid #e7e9ed', borderRadius: '8px' }} />
                <input type="number" placeholder="до" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} style={{ width: '50%', padding: '10px', border: '1px solid #e7e9ed', borderRadius: '8px' }} />
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Количество комнат</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {['студия', 'комната', '1-комнатная', '2-комнатная', '3-комнатная', '4-комнатная', 'подселение'].map(room => (
                  <label key={room} className="checkbox-label">
                    <input type="checkbox" checked={filterRooms.includes(room)} onChange={() => handleRoomCheckbox(room)} />
                    {room.charAt(0).toUpperCase() + room.slice(1)}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Район</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {DISTRICTS.map(d => (
                  <label key={d} className="checkbox-label">
                    <input type="checkbox" checked={filterDistricts.includes(d)} onChange={() => handleDistrictCheckbox(d)} />
                    {d}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Дополнительно</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterFurniture} onChange={(e) => setFilterFurniture(e.target.checked)} /> С мебелью</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterNoFurniture} onChange={(e) => setFilterNoFurniture(e.target.checked)} /> Без мебели</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterUtilities} onChange={(e) => setFilterUtilities(e.target.checked)} /> Включены ЖКХ</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterNoUtilities} onChange={(e) => setFilterNoUtilities(e.target.checked)} /> Без ЖКХ</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterDeposit} onChange={(e) => setFilterDeposit(e.target.checked)} /> С залогом</label>
              <label className="checkbox-label"><input type="checkbox" checked={filterNoDeposit} onChange={(e) => setFilterNoDeposit(e.target.checked)} /> Без залога</label>
            </div>
            <Link href="/dashboard?tab=add" style={{ display: 'block', textAlign: 'center', background: '#ff9f43', color: 'white', padding: '14px', borderRadius: '8px', textDecoration: 'none', fontWeight: 500, marginBottom: '10px' }}>Подать объявление</Link>
            <Link href="/early-access" style={{ display: 'block', textAlign: 'center', background: 'white', border: '1px solid #3883e9', color: '#3883e9', padding: '14px', borderRadius: '8px', textDecoration: 'none', fontWeight: 500 }}>Платные услуги</Link>
          </div>

          <div className="desktop-only-widgets">
            <SocialBlock />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function ListingCard({ item, userFavorites, toggleFavorite, handleShowContacts }: any) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div style={{ background: 'white', borderRadius: '12px', padding: '15px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', opacity: item.status === 'archived' ? 0.8 : 1 }}>
      <Link href={`/listing/${item.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: '#202b38', flex: '1 1 100%', wordBreak: 'break-word' }}>
            {item.title}
            {item.status === 'archived' && (
              <span style={{ fontSize: '12px', background: '#e0e0e0', color: '#666', padding: '2px 8px', borderRadius: '4px', marginLeft: '10px', verticalAlign: 'middle' }}>В архиве</span>
            )}
          </h3>
          <div style={{ background: '#ffdc61', padding: '4px 10px', borderRadius: '8px', fontWeight: 'bold' }}>{item.price} ₽</div>
        </div>

        {item.createdAt && (
          <p style={{ color: '#9ca3af', fontSize: '12px', margin: '0 0 6px 0' }}>
            {formatDate(item.createdAt)}
          </p>
        )}

        <p style={{ color: '#788391', fontSize: '14px', margin: '0 0 15px 0' }}>{item.address} • {item.district} р-н • {item.area} м²</p>

        <div className="card-images" style={{ display: 'flex', gap: '10px', marginBottom: '15px', overflowX: 'auto', paddingBottom: '5px' }}>
          {item.images?.map((img: string, idx: number) => (
            <img key={idx} src={img} alt="" style={{ width: '150px', height: '100px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
          ))}
        </div>

        <div className={`description-text ${isExpanded ? 'expanded' : ''}`} style={{ color: '#4c5967', fontSize: '14px', lineHeight: 1.5, margin: 0, wordBreak: 'break-word' }}>
          {item.description}
        </div>
        <button onClick={(e) => { e.preventDefault(); setIsExpanded(!isExpanded); }} style={{ background: 'none', border: 'none', padding: 0, marginTop: '8px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
          {isExpanded ? 'скрыть' : 'показать полностью'}
          <span style={{ fontSize: '10px', transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
        </button>
      </Link>

      <div style={{ display: 'flex', gap: '10px', marginTop: '15px', flexWrap: 'wrap' }}>
        <div style={{ fontSize: '13px', color: '#555', background: '#f0f0f0', padding: '5px 10px', borderRadius: '6px' }}>{item.furniture}</div>
        <div style={{ fontSize: '13px', color: '#555', background: '#f0f0f0', padding: '5px 10px', borderRadius: '6px' }}>Залог: {item.deposit}</div>
        <div style={{ fontSize: '13px', color: '#555', background: '#f0f0f0', padding: '5px 10px', borderRadius: '6px' }}>ЖКХ: {item.utilities}</div>
      </div>

      <div className="card-actions" style={{ display: 'flex', gap: '10px', marginTop: '15px', borderTop: '1px solid #e7e9ed', paddingTop: '15px' }}>
        <button onClick={(e) => handleShowContacts(e, item.contactPhone || "+7 (960) 940-00-96", item.category, item.status)} style={{ flex: 1, background: item.status === 'archived' ? '#a0aec0' : '#3883e9', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', fontSize: '15px', fontWeight: 500, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
          <Phone size={18} /> Показать контакты
        </button>
        <button onClick={(e) => toggleFavorite(e, item.id)} style={{ minWidth: '50px', background: 'none', border: '1px solid #e7e9ed', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px' }}>
          <Heart size={22} fill={userFavorites.includes(item.id) ? "#ee6d70" : "none"} color={userFavorites.includes(item.id) ? "#ee6d70" : "#6f7882"} />
        </button>
      </div>
      <div style={{ marginTop: '10px', textAlign: 'right' }}>
        <button
          onClick={async (e) => {
            e.preventDefault();
            if (!auth.currentUser) return alert("Войдите, чтобы пожаловаться");
            const reason = prompt("Причина жалобы (например: мошенничество, неверные данные, спам):");
            if (!reason) return;
            const { addDoc, collection } = await import("firebase/firestore");
            await addDoc(collection(db, "reports"), {
              listingId: item.id,
              listingTitle: item.title || "",
              listingUserId: item.userId || "",
              userId: auth.currentUser.uid,
              reason,
              status: "new",
              createdAt: new Date(),
            });
            alert("Жалоба отправлена. Спасибо!");
          }}
          style={{ background: "none", border: "none", color: "#c62828", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}
        >
          Пожаловаться
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  return <Suspense fallback={<div style={{ padding: '50px', textAlign: 'center' }}>Загрузка...</div>}><HomeContent /></Suspense>;
}