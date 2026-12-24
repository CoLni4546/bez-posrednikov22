"use client";
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";

export default function SocialBlock() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    router.push("/");
  };

  const networks = [
    {
      name: "ВКонтакте",
      href: "https://vk.ru/id1126593352",
      bg: "#0077FF",
      icon: "/social/vk.svg",
    },
    {
      name: "MAX",
      href: "https://max.ru/join/zdzLgW_wVD-rJFE8CJwxTHZF55CHi_iY5MguVsDWGjw",
      bg: "#4a148c",
      icon: "/social/max.svg",
    },
    {
      name: "Telegram",
      href: "https://t.me/+3YgII3lzNylhMzIy",
      bg: "#29A9EB",
      icon: "/social/tg.svg",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
      {/* СОЦСЕТИ */}
      <div style={{ background: "white", borderRadius: "12px", padding: "15px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
        <h3 style={{ margin: "0 0 12px 0", fontSize: "14px", color: "#202b38" }}>
          БезПосредников22.сайт в соц.сетях:
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {networks.map((net) => (
            <a
              key={net.name}
              href={net.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                background: net.bg,
                color: "white",
                borderRadius: "10px",
                padding: "8px 12px",
                textDecoration: "none",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              <img
                src={net.icon}
                alt={net.name}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  objectFit: "contain",
                  background: "rgba(255,255,255,0.15)",
                  padding: "3px",
                }}
              />
              <div>{net.name}</div>
            </a>
          ))}
        </div>
      </div>

      {/* ВЫХОД */}
      {user && (
        <div style={{ background: "white", borderRadius: "12px", padding: "15px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#202b38" }}>Выход</h3>
          <p style={{ margin: "0 0 10px 0", fontSize: "13px", color: "gray" }}>
            Здравствуйте, {user.email?.split("@")[0] || "пользователь"}
          </p>
          <button
            onClick={handleLogout}
            style={{ background: "#ff9f43", color: "white", border: "none", borderRadius: "8px", padding: "8px 16px", fontSize: "13px", fontWeight: 500, cursor: "pointer" }}
          >
            Выйти
          </button>
        </div>
      )}
    </div>
  );
}