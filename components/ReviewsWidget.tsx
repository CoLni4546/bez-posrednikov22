"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import Link from "next/link";
import { Star } from "lucide-react";

export default function ReviewsWidget() {
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"), limit(3));
        const snap = await getDocs(q);
        setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error("Ошибка загрузки отзывов", e);
      }
    };
    fetchReviews();
  }, []);

  return (
    <div style={{ background: "white", borderRadius: "12px", padding: "20px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", marginBottom: "20px" }}>
      <h2 style={{ fontSize: "18px", marginTop: 0, marginBottom: "15px", color: "#202b38" }}>Отзывы</h2>

      {reviews.length === 0 ? (
        <p style={{ color: "gray", fontSize: "14px" }}>Пока нет отзывов. Будьте первым!</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          {reviews.map(rev => (
            <div key={rev.id} style={{ display: "flex", gap: "10px" }}>
              <img 
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(rev.name || "U")}&background=random&color=fff&size=64`} 
                alt="" 
                style={{ width: "40px", height: "40px", borderRadius: "50%", flexShrink: 0 }} 
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                  <b style={{ fontSize: "14px", color: "#202b38" }}>{rev.name}</b>
                  <div style={{ display: "flex", gap: "2px" }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star key={star} size={12} fill={star <= (rev.rating || 5) ? "#ffc107" : "none"} color={star <= (rev.rating || 5) ? "#ffc107" : "#ccc"} />
                    ))}
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: "13px", color: "#4c5967", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {rev.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "15px" }}>
        <Link href="/reviews" style={{ color: "#e67e22", fontSize: "13px", textDecoration: "none", fontWeight: 500 }}>
          Добавить отзыв
        </Link>
        <Link href="/reviews" style={{ color: "#e67e22", fontSize: "13px", textDecoration: "none", fontWeight: 500 }}>
          Все отзывы
        </Link>
      </div>
    </div>
  );
}