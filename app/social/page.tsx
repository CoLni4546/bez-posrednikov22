import Link from "next/link";
import SocialBlock from "@/components/SocialBlock";

export default function SocialPage() {
  return (
    <main style={{ minHeight: '100vh', background: '#f2f3f5', padding: '20px' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <Link href="/" style={{ color: '#3883e9', textDecoration: 'none', fontSize: '14px' }}>
          ← На главную
        </Link>
        <h1 style={{ fontSize: '22px', color: '#202b38', margin: '15px 0' }}>Мы в соцсетях</h1>
        <SocialBlock />
      </div>
    </main>
  );
}