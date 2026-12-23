"use client";
import { useEffect, useState, Suspense } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, collection, addDoc, setDoc, query, where, getDocs, deleteDoc } from "firebase/firestore";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Link from "next/link";
import { Trash2, UploadCloud, Archive, RotateCcw, UserX } from "lucide-react";

function DashboardContent() {
  const [user, setUser] = useState<any>(null);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "my"); 

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  // Форма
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
        if (data.favorites && data.favorites.length > 0) {
          const favQuery = query(collection(db, "listings"), where("__name__", "in", data.favorites.slice(0, 10)));
          const favSnapshot = await getDocs(favQuery);
          setFavorites(favSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } else {
        await setDoc(docRef, { favorites: [] });
      }

      const q = query(collection(db, "listings"), where("userId", "==", currentUser.uid));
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

        if (!isExpired) {
          activeListings.push({ id: docItem.id, ...data });
        }
      }
      setMyListings(activeListings);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  // Геокодирование адреса через Nominatim
  const getCoords = async (address: string) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ", Барнаул")}`);
      const data = await res.json();
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch (e) {
      console.error("Ошибка геокодирования", e);
    }
    return { lat: 53.348, lng: 83.779 }; // Центр Барнаула по умолчанию
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (category === "посуточно") {
      alert("Для публикации объявления в разделе «Посуточно» необходимо оплатить услугу (499 руб. на 3 недели).");
      router.push("/early-access");
      return;
    }

    setUploading(true);
    let imageUrls: string[] = [];

    try {
      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
          const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: formData });
          const data = await res.json();
          if (data.secure_url) imageUrls.push(data.secure_url);
        }
      }
      
      if (imageUrls.length === 0) {
        imageUrls = ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500&q=80"];
      }

      const coords = await getCoords(address);

      const autoTitle = `${roomsType} • ${area} м² • ${district} район`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); 

      await addDoc(collection(db, "listings"), {
        userId: user.uid, contactName, contactPhone, category, roomsType, district, area: Number(area), 
        floor: floor ? Number(floor) : null, totalFloors: totalFloors ? Number(totalFloors) : null,
        deposit, depositAmount: depositAmount ? Number(depositAmount) : 0,
        utilities, utilitiesAmount: utilitiesAmount ? Number(utilitiesAmount) : 0,
        furniture,
        whoRents, price: Number(price), title: autoTitle, address, description: desc,
        images: imageUrls, imageUrl: imageUrls[0], status: "pending", createdAt: new Date(), expiresAt: expiresAt,
        lat: coords.lat, lng: coords.lng
      });

      alert("Объявление отправлено на модерацию!");
      setPrice(""); setAddress(""); setDesc(""); setImageFiles([]); setArea(""); setFloor(""); setTotalFloors(""); setWhoRents(""); setDepositAmount(""); setUtilitiesAmount("");
      
      const q = query(collection(db, "listings"), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      setMyListings(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setActiveTab("my");
    } catch (error: any) {
      alert("Ошибка загрузки: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const removeFavorite = async (id: string) => {
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    const newFavs = favorites.filter(f => f.id !== id).map(f => f.id);
    await updateDoc(userRef, { favorites: newFavs });
    setFavorites(favorites.filter(f => f.id !== id));
  };

  const changeStatus = async (id: string, newStatus: string) => {
    await updateDoc(doc(db, "listings", id), { status: newStatus });
    const q = query(collection(db, "listings"), where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);
    setMyListings(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const deleteMyListing = async (id: string) => {
    if (confirm("Вы уверены, что хотите навсегда удалить объявление?")) {
      await deleteDoc(doc(db, "listings", id));
      setMyListings(myListings.filter(l => l.id !== id));
    }
  };

  const deleteAccount = async () => {
    if (confirm("ВНИМАНИЕ! Вы уверены, что хотите удалить аккаунт? Все ваши объявления будут удалены.")) {
      try {
        for (const l of myListings) {
          await deleteDoc(doc(db, "listings", l.id));
        }
        await deleteDoc(doc(db, "users", user.uid));
        await auth.signOut();
        router.push("/");
      } catch (e) {
        alert("Ошибка удаления аккаунта. Возможно, потребуется заново войти.");
      }
    }
  };

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка...</div>;

  const inputStyle = { 
    width: '100%', 
    padding: '12px', 
    border: '1px solid #d1d5db', 
    borderRadius: '8px', 
    outline: 'none', 
    fontSize: '15px', 
    background: '#ffffff', 
    boxSizing: 'border-box' as const,
    color: '#333'
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { max-width: 1000px; margin: 0 auto; padding: 20px; }
        .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .form-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
        .listing-item { display: flex; gap: 15px; background: white; padding: 15px; border-radius: 12px; margin-bottom: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); align-items: center; }
        .listing-img { width: 120px; height: 90px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
        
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
        <div className="header-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', background: 'white', padding: '20px', borderRadius: '12px' }}>
           <div>
              <h1 style={{ fontSize: '22px', margin: 0 }}>Личный кабинет</h1>
              <p style={{ margin: '5px 0 0 0', color: 'gray', fontSize: '14px', wordBreak: 'break-all' }}>{user?.email}</p>
           </div>
           <div style={{ display: 'flex', gap: '10px' }}>
              <Link href="/" style={{ background: '#e7e9ed', color: '#333', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontSize: '14px', fontWeight: 500 }}>На главную</Link>
              <button onClick={deleteAccount} style={{ background: '#ffebee', color: '#c62828', padding: '10px 20px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                 <UserX size={16} /> Удалить аккаунт
              </button>
           </div>
        </div>

        <div className="tabs-container" style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {[{ id: 'my', label: 'Мои объявления' }, { id: 'add', label: 'Подать объявление' }, { id: 'fav', label: 'Избранное ♥' }].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: '12px 20px', borderRadius: 8, fontWeight: 500, border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? '#3883e9' : 'white',
              color: activeTab === tab.id ? 'white' : '#333', transition: 'all 0.2s', boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
            }}>{tab.label}</button>
          ))}
        </div>

        {activeTab === "my" && (
          <div>
             {myListings.length === 0 ? (
              <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>
                <p style={{ color: 'gray', marginBottom: '20px' }}>У вас еще нет объявлений.</p>
                <button onClick={() => setActiveTab("add")} style={{ background: '#3883e9', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', width: '100%', maxWidth: '200px' }}>Создать</button>
              </div>
            ) : (
              myListings.map(l => (
                <div key={l.id} className="listing-item" style={{ opacity: l.status === 'archived' ? 0.7 : 1 }}>
                  <img src={l.images?.[0] || l.imageUrl} alt="" className="listing-img" />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: 16 }}>{l.title}</h3>
                    <p style={{ margin: 0, color: 'gray', fontSize: 13, marginBottom: '5px' }}>{l.address} • {l.price} ₽</p>
                    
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
                 <div key={l.id} className="listing-item">
                   <img src={l.images?.[0] || l.imageUrl} alt="" className="listing-img" />
                   <div style={{ flex: 1 }}>
                     <h3 style={{ margin: '0 0 5px 0', fontSize: 16 }}>{l.title}</h3>
                     <p style={{ margin: '0 0 10px 0', color: 'gray', fontSize: 13 }}>{l.address} • {l.price} ₽</p>
                     <div style={{ display: 'flex', gap: '10px' }}>
                        <Link href={`/listing/${l.id}`} style={{ background: '#3883e9', color: 'white', padding: '8px 15px', borderRadius: '6px', textDecoration: 'none', fontSize: '13px' }}>Открыть</Link>
                        <button onClick={() => removeFavorite(l.id)} style={{ background: '#ffebee', border: 'none', cursor: 'pointer', color: '#c62828', padding: '8px 15px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}><Trash2 size={16} /> Удалить</button>
                     </div>
                   </div>
                 </div>
               ))
             )}
           </div>
        )}

        {activeTab === "add" && (
          <form onSubmit={handlePublish} style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', paddingBottom: '40px' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px', color: '#202b38' }}>Контактная информация</h2>
            <div className="form-grid-2" style={{ marginBottom: '30px' }}>
              <input required value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Ваше имя" style={inputStyle} />
              <input required value={contactPhone} onChange={e=>setContactPhone(e.target.value)} placeholder="Телефон" style={inputStyle} />
            </div>

            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px', color: '#202b38' }}>Информация о недвижимости</h2>
            
            <div className="form-grid-2" style={{ marginBottom: '20px' }}>
              <div>
                <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
                  <option value="аренда">Аренда (долгосрочная)</option>
                  <option value="посуточно">Посуточно - 499 руб.</option>
                </select>
                {category === "посуточно" && (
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
                 <input required value={area} onChange={e=>setArea(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                 <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Этаж</label>
                 <input value={floor} onChange={e=>setFloor(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                 <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Этажей в доме</label>
                 <input value={totalFloors} onChange={e=>setTotalFloors(e.target.value)} type="number" style={inputStyle} />
              </div>
              <div>
                 <label style={{ fontSize: 13, color: '#788391', marginBottom: 5, display: 'block' }}>Цена (руб.)</label>
                 <input required value={price} onChange={e=>setPrice(e.target.value)} type="number" style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '25px' }}>
              <input required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Адрес (Улица, дом)" style={inputStyle} />
              <textarea required value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Описание (что есть в квартире, ремонт)" style={{...inputStyle, minHeight: '100px', resize: 'vertical'}} />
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
                 <input type="number" value={depositAmount} onChange={e=>setDepositAmount(e.target.value)} placeholder="Сумма залога (руб.)" style={{...inputStyle, marginTop: '10px'}} />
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
                    <input type="number" value={utilitiesAmount} onChange={e=>setUtilitiesAmount(e.target.value)} placeholder="Сумма в месяц (руб.)" style={{...inputStyle, marginTop: '10px'}} />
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
              
              <input required value={whoRents} onChange={e=>setWhoRents(e.target.value)} placeholder="Пример: Являюсь собственником, сдаю без комиссии" style={inputStyle} />
            </div>

            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', fontSize: '15px', fontWeight: 500, color: '#202b38', marginBottom: '10px' }}>Фотографии</label>
              <label style={{ 
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
                border: '2px dashed #3883e9', borderRadius: '12px', padding: '20px', 
                background: '#f0f7ff', cursor: 'pointer'
              }}>
                <UploadCloud size={32} color="#3883e9" style={{ marginBottom: '10px' }} />
                <span style={{ fontSize: '14px', color: '#3883e9', fontWeight: 500, textAlign: 'center' }}>Нажмите, чтобы выбрать фото</span>
                <input type="file" multiple accept="image/*" onChange={e => setImageFiles(Array.from(e.target.files || []))} style={{ display: 'none' }} />
              </label>
              {imageFiles.length > 0 && (
                <p style={{ fontSize: '14px', color: '#65bd0c', marginTop: '10px', fontWeight: 500 }}>
                  Выбрано файлов: {imageFiles.length}
                </p>
              )}
            </div>

            <button type="submit" disabled={uploading} style={{ background: '#65bd0c', color: 'white', border: 'none', padding: '15px', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', cursor: uploading ? 'not-allowed' : 'pointer', width: '100%' }}>
              {uploading ? "Загрузка..." : "Опубликовать"}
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