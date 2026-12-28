"use client";
import { use, useEffect, useState } from "react";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, deleteDoc, addDoc, collection } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import Header from "@/components/Header";
import { Phone, Heart, ArrowLeft, Archive } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

function wm(url: string) {
  if (!url || !url.includes("res.cloudinary.com")) return url;
  return url.replace(
    "/upload/",
    "/upload/l_text:Roboto_80_bold:bezposrednikov22,co_rgb:ffffff,o_70,g_south_east,x_30,y_30/"
  );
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

export default function ListingDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [user, setUser] = useState<any>(null);
  const [isFav, setIsFav] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      const docRef = doc(db, "listings", resolvedParams.id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.expiresAt) {
          const expiresTime = data.expiresAt.seconds ? data.expiresAt.seconds * 1000 : new Date(data.expiresAt).getTime();
          if (new Date().getTime() > expiresTime) {
            await deleteDoc(docRef);
            setListing(null);
            setLoading(false);
            return;
          }
        }
        setListing({ id: docSnap.id, ...data });
      } else {
        setListing(null);
      }
      setLoading(false);

      const unsub = auth.onAuthStateChanged(async (u) => {
        setUser(u);
        if (u) {
          const userDoc = await getDoc(doc(db, "users", u.uid));
          if (userDoc.exists()) {
            const favs = userDoc.data().favorites || [];
            if (favs.includes(resolvedParams.id)) setIsFav(true);

            const history = userDoc.data().viewHistory || [];
            const newEntry = {
              listingId: resolvedParams.id,
              title: docSnap.exists() ? docSnap.data().title : "",
              price: docSnap.exists() ? docSnap.data().price : 0,
              address: docSnap.exists() ? docSnap.data().address : "",
              image: docSnap.exists() ? (docSnap.data().images?.[0] || docSnap.data().imageUrl) : "",
              viewedAt: new Date().getTime()
            };
            const filtered = history.filter((h: any) => h.listingId !== resolvedParams.id);
            const updated = [newEntry, ...filtered].slice(0, 50);
            await updateDoc(doc(db, "users", u.uid), { viewHistory: updated });
          }
        }
      });
      return () => unsub();
    };
    fetchData();
  }, [resolvedParams.id]);

  const toggleFav = async () => {
    if (!user) return alert("Войдите, чтобы добавить в избранное!");
    const userRef = doc(db, "users", user.uid);
    if (isFav) {
      await updateDoc(userRef, { favorites: arrayRemove(resolvedParams.id) });
      setIsFav(false);
    } else {
      await updateDoc(userRef, { favorites: arrayUnion(resolvedParams.id) });
      setIsFav(true);
    }
  };

  const handleShowContacts = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (listing.status === "archived") {
      alert("Это объявление находится в архиве. Контакты недоступны.");
      return;
    }
    if (!user) {
      alert("Чтобы увидеть контакты, зарегистрируйтесь!");
      router.push("/login");
      return;
    }
    if (listing.category === "аренда") {
      const userRef0 = doc(db, "users", user.uid);
      const userDoc0 = await getDoc(userRef0);
      const userData0 = userDoc0.exists() ? userDoc0.data() : null;
      if (!userData0?.isPaid) {
        alert("Для просмотра контактов долгосрочной аренды необходимо оплатить услугу 'Ранний доступ'.");
        router.push("/early-access");
        return;
      }
    }

    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);
    if (!userDoc.exists()) return;

    const userData = userDoc.data();
    if (userData.isBlocked === true) return alert("Ваш аккаунт заблокирован!");

    const now = new Date().getTime();
    const views = userData.contactViews || [];
    const last10Min = views.filter((t: number) => now - t < 10 * 60 * 1000);
    if (last10Min.length >= 10) {
      await updateDoc(userRef, { isBlocked: true });
      await addDoc(collection(db, "notifications"), {
        userId: user.uid,
        title: "Аккаунт заблокирован",
        text: "Вы открыли слишком много контактов. Аккаунт заблокирован.",
        link: "/dashboard",
        read: false,
        createdAt: new Date(),
      });
      return alert("Вы открыли более 10 контактов за 10 минут. Аккаунт заблокирован!");
    }

    const last21Days = views.filter((t: number) => now - t < 21 * 24 * 60 * 60 * 1000);
    if (last21Days.length >= 25) {
      await updateDoc(userRef, { isBlocked: true });
      await addDoc(collection(db, "notifications"), {
        userId: user.uid,
        title: "Аккаунт заблокирован",
        text: "Вы открыли слишком много контактов. Аккаунт заблокирован.",
        link: "/dashboard",
        read: false,
        createdAt: new Date(),
      });
      return alert("Вы открыли более 25 контактов за 21 день. Аккаунт заблокирован!");
    }

    await updateDoc(userRef, { contactViews: arrayUnion(now) });
    alert(`Телефон владельца: ${listing.contactPhone || "+7 (960) 940-00-96"}`);
  };

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка...</div>;
  if (!listing) return <div style={{ padding: 50, textAlign: 'center' }}>Объявление не найдено или удалено</div>;

  const images = listing.images || [listing.imageUrl];

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .main-image-container { height: 250px; }
        @media (min-width: 768px) { .main-image-container { height: 400px; } }
      `}} />
      <Header />
      <div style={{ maxWidth: '900px', margin: '20px auto', padding: '0 15px' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#3883e9', textDecoration: 'none', marginBottom: 15, fontWeight: 500 }}>
          <ArrowLeft size={16} /> Назад
        </Link>

        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', gap: '10px' }}>
            <h1 style={{ margin: 0, fontSize: '22px', color: '#202b38', flex: '1 1 100%', wordBreak: 'break-word' }}>
              {listing.title}
              {listing.status === 'archived' && (
                <span style={{ fontSize: '14px', background: '#e0e0e0', color: '#666', padding: '4px 10px', borderRadius: '6px', marginLeft: '10px', verticalAlign: 'middle', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Archive size={14} /> В архиве
                </span>
              )}
            </h1>
            <div style={{ fontSize: '20px', fontWeight: 'bold', background: '#ffdc61', padding: '5px 15px', borderRadius: '8px' }}>{listing.price} ₽</div>
          </div>

          <p style={{ color: '#788391', fontSize: '14px', marginBottom: '6px' }}>
            {listing.address} • {listing.district} р-н • {listing.area} м² {listing.floor ? `• ${listing.floor} этаж` : ''}
          </p>

          {listing.createdAt && (
            <p style={{ color: '#9ca3af', fontSize: '13px', marginBottom: '20px' }}>
              Опубликовано: {formatDate(listing.createdAt)}
            </p>
          )}

          <div style={{ marginBottom: '20px' }}>
            <div className="main-image-container" style={{ width: '100%', borderRadius: '10px', overflow: 'hidden', marginBottom: '10px', background: '#f0f0f0' }}>
              <img src={wm(images[activeImage])} alt="Фото" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '5px' }}>
                {images.map((img: string, idx: number) => (
                  <div key={idx} onClick={() => setActiveImage(idx)} style={{ width: '60px', height: '60px', borderRadius: '6px', overflow: 'hidden', cursor: 'pointer', border: activeImage === idx ? '2px solid #3883e9' : '2px solid transparent', opacity: activeImage === idx ? 1 : 0.6, flexShrink: 0 }}>
                    <img src={wm(img)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
            <div style={{ background: '#f0f7ff', color: '#3883e9', padding: '8px 15px', borderRadius: '8px', fontSize: '14px', fontWeight: 500 }}>{listing.furniture}</div>
            <div style={{ background: '#f0f7ff', color: '#3883e9', padding: '8px 15px', borderRadius: '8px', fontSize: '14px', fontWeight: 500 }}>ЖКХ: {listing.utilities} {listing.utilitiesAmount ? `(${listing.utilitiesAmount} ₽)` : ''}</div>
            <div style={{ background: '#f0f7ff', color: '#3883e9', padding: '8px 15px', borderRadius: '8px', fontSize: '14px', fontWeight: 500 }}>Залог: {listing.deposit} {listing.deposit === 'Нужен' ? `(${listing.depositAmount} ₽)` : ''}</div>
          </div>

          <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>Описание</h2>
          <p style={{ color: '#4c5967', lineHeight: 1.5, marginBottom: '20px', whiteSpace: 'pre-line', wordBreak: 'break-word' }}>{listing.description}</p>

          <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>Контактное лицо</h2>
          <p style={{ color: '#4c5967', marginBottom: '20px', fontSize: '15px' }}>{listing.contactName || "Собственник"}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #e7e9ed', paddingTop: '20px' }}>
            <button onClick={handleShowContacts} disabled={listing.status === 'archived'} style={{ width: '100%', background: listing.status === 'archived' ? '#a0aec0' : '#3883e9', color: 'white', border: 'none', padding: '15px', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', cursor: listing.status === 'archived' ? 'not-allowed' : 'pointer' }}>
              <Phone size={20} /> {listing.status === 'archived' ? 'Контакты недоступны' : 'Показать контакты'}
            </button>
            <button onClick={toggleFav} style={{ width: '100%', border: '1px solid #e7e9ed', borderRadius: '8px', background: isFav ? '#fff0f0' : 'white', padding: '15px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: isFav ? '#ee6d70' : '#6f7882' }}>
              <Heart size={20} fill={isFav ? "#ee6d70" : "none"} /> {isFav ? "В избранном" : "В избранное"}
            </button>
          </div>
            <div style={{ marginTop: 10, textAlign: "right" }}>
            <button
              onClick={async (e) => {
                e.preventDefault();
                if (!auth.currentUser) return alert("Войдите, чтобы пожаловаться");
                const reason = prompt("Причина жалобы (например: мошенничество, неверные данные, спам):");
                if (!reason) return;
                const { addDoc, collection } = await import("firebase/firestore");
                await addDoc(collection(db, "reports"), {
                  listingId: listing.id,
                  listingTitle: listing.title || "",
                  listingUserId: listing.userId || "",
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
      </div>
    </div>
  );
}