"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/Header";
import { db } from "@/lib/firebase";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { X, SlidersHorizontal } from "lucide-react";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });

export default function FullMap() {
  const [allListings, setAllListings] = useState<any[]>([]);
  const [visibleListings, setVisibleListings] = useState<any[]>([]);
  const [selectedCluster, setSelectedCluster] = useState<any[] | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [rooms, setRooms] = useState<string[]>([]);
  const [furniture, setFurniture] = useState(false);
  const [noFurniture, setNoFurniture] = useState(false);
  const [utilities, setUtilities] = useState(false);
  const [noUtilities, setNoUtilities] = useState(false);
  const [deposit, setDeposit] = useState(false);
  const [noDeposit, setNoDeposit] = useState(false);

  const router = useRouter();

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const fetchListings = async () => {
      const snap = await getDocs(collection(db, "listings"));
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const now = new Date().getTime();
      const valid: any[] = [];
      for (const item of all) {
        let expired = false;
        if (item.expiresAt) {
          const t = item.expiresAt.seconds ? item.expiresAt.seconds * 1000 : new Date(item.expiresAt).getTime();
          if (now > t) { expired = true; await deleteDoc(doc(db, "listings", item.id)); }
        }
        if (!expired && item.status === "active") valid.push(item);
      }
      setAllListings(valid);
      setVisibleListings(valid);
    };
    fetchListings();
  }, []);

  const filteredListings = useMemo(() => {
    let result = [...allListings];
    if (minPrice) result = result.filter(l => l.price >= Number(minPrice));
    if (maxPrice) result = result.filter(l => l.price <= Number(maxPrice));
    if (rooms.length > 0) result = result.filter(l => rooms.includes(l.roomsType));
    if (furniture) result = result.filter(l => l.furniture === "С мебелью");
    if (noFurniture) result = result.filter(l => l.furniture === "Без мебели");
    if (utilities) result = result.filter(l => l.utilities === "Включены");
    if (noUtilities) result = result.filter(l => l.utilities === "Не включены");
    if (deposit) result = result.filter(l => l.deposit === "Нужен");
    if (noDeposit) result = result.filter(l => l.deposit === "Не требуется");
    return result;
  }, [allListings, minPrice, maxPrice, rooms, furniture, noFurniture, utilities, noUtilities, deposit, noDeposit]);

  const handleMarkerClick = useCallback((id: string) => {
    router.push(`/listing/${id}`);
  }, [router]);

  const handleVisibleChange = useCallback((vis: any[]) => {
    setVisibleListings(vis);
  }, []);

  const handleClusterClick = useCallback((list: any[]) => {
    setSelectedCluster(list);
  }, []);

  const toggleRoom = (r: string) => {
    setRooms(rooms.includes(r) ? rooms.filter(x => x !== r) : [...rooms, r]);
  };

  const displayListings = selectedCluster || (visibleListings.length > 0 ? visibleListings : filteredListings);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Header />
      
      {/* КОНТЕЙНЕР КАРТЫ */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        
        {/* КАРТА НА ВЕСЬ ЭКРАН */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          <MapComponent 
            listings={filteredListings} 
            onMarkerClick={handleMarkerClick} 
            onVisibleChange={handleVisibleChange}
            onClusterClick={handleClusterClick}
          />
        </div>

        {/* КНОПКА ФИЛЬТРОВ (слева сверху, поверх карты) */}
        <button 
          onClick={() => setShowFilters(true)}
          style={{ 
            position: "absolute", top: "15px", left: "15px", zIndex: 500,
            background: "white", border: "1px solid #ccc", borderRadius: "8px", 
            padding: "8px 14px", cursor: "pointer", display: "flex", alignItems: "center", 
            gap: "6px", fontSize: "14px", fontWeight: 500, boxShadow: "0 2px 6px rgba(0,0,0,0.15)"
          }}
        >
          <SlidersHorizontal size={16} /> Фильтры
        </button>

        {/* СПИСОК ОБЪЯВЛЕНИЙ ВНИЗУ (горизонтальная лента) */}
        <div style={{ 
          position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 500,
          background: "rgba(255,255,255,0.95)", padding: "10px 15px",
          boxShadow: "0 -2px 10px rgba(0,0,0,0.1)",
          display: "flex", flexDirection: "column", gap: "8px"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "13px", fontWeight: 500 }}>
              Объявления ({displayListings.length})
            </span>
            {selectedCluster && (
              <button 
                onClick={() => setSelectedCluster(null)}
                style={{ background: "none", border: "none", color: "#3883e9", cursor: "pointer", fontSize: "12px" }}
              >
                Сбросить
              </button>
            )}
          </div>

          {/* ГОРИЗОНТАЛЬНАЯ ЛЕНТА */}
          <div style={{ 
            display: "flex", gap: "10px", overflowX: "auto", paddingBottom: "5px",
            scrollSnapType: "x mandatory"
          }}>
            {displayListings.map(item => (
              <div 
                key={item.id} 
                onClick={() => router.push(`/listing/${item.id}`)}
                style={{ 
                  minWidth: isMobile ? "220px" : "260px", 
                  background: "white", borderRadius: "10px", padding: "8px", 
                  cursor: "pointer", boxShadow: "0 2px 5px rgba(0,0,0,0.08)", 
                  border: "1px solid #eee", scrollSnapAlign: "start", flexShrink: 0
                }}
              >
                <img 
                  src={item.images?.[0] || item.imageUrl} 
                  alt="" 
                  style={{ width: "100%", height: "90px", objectFit: "cover", borderRadius: "6px", marginBottom: "6px" }} 
                />
                <b style={{ fontSize: "13px", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {item.title}
                </b>
                <div style={{ color: "#e67e22", fontWeight: "bold", fontSize: "14px" }}>{item.price} ₽</div>
                <div style={{ fontSize: "11px", color: "gray", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {item.address}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* МОДАЛКА ФИЛЬТРОВ (слева сверху выезжает) */}
        {showFilters && (
          <>
            <div 
              onClick={() => setShowFilters(false)}
              style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 999 }}
            />
            <div style={{ 
              position: "absolute", top: 0, left: 0, bottom: 0, 
              width: isMobile ? "85%" : "320px", 
              background: "white", zIndex: 1000, 
              boxShadow: "2px 0 10px rgba(0,0,0,0.2)",
              padding: "20px", overflowY: "auto"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ margin: 0 }}>Фильтры</h3>
                <button onClick={() => setShowFilters(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                  <X size={24} />
                </button>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: 500, marginBottom: "5px" }}>Цена</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input type="number" placeholder="от" value={minPrice} onChange={e => setMinPrice(e.target.value)} style={{ width: "50%", padding: "8px", border: "1px solid #ccc", borderRadius: "6px" }} />
                  <input type="number" placeholder="до" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} style={{ width: "50%", padding: "8px", border: "1px solid #ccc", borderRadius: "6px" }} />
                </div>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: 500, marginBottom: "5px" }}>Комнаты</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
                  {['студия', 'комната', '1-комнатная', '2-комнатная', '3-комнатная', '4-комнатная', 'подселение'].map(r => (
                    <label key={r} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px" }}>
                      <input type="checkbox" checked={rooms.includes(r)} onChange={() => toggleRoom(r)} />
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: 500, marginBottom: "5px" }}>Дополнительно</label>
                {[
                  { label: "С мебелью", val: furniture, set: setFurniture },
                  { label: "Без мебели", val: noFurniture, set: setNoFurniture },
                  { label: "Включены ЖКХ", val: utilities, set: setUtilities },
                  { label: "Без ЖКХ", val: noUtilities, set: setNoUtilities },
                  { label: "С залогом", val: deposit, set: setDeposit },
                  { label: "Без залога", val: noDeposit, set: setNoDeposit },
                ].map(({ label, val, set }) => (
                  <label key={label} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", marginBottom: "4px" }}>
                    <input type="checkbox" checked={val} onChange={e => set(e.target.checked)} /> {label}
                  </label>
                ))}
              </div>

              <button 
                onClick={() => setShowFilters(false)}
                style={{ width: "100%", background: "#ff9f43", color: "white", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}
              >
                Применить
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}