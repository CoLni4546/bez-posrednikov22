"use client";
import { useEffect, useState, Suspense } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, collection, addDoc, setDoc, query, where, getDocs, deleteDoc, writeBatch } from "firebase/firestore";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Link from "next/link";
import { Trash2, UploadCloud, Archive, RotateCcw, UserX, Pencil, CheckSquare, Phone, CreditCard, Clock, Eye } from "lucide-react";

function wm(url: string) {
  if (!url || !url.includes("res.cloudinary.com")) return url;
  return url.replace(
    "/upload/",
    "/upload/l_text:Roboto_20_bold:bezposrednikov22,co_rgb:ffffff,o_70,g_south_east,x_10,y_10/"
  );
}

function formatPhonePretty(raw: string) {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 11 && (d.startsWith("7") || d.startsWith("8"))) {
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }
  if (d.length === 10 && d.startsWith("9")) {
    return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
  }
  return raw || "";
}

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

function DashboardContent() {
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [favoriteNotes, setFavoriteNotes] = useState<Record<string, string>>({});

  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "my");

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived" | "pending">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [category, setCategory] = useState("аренда");
  const [roomsType, setRoomsType] = useState("1-комнатная");
  const [district, setDistrict] = useState("Центральный");
  const [area, setArea] = useState("");
  const [floor, setFloor] = useState("");
  const [totalFloors, setTotalFloors] = useState("");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState("");
  const [desc, setDesc] = useState("");
  const [deposit, setDeposit] = useState("Не требуется");
  const [depositAmount, setDepositAmount] = useState("");
  const [utilities, setUtilities] = useState("Не включены");
  const [utilitiesAmount, setUtilitiesAmount] = useState("");
  const [furniture, setFurniture] = useState("Без мебели");
  const [whoRents, setWhoRents] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  const CLOUDINARY_CLOUD_NAME = "g2ww4wuu";
  const CLOUDINARY_UPLOAD_PRESET = "rental_unsigned";

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (!currentUser) return router.push("/login");
      setUser(currentUser);

      const docRef = doc(db, "users", currentUser.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserData(data);
        setFavoriteNotes(data.favoriteNotes || {});
        if (data.favorites && data.favorites.length > 0) {
          const favQuery = query(collection(db, "listings"), where("__name__", "in", data.favorites.slice(0, 10)));
          const favSnapshot = await getDocs(favQuery);
          setFavorites(favSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } else {
        await setDoc(docRef, { favorites: [], contactViews: [], isPaid: false, createdAt: new Date() });
      }

      await loadMyListings(currentUser.uid);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const loadMyListings = async (uid: string) => {
    const q = query(collection(db, "listings"), where("userId", "==", uid));
    const querySnapshot = await getDocs(q);
    const now = new Date().getTime();
    const activeListings: any[] = [];

    for (const docItem of querySnapshot.docs) {
      const data = docItem.data();
      let isExpired = false;
      if (data.expiresAt) {
        const expiresTime = data.expiresAt.seconds ? data.expiresAt.seconds * 1000 : new Date(data.expiresAt).getTime();
        if (now > expiresTime) {
          isExpired = true;
          await deleteDoc(doc(db, "listings", docItem.id));
        }
      }
      if (!isExpired) activeListings.push({ id: docItem.id, ...data });
    }
    setMyListings(activeListings);
  };

  const getCoords = async (address: string) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ", Барнаул")}`);
      const data = await res.json();
      if (data && data.length > 0) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    } catch (e) { console.error("Ошибка геокодирования", e); }
    return { lat: 53.348, lng: 83.779 };
  };

  const uploadImages = async (): Promise<string[]> => {
    const imageUrls: string[] = [...existingImages];
    for (const file of imageFiles) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (data.secure_url) imageUrls.push(data.secure_url);
    }
    return imageUrls;
  };

  const resetForm = () => {
    setContactName(""); setContactPhone(""); setCategory("аренда"); setRoomsType("1-комнатная");
    setDistrict("Центральный"); setArea(""); setFloor(""); setTotalFloors(""); setPrice("");
    setAddress(""); setDesc(""); setDeposit("Не требуется"); setDepositAmount("");
    setUtilities("Не включены"); setUtilitiesAmount(""); setFurniture("Без мебели");
    setWhoRents(""); setImageFiles([]); setExistingImages([]); setEditingId(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (category === "посуточно" && !editingId) {
      alert("Для публикации объявления в разделе «Посуточно» необходимо оплатить услугу (499 руб. на 3 недели).");
      router.push("/early-access");
      return;
    }

    setUploading(true);
    try {
      let imageUrls = await uploadImages();
      if (imageUrls.length === 0) {
        imageUrls = ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500&q=80"];
      }
      const coords = await getCoords(address);
      const autoTitle = `${roomsType} • ${area} м² • ${district} район`;

      if (editingId) {
        await updateDoc(doc(db, "listings", editingId), {
          contactName, contactPhone, category, roomsType, district, area: Number(area),
          floor: floor ? Number(floor) : null, totalFloors: totalFloors ? Number(totalFloors) : null,
          deposit, depositAmount: depositAmount ? Number(depositAmount) : 0,
          utilities, utilitiesAmount: utilitiesAmount ? Number(utilitiesAmount) : 0,
          furniture, whoRents, price: Number(price), title: autoTitle, address, description: desc,
          images: imageUrls, imageUrl: imageUrls[0], lat: coords.lat, lng: coords.lng
        });
        alert("Объявление обновлено!");
      } else {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await addDoc(collection(db, "listings"), {
          userId: user.uid, contactName, contactPhone, category, roomsType, district, area: Number(area),
          floor: floor ? Number(floor) : null, totalFloors: totalFloors ? Number(totalFloors) : null,
          deposit, depositAmount: depositAmount ? Number(depositAmount) : 0,
          utilities, utilitiesAmount: utilitiesAmount ? Number(utilitiesAmount) : 0,
          furniture, whoRents, price: Number(price), title: autoTitle, address, description: desc,
          images: imageUrls, imageUrl: imageUrls[0], status: "pending", createdAt: new Date(),
          expiresAt: expiresAt, lat: coords.lat, lng: coords.lng
        });
        alert("Объявление отправлено на модерацию!");
      }

      resetForm();
      await loadMyListings(user.uid);
      setActiveTab("my");
    } catch (error: any) {
      alert("Ошибка загрузки: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (l: any) => {
    setEditingId(l.id);
    setContactName(l.contactName || "");
    setContactPhone(l.contactPhone || "");
    setCategory(l.category || "аренда");
    setRoomsType(l.roomsType || "1-комнатная");
    setDistrict(l.district || "Центральный");
    setArea(String(l.area || ""));
    setFloor(l.floor ? String(l.floor) : "");
    setTotalFloors(l.totalFloors ? String(l.totalFloors) : "");
    setPrice(String(l.price || ""));
    setAddress(l.address || "");
    setDesc(l.description || "");
    setDeposit(l.deposit || "Не требуется");
    setDepositAmount(l.depositAmount ? String(l.depositAmount) : "");
    setUtilities(l.utilities || "Не включены");
    setUtilitiesAmount(l.utilitiesAmount ? String(l.utilitiesAmount) : "");
    setFurniture(l.furniture || "Без мебели");
    setWhoRents(l.whoRents || "");
    setExistingImages(l.images || (l.imageUrl ? [l.imageUrl] : []));
    setImageFiles([]);
    setActiveTab("add");
  };

  const changeStatus = async (id: string, newStatus: string) => {
    await updateDoc(doc(db, "listings", id), { status: newStatus });
    if (user) await loadMyListings(user.uid);
  };

  const deleteMyListing = async (id: string) => {
    if (confirm("Вы уверены, что хотите навсегда удалить объявление?")) {
      await deleteDoc(doc(db, "listings", id));
      setMyListings(myListings.filter(l => l.id !== id));
      setSelectedIds(selectedIds.filter(x => x !== id));
    }
  };

  const bulkArchive = async () => {
    if (selectedIds.length === 0) return;
    const batch = writeBatch(db);
    selectedIds.forEach(id => batch.update(doc(db, "listings", id), { status: "archived" }));
    await batch.commit();
    setSelectedIds([]);
    if (user) await loadMyListings(user.uid);
  };

  const bulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Удалить выбранные объявления (${selectedIds.length})?`)) return;
    const batch = writeBatch(db);
    selectedIds.forEach(id => batch.delete(doc(db, "listings", id)));
    await batch.commit();
    setSelectedIds([]);
    if (user) await loadMyListings(user.uid);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const removeFavorite = async (id: string) => {
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    const newFavs = favorites.filter(f => f.id !== id).map(f => f.id);
    const newNotes = { ...favoriteNotes };
    delete newNotes[id];
    await updateDoc(userRef, { favorites: newFavs, favoriteNotes: newNotes });
    setFavorites(favorites.filter(f => f.id !== id));
    setFavoriteNotes(newNotes);
  };

  const saveFavoriteNote = async (id: string, note: string) => {
    if (!user) return;
    const newNotes = { ...favoriteNotes, [id]: note };
    setFavoriteNotes(newNotes);
    await updateDoc(doc(db, "users", user.uid), { favoriteNotes: newNotes });
  };

  const showFavoriteContacts = (l: any) => {
    alert(`Телефон владельца: ${l.contactPhone || "+7 (960) 940-00-96"}`);
  };

  const deleteAccount = async () => {
    if (confirm("ВНИМАНИЕ! Вы уверены, что хотите удалить аккаунт? Все ваши объявления будут удалены.")) {
      try {
        for (const l of myListings) await deleteDoc(doc(db, "listings", l.id));
        await deleteDoc(doc(db, "users", user.uid));
        await auth.signOut();
        router.push("/");
      } catch (e) { alert("Ошибка удаления аккаунта. Возможно, потребуется заново войти."); }
    }
  };

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка...</div>;

  const inputStyle = {
    width: '100%', padding: '12px', border: '1px solid #d1d5db', borderRadius: '8px',
    outline: 'none', fontSize: '15px', background: '#ffffff', boxSizing: 'border-box' as const, color: '#333'
  };

  const contactViews: number[] = userData?.contactViews || [];
  const last21Days = contactViews.filter(t => new Date().getTime() - t < 21 * 24 * 60 * 60 * 1000);
  const contactsLeft = Math.max(0, 25 - last21Days.length);

  const filteredMyListings = myListings
    .filter(l => statusFilter === "all" ? true : l.status === statusFilter)
    .filter(l => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (l.title || "").toLowerCase().includes(q) || (l.address || "").toLowerCase().includes(q);
    });

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { max-width: 1000px; margin: 0 auto; padding: 20px; }
        .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .form-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
        .listing-item { display: flex; gap: 15px; background: white; padding: 15px; border-radius: 12px; margin-bottom: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); align-items: center; }
        .listing-img { width: 120px; height: 90px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
        .status-card { display: flex; flex-wrap: wrap; gap: 15px; background: white; padding: 15px 20px; border-radius: 12px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); align-items: center; }
        .status-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; }
        .filter-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
        .filter-tab { padding: 7px 14px; border-radius: 8px; border: 1px solid #e7e9ed; background: white; cursor: pointer; font-size: 13px; }
        .filter-tab.active { background: #3883e9; color: white; border-color: #3883e9; }
        .bulk-bar { display: flex; align-items: center; gap: 10px; background: #fff7e6; border: 1px solid #ffd591; padding: 10px 15px; border-radius: 10px; margin-bottom: 12px; }
        .search-input { width: 100%; padding: 10px 12px; border: 1px solid #e0e4e9; border-radius: 8px; font-size: 14px; margin-bottom: 12px; }

        @media (max-width: 768px) {
          .dashboard-container { padding: 10px; }
          .form-grid-2, .form-grid-4 { grid-template-columns: 1fr; gap: 15px; }
          .tabs-container { flex-direction: column; }
          .tabs-container button { width: 100%; text-align: left; }
          .header-panel { flex-direction: column; align-items: flex-start !important; gap: 15px; }
          .listing-item { flex-direction: column; align-items: flex-start; }
          .listing-img { width: 100%; height: 160px; }
        }
      `}} />

      <main className="dashboard-container">
        <div className="header-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: 'white', padding: '20px', borderRadius: '12px' }}>
          <div>
            <h1 style={{ fontSize: '22px', margin: 0 }}>Личный кабинет</h1>
            <p style={{ margin: '5px 0 0 0', color: 'gray', fontSize: '14px', wordBreak: 'break-all' }}>
                      {formatPhonePretty(user?.email ? user.email.split("@")[0] : (userData?.phone || ""))}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Link href="/" style={{ background: '#e7e9ed', color: '#333', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontSize: '14px', fontWeight: 500 }}>На главную</Link>
            <button onClick={deleteAccount} style={{ background: '#ffebee', color: '#c62828', padding: '10px 20px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <UserX size={16} /> Удалить аккаунт
            </button>
          </div>
        </div>

        <div className="status-card">
          <div className="status-pill" style={{ background: userData?.isPaid ? '#e8f5e9' : '#ffebee', color: userData?.isPaid ? '#2e7d32' : '#c62828' }}>
            <CreditCard size={15} />
            {userData?.isPaid ? "Оплачено навсегда" : "Не оплачено"}
          </div>
          <div className="status-pill" style={{ background: contactsLeft > 5 ? '#f0f7ff' : '#fff3e0', color: contactsLeft > 5 ? '#2874dc' : '#ef6c00' }}>
            <Eye size={15} />
            Контакты: {last21Days.length} из 25 за 21 день
          </div>
          {!userData?.isPaid && (
            <Link href="/early-access" style={{ marginLeft: 'auto', background: '#ff9f43', color: 'white', padding: '8px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
              Оплатить 500₽
            </Link>
          )}
        </div>

        <div className="tabs-container" style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {[
            { id: 'my', label: 'Мои объявления' },
            { id: 'add', label: editingId ? 'Редактировать' : 'Подать объявление' },
            { id: 'fav', label: 'Избранное ♥' },
            { id: 'hist', label: 'История просмотров' },
          ].map(tab => (
            <button key={tab.id} onClick={() => { if (tab.id !== 'add') resetForm(); setActiveTab(tab.id); }} style={{
              padding: '12px 20px', borderRadius: 8, fontWeight: 500, border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? '#3883e9' : 'white',
              color: activeTab === tab.id ? 'white' : '#333', transition: 'all 0.2s', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
            }}>{tab.label}</button>
          ))}
        </div>

        {activeTab === "my" && (
          <div>
            <div className="filter-tabs">
              {[
                { id: "all", label: "Все" },
                { id: "active", label: "Активные" },
                { id: "archived", label: "В архиве" },
                { id: "pending", label: "На модерации" },
              ].map(f => (
                <button key={f.id} className={`filter-tab ${statusFilter === f.id ? 'active' : ''}`} onClick={() => setStatusFilter(f.id as any)}>{f.label}</button>
              ))}
            </div>
            <input className="search-input" placeholder="Поиск по названию или адресу..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />

            {selectedIds.length > 0 && (
              <div className="bulk-bar">
                <CheckSquare size={18} />
                <span style={{ fontSize: 14, fontWeight: 500 }}>Выбрано: {selectedIds.length}</span>
                <button onClick={bulkArchive} style={{ background: 'white', border: '1px solid #ccc', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Archive size={14} /> В архив
                </button>
                <button onClick={bulkDelete} style={{ background: '#ffebee', color: '#c62828', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Trash2 size={14} /> Удалить
                </button>
                <button onClick={() => setSelectedIds([])} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#788391', cursor: 'pointer', fontSize: 13 }}>Снять выбор</button>
              </div>
            )}

            {filteredMyListings.length === 0 ? (
              <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>
                <p style={{ color: 'gray', marginBottom: '20px' }}>Объявлений не найдено.</p>
                <button onClick={() => { resetForm(); setActiveTab("add"); }} style={{ background: '#3883e9', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', width: '100%', maxWidth: '200px' }}>Создать</button>
              </div>
            ) : (
              filteredMyListings.map(l => (
                <div key={l.id} className="listing-item" style={{ opacity: l.status === 'archived' ? 0.7 : 1 }}>
                  <input type="checkbox" checked={selectedIds.includes(l.id)} onChange={() => toggleSelect(l.id)} style={{ width: 18, height: 18, accentColor: '#3883e9', flexShrink: 0 }} />
                  <img src={wm(l.images?.[0] || l.imageUrl)} alt="" className="listing-img" />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: 16 }}>{l.title}</h3>
                    <p style={{ margin: 0, color: 'gray', fontSize: 13, marginBottom: '5px' }}>{l.address} • {l.price} ₽</p>
                    {l.createdAt && (
                      <p style={{ margin: '0 0 5px 0', fontSize: 12, color: 'gray' }}>
                        Опубликовано: {formatDate(l.createdAt)}
                      </p>
                    )}
                    {l.expiresAt && (
                      <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: 'gray' }}>
                        Истекает: {new Date(l.expiresAt.seconds * 1000).toLocaleDateString()}
                      </p>
                    )}
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'inline-block', background: l.status === 'active' ? '#e8f5e9' : (l.status === 'archived' ? '#e0e0e0' : '#fff3e0'), color: l.status === 'active' ? '#2e7d32' : (l.status === 'archived' ? '#666' : '#ef6c00'), padding: '5px 10px', borderRadius: 6, fontSize: 12, fontWeight: 'bold' }}>
                        {l.status === 'active' ? 'Активно' : (l.status === 'archived' ? 'В архиве' : 'На модерации')}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <button onClick={() => startEdit(l)} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #3883e9', color: '#3883e9', background: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Pencil size={14} /> Редактировать
                    </button>
                    {l.status === 'active' && (
                      <button onClick={() => changeStatus(l.id, 'archived')} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #ccc', background: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Archive size={14} /> В архив
                      </button>
                    )}
                    {l.status === 'archived' && (
                      <button onClick={() => changeStatus(l.id, 'active')} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #65bd0c', color: '#65bd0c', background: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <RotateCcw size={14} /> Вернуть
                      </button>
                    )}
                    <button onClick={() => deleteMyListing(l.id)} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #dc3545', color: '#dc3545', background: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Trash2 size={14} /> Удалить
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "fav" && (
          <div>
            {favorites.length === 0 ? (
              <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>У вас пока нет избранных объявлений.</div>
            ) : (
              favorites.map(l => (
                <div key={l.id} className="listing-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <div style={{ display: 'flex', gap: 15, alignItems: 'center' }}>
                    <img src={wm(l.images?.[0] || l.imageUrl)} alt="" className="listing-img" />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 5px 0', fontSize: 16 }}>{l.title}</h3>
                      <p style={{ margin: '0 0 5px 0', color: 'gray', fontSize: 13 }}>{l.address} • {l.district} р-н</p>
                      <div style={{ fontWeight: 'bold', fontSize: 15 }}>{l.price} ₽</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: 10, flexWrap: 'wrap' }}>
                    <button onClick={() => showFavoriteContacts(l)} style={{ background: '#3883e9', color: 'white', padding: '8px 15px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Phone size={15} /> Показать контакты
                    </button>
                    <Link href={`/listing/${l.id}`} style={{ background: '#e7e9ed', color: '#333', padding: '8px 15px', borderRadius: '6px', textDecoration: 'none', fontSize: '13px' }}>Открыть</Link>
                    <button onClick={() => removeFavorite(l.id)} style={{ background: '#ffebee', border: 'none', cursor: 'pointer', color: '#c62828', padding: '8px 15px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}>
                      <Trash2 size={16} /> Удалить
                    </button>
                  </div>
                  <input
                    placeholder="Заметка (например: позвонить в субботу, торг)"
                    value={favoriteNotes[l.id] || ""}
                    onChange={e => saveFavoriteNote(l.id, e.target.value)}
                    style={{ marginTop: 10, width: '100%', padding: '8px 12px', border: '1px solid #e0e4e9', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "hist" && (
          <div>
            {(!userData?.viewHistory || userData.viewHistory.length === 0) ? (
              <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>Вы ещё не открывали объявления.</div>
            ) : (
              userData.viewHistory.map((h: any) => (
                <div key={h.listingId + h.viewedAt} className="listing-item">
                  {h.image && <img src={wm(h.image)} alt="" className="listing-img" />}
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: 16 }}>{h.title}</h3>
                    <p style={{ margin: '0 0 5px 0', color: 'gray', fontSize: 13 }}>{h.address} • {h.price} ₽</p>
                    <p style={{ margin: 0, color: '#9ca3af', fontSize: 12 }}>Просмотрено: {new Date(h.viewedAt).toLocaleString()}</p>
                  </div>
                  <Link href={`/listing/${h.listingId}`} style={{ background: '#3883e9', color: 'white', padding: '8px 15px', borderRadius: '6px', textDecoration: 'none', fontSize: '13px' }}>Открыть</Link>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "add" && (
          <form onSubmit={handlePublish} style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', paddingBottom: '40px' }}>
            {editingId && (
              <div style={{ background: '#f0f7ff', color: '#2874dc', padding: '10px 15px', borderRadius: 8, marginBottom: 15, fontSize: 14 }}>
                Режим редактирования объявления. <button type="button" onClick={resetForm} style={{ background: 'none', border: 'none', color: '#c62828', cursor: 'pointer', textDecoration: 'underline', fontSize: 13 }}>Отменить</button>
              </div>
            )}
            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px', color: '#202b38' }}>Контактная информация</h2>
            <div className="form-grid-2" style={{ marginBottom: '30px' }}>
              <input required value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Ваше имя" style={inputStyle} />
              <input required value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="Телефон" style={inputStyle} />
            </div>

            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px', color: '#202b38' }}>Информация о недвижимости</h2>

            <div className="form-grid-2" style={{ marginBottom: '20px' }}>
              <div>
                <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
                  <option value="аренда">Аренда (долгосрочная)</option>
                  <option value="посуточно">Посуточно - 499 руб.</option>
                </select>
                {category === "посуточно" && !editingId && (
                  <p style={{ fontSize: '12px', color: '#e53935', marginTop: '5px' }}>Публикация посуточных объявлений платная.</p>
                )}
              </div>
              <select value={roomsType} onChange={e => setRoomsType(e.target.value)} style={inputStyle}>
                <option value="студия">Студия</option>
                <option value="комната">Комната</option>
                <option value="1-комнатная">1-комнатная</option>
                <option value="2-комнатная">2-комнатная</option>
                <option value="3-комнатная">3-комнатная</option>
                <option value="4-комнатная">4-комнатная</option>
                <option value="дом">Дом</option>
                <option value="подселение">Подселение</option>
              </select>
              <select value={district} onChange={e => setDistrict(e.target.value)} style={inputStyle}>
                <option value="Центральный">Центральный</option>
                <option value="Октябрьский">Октябрьский</option>
                <option value="Железнодорожный">Железнодорожный</option>
                <option value="Индустриальный">Индустриальный</option>
                <option value="Пригород">Пригород</option>
              </select>
            </div>

            <div className="form-grid-4" style={{ marginBottom: '20px' }}>
              <div>
                <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Площадь (м²)</label>
                <input required value={area} onChange={e => setArea(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Этаж</label>
                <input value={floor} onChange={e => setFloor(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Этажей в доме</label>
                <input value={totalFloors} onChange={e => setTotalFloors(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Цена (руб.)</label>
                <input required value={price} onChange={e => setPrice(e.target.value)} type="number" style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '25px' }}>
              <input required value={address} onChange={e => setAddress(e.target.value)} placeholder="Адрес (Улица, дом) пример: ул. Попова, 118" style={inputStyle} />
              <textarea required value={desc} onChange={e => setDesc(e.target.value)} placeholder="Описание (что есть в квартире, ремонт)" style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }} />
            </div>

            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px', color: '#202b38' }}>Условия</h2>

            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Залог</label>
              <div style={{ display: 'flex', gap: '20px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="radio" name="deposit" value="Не требуется" checked={deposit === "Не требуется"} onChange={(e) => setDeposit(e.target.value)} style={{ accentColor: '#3883e9', width: '18px', height: '18px' }} />
                  Не требуется
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="radio" name="deposit" value="Нужен" checked={deposit === "Нужен"} onChange={(e) => setDeposit(e.target.value)} style={{ accentColor: '#3883e9', width: '18px', height: '18px' }} />
                  Нужен
                </label>
              </div>
              {deposit === "Нужен" && (
                <input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} placeholder="Сумма залога (руб.)" style={{ ...inputStyle, marginTop: '10px' }} />
              )}
            </div>

            <div className="form-grid-2" style={{ marginBottom: '25px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Коммунальные услуги</label>
                <select value={utilities} onChange={e => setUtilities(e.target.value)} style={inputStyle}>
                  <option value="Не включены">Не включены</option>
                  <option value="Включены">Включены в стоимость</option>
                </select>
                {utilities === "Включены" && (
                  <input type="number" value={utilitiesAmount} onChange={e => setUtilitiesAmount(e.target.value)} placeholder="Сумма в месяц (руб.)" style={{ ...inputStyle, marginTop: '10px' }} />
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Мебель</label>
                <select value={furniture} onChange={e => setFurniture(e.target.value)} style={inputStyle}>
                  <option value="Без мебели">Без мебели</option>
                  <option value="С мебелью">С мебелью</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '5px' }}>
                Кто сдает <span style={{ color: '#e53935', fontSize: '12px', fontWeight: 'bold' }}>ВНИМАНИЕ!</span>
              </label>
              <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#e53935' }}>Без заполнения этого пункта объявление будет отклонено!</p>
              <input required value={whoRents} onChange={e => setWhoRents(e.target.value)} placeholder="Пример: Являюсь собственником, сдаю без комиссии" style={inputStyle} />
            </div>

            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Фотографии</label>
              {existingImages.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  {existingImages.map((img, idx) => (
                    <div key={idx} style={{ position: 'relative' }}>
                      <img src={wm(img)} alt="" style={{ width: 80, height: 60, objectFit: 'cover', borderRadius: 6 }} />
                      <button type="button" onClick={() => setExistingImages(existingImages.filter((_, i) => i !== idx))} style={{ position: 'absolute', top: -6, right: -6, background: '#c62828', color: 'white', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 12, lineHeight: 1 }}>×</button>
                    </div>
                  ))}
                </div>
              )}
              <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed #3883e9', borderRadius: '12px', padding: '20px', background: '#f0f7ff', cursor: 'pointer' }}>
                <UploadCloud size={32} color="#3883e9" style={{ marginBottom: '10px' }} />
                <span style={{ fontSize: '14px', color: '#3883e9', fontWeight: 500, textAlign: 'center' }}>Нажмите, чтобы выбрать фото</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={e => {
                    const files = Array.from(e.target.files || []);
                    setImageFiles(prev => [...prev, ...files]);
                    e.target.value = "";
                  }}
                  style={{ display: 'none' }}
                />
              </label>
              {imageFiles.length > 0 && (
                <>
                  <p style={{ fontSize: '14px', color: '#65bd0c', marginTop: '10px', fontWeight: 500 }}>Выбрано файлов: {imageFiles.length}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {imageFiles.map((f, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img src={URL.createObjectURL(f)} alt="" style={{ width: 80, height: 60, objectFit: 'cover', borderRadius: 6 }} />
                        <button type="button" onClick={() => setImageFiles(imageFiles.filter((_, i) => i !== idx))} style={{ position: 'absolute', top: -6, right: -6, background: '#c62828', color: 'white', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 12, lineHeight: 1 }}>×</button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button type="submit" disabled={uploading} style={{ background: '#65bd0c', color: 'white', border: 'none', padding: '15px', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', cursor: uploading ? 'not-allowed' : 'pointer', width: '100%' }}>
              {uploading ? "Загрузка..." : (editingId ? "Сохранить изменения" : "Опубликовать")}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default function Dashboard() {
  return <Suspense fallback={<div>Загрузка...</div>}><DashboardContent /></Suspense>;
}