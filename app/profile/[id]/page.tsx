"use client";
import { use, useEffect, useState } from "react";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Header from "@/components/Header";
import { ArrowLeft, User as UserIcon, Phone } from "lucide-react";
import Link from "next/link";

export default function Profile({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [profileData, setProfileData] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      // 1. Загружаем данные профиля
      const userDoc = await getDoc(doc(db, "users", resolvedParams.id));
      if (userDoc.exists()) {
        setProfileData({ id: userDoc.id, ...userDoc.data() });
      }

      // 2. Загружаем объявления
      const q = query(collection(db, "listings"), where("userId", "==", resolvedParams.id));
      const querySnapshot = await getDocs(q);
      const userListings: any[] = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setListings(userListings);
      
      setLoading(false);
    };
    fetchProfile();
  }, [resolvedParams.id]);

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка профиля...</div>;

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <main style={{ maxWidth: '900px', margin: '20px auto', padding: '0 15px' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#3883e9', textDecoration: 'none', marginBottom: 20, fontWeight: 500 }}>
          <ArrowLeft size={16} /> Назад
        </Link>

        <div style={{ background: 'white', borderRadius: '12px', padding: '30px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#e3f2fd', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <UserIcon size={40} color="#3883e9" />
          </div>
          <div>
            <h1 style={{ margin: '0 0 5px 0', fontSize: '24px', color: '#202b38' }}>{profileData?.name || "Пользователь"}</h1>
            <p style={{ margin: 0, color: '#788391', fontSize: '15px' }}>Email: {profileData?.email || "Не указан"}</p>
            {profileData?.phone && <p style={{ margin: '5px 0 0 0', color: '#788391', fontSize: '15px' }}>Тел: {profileData.phone}</p>}
          </div>
        </div>

        <h2 style={{ fontSize: '22px', marginBottom: '20px', color: '#202b38' }}>Объявления пользователя ({listings.length})</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {listings.length === 0 ? (
            <div style={{ background: 'white', padding: '40px', textAlign: 'center', borderRadius: '12px' }}>Нет объявлений.</div>
          ) : (
            listings.map(item => (
              <div key={item.id} style={{ background: 'white', borderRadius: '12px', padding: '15px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <Link href={`/listing/${item.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <img src={item.images?.[0] || item.imageUrl} alt="" style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '8px' }} />
                    <div>
                      <h3 style={{ margin: '0 0 5px 0', fontSize: '18px', color: '#202b38' }}>{item.title}</h3>
                      <p style={{ margin: '0 0 10px 0', color: '#788391', fontSize: '14px' }}>{item.address} • {item.district} район</p>
                      <div style={{ fontSize: '16px', fontWeight: 'bold', background: '#ffdc61', padding: '3px 10px', borderRadius: '6px', display: 'inline-block' }}>{item.price} ₽</div>
                    </div>
                  </div>
                </Link>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

