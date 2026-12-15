"use client";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import Header from "@/components/Header";
import Link from "next/link";
import { ExternalLink, User as UserIcon, Edit, X } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Admin() {
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userTab, setUserTab] = useState("active"); // active | blocked
  const router = useRouter();

  // Состояние для модального окна редактирования
  const [editingListing, setEditingListing] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      // ВСТАВЬ СВОЮ ПОЧТУ
      if (!u || u.uid !== "PBOxnLpl4nZ36hSYqiyXwoiHc333") {
        router.push("/");
      } else {
        fetchData();
      }
    });
    return () => unsubscribe();
  }, [router]);

  const fetchData = async () => {
    setLoading(true);
    
    // Загружаем объявления
    const listingsSnapshot = await getDocs(collection(db, "listings"));
    setListings(listingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

    // Загружаем пользователей
    const usersSnapshot = await getDocs(collection(db, "users"));
    const usersData = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setUsers(usersData);
    
    setLoading(false);
  };

  const blockUser = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "users", id), { isBlocked: !currentStatus });
    fetchData();
  };

  const deleteUser = async (id: string) => {
    if (confirm("Удалить пользователя и все его объявления?")) {
      const q = collection(db, "listings");
      const snap = await getDocs(q);
      const userListings = snap.docs.filter(d => d.data().userId === id);
      for (const docItem of userListings) {
        await deleteDoc(doc(db, "listings", docItem.id));
      }
      await deleteDoc(doc(db, "users", id));
      fetchData();
    }
  };

  const approveListing = async (id: string) => {
    await updateDoc(doc(db, "listings", id), { status: "active" });
    fetchData();
  };

  const deleteListing = async (id: string) => {
    if (confirm("Удалить объявление?")) {
      await deleteDoc(doc(db, "listings", id));
      fetchData();
    }
  };

  const saveEditedListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    await updateDoc(doc(db, "listings", editingListing.id), {
      title: editingListing.title,
      price: Number(editingListing.price),
      address: editingListing.address,
      description: editingListing.description
    });
    setEditingListing(null);
    fetchData();
  };

  const getUserName = (userId: string) => {
    const userListing = listings.find(l => l.userId === userId);
    if (userListing && userListing.contactName) return userListing.contactName;
    return "Без имени";
  };

  const filteredUsers = users.filter(u => userTab === "active" ? !u.isBlocked : u.isBlocked);

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка админки...</div>;

  const inputStyle = { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', marginBottom: '10px' };

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <h1 style={{ fontSize: '28px', marginBottom: '30px', color: '#202b38' }}>Админ-панель</h1>

        <style dangerouslySetInnerHTML={{__html: `
          .admin-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          .user-card, .listing-card { transition: box-shadow 0.2s; }
          .user-card:hover, .listing-card:hover { box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
          .tab-btn { padding: 10px 20px; border: none; background: none; cursor: pointer; font-weight: 500; font-size: 15px; border-bottom: 2px solid transparent; }
          .tab-btn.active { border-bottom-color: #3883e9; color: #3883e9; }
          @media (max-width: 900px) { .admin-grid { grid-template-columns: 1fr; } }
        `}} />

        <div className="admin-grid">
          {/* КОЛОНКА ПОЛЬЗОВАТЕЛИ */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid #e7e9ed', marginBottom: '20px' }}>
              <button className={`tab-btn ${userTab === 'active' ? 'active' : ''}`} onClick={() => setUserTab('active')}>Активные</button>
              <button className={`tab-btn ${userTab === 'blocked' ? 'active' : ''}`} onClick={() => setUserTab('blocked')}>Заблокированные</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '600px', overflowY: 'auto' }}>
              {filteredUsers.length === 0 ? (
                <p style={{ color: 'gray', textAlign: 'center', padding: '20px' }}>Нет пользователей</p>
              ) : (
                filteredUsers.map(u => (
                  <div key={u.id} className="user-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e7e9ed', borderRadius: '8px', background: '#f8f9fa' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
                        <UserIcon size={16} color="#3883e9" />
                        <Link href={`/profile/${u.id}`} target="_blank" style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: '#3883e9', textDecoration: 'none' }}>
                          {getUserName(u.id)}
                        </Link>
                      </div>
                      <p style={{ margin: 0, fontSize: '12px', color: 'gray' }}>
                        {u.isPaid ? "✅ Оплачен" : "❌ Не оплачен"}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button onClick={() => blockUser(u.id, u.isBlocked)} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', color: 'white', cursor: 'pointer', fontSize: '12px', background: u.isBlocked ? '#6c757d' : '#dc3545' }}>
                        {u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                      </button>
                      <button onClick={() => deleteUser(u.id)} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', color: 'white', cursor: 'pointer', fontSize: '12px', background: '#000' }}>Удалить</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* КОЛОНКА ОБЪЯВЛЕНИЯ */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontSize: '20px', margin: '0 0 20px 0', borderBottom: '1px solid #e7e9ed', paddingBottom: '15px' }}>Объявления ({listings.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '600px', overflowY: 'auto' }}>
              {listings.map(l => (
                <div key={l.id} className="listing-card" style={{ padding: '15px', border: '1px solid #e7e9ed', borderRadius: '8px', background: '#f8f9fa' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', gap: '15px' }}>
                       <img src={l.images?.[0] || l.imageUrl} alt="" style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '6px' }} />
                       <div>
                          <p style={{ margin: '0 0 5px 0', fontSize: '15px', fontWeight: 500 }}>{l.title}</p>
                          <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#3883e9', fontWeight: 'bold' }}>{l.price} ₽</p>
                          <p style={{ margin: 0, fontSize: '12px', color: 'gray' }}>
                            Статус: <span style={{ fontWeight: 'bold', color: l.status === 'active' ? '#28a745' : '#ff9f43' }}>{l.status}</span>
                          </p>
                       </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <Link href={`/listing/${l.id}`} target="_blank" style={{ color: '#3883e9', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', textDecoration: 'none' }}>
                        <ExternalLink size={16} /> Открыть
                      </Link>
                      <button onClick={() => setEditingListing(l)} style={{ background: 'none', border: 'none', color: '#ff9f43', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', cursor: 'pointer', padding: 0 }}>
                        <Edit size={16} /> Редактировать
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {l.status === 'pending' && (
                      <button onClick={() => approveListing(l.id)} style={{ flex: 1, background: '#28a745', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>Одобрить</button>
                    )}
                    <button onClick={() => deleteListing(l.id)} style={{ flex: 1, background: '#dc3545', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>Удалить</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* МОДАЛЬНОЕ ОКНО РЕДАКТИРОВАНИЯ */}
      {editingListing && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 999 }}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '500px', position: 'relative' }}>
            <button onClick={() => setEditingListing(null)} style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            <h2 style={{ margin: '0 0 20px 0' }}>Редактировать объявление</h2>
            <form onSubmit={saveEditedListing}>
              <label style={{ fontSize: '13px', color: 'gray' }}>Заголовок</label>
              <input style={inputStyle} value={editingListing.title} onChange={e => setEditingListing({...editingListing, title: e.target.value})} />
              
              <label style={{ fontSize: '13px', color: 'gray' }}>Цена (руб.)</label>
              <input style={inputStyle} type="number" value={editingListing.price} onChange={e => setEditingListing({...editingListing, price: e.target.value})} />
              
              <label style={{ fontSize: '13px', color: 'gray' }}>Адрес</label>
              <input style={inputStyle} value={editingListing.address} onChange={e => setEditingListing({...editingListing, address: e.target.value})} />
              
              <label style={{ fontSize: '13px', color: 'gray' }}>Описание</label>
              <textarea style={{...inputStyle, minHeight: '100px'}} value={editingListing.description} onChange={e => setEditingListing({...editingListing, description: e.target.value})} />
              
              <button type="submit" style={{ width: '100%', background: '#3883e9', color: 'white', padding: '12px', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' }}>Сохранить</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}