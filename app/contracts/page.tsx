"use client";
import Header from "@/components/Header";
import { FileText } from "lucide-react";

export default function Contracts() {
  const files = [
    { name: "Договор найма", link: "/docs/Договор_найма_квартиры.doc" },
    { name: "Опись имущества", link: "/docs/Опись_имущества.doc" },
    { name: "Расписка о получении арендной платы", link: "/docs/Расписка_о_получении_арендной_платы.doc" },
    { name: "Расписка о страховом депозите", link: "/docs/Страховой_депозит_расписка.doc" },
    { name: "Соглашение о задатке", link: "/docs/Соглашение_о_задатке.doc" },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <h1 style={{ fontSize: '28px', marginBottom: '30px', color: '#202b38' }}>Образцы договоров</h1>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {files.map((file, idx) => (
              <a key={idx} href={file.link} download style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '15px', border: '1px solid #e7e9ed', borderRadius: '8px', textDecoration: 'none', color: '#3883e9', fontWeight: 500 }}>
                <FileText size={20} /> {file.name}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}