"use client";
import { useState } from "react";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Link from "next/link";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true); // true - Вход, false - Регистрация
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState(1); // 1 - ввод телефона, 2 - ввод кода
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(""); 
  const [agree, setAgree] = useState(false); 
  const router = useRouter();

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const cleanPhone = phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length < 10) {
      setError("Введите корректный номер");
      setLoading(false);
      return;
    }

    const formattedPhone = cleanPhone.startsWith("9") ? `7${cleanPhone}` : cleanPhone;

    try {
      const res = await fetch("/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone })
      });
      const data = await res.json();

      if (data.success) {
        setStep(2);
        if (data.code) {
           setGeneratedCode(data.code);
           alert(`ТЕСТОВЫЙ РЕЖИМ. Ваш код: ${data.code}`); 
        }
      } else {
        setError(data.error || "Ошибка отправки");
      }
    } catch (err) {
      setError("Ошибка соединения");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (code !== generatedCode) {
      setError("Неверный код");
      setLoading(false);
      return;
    }

    const cleanPhone = phone.replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone.startsWith("9") ? `7${cleanPhone}` : cleanPhone;
    
    // Фейковый email для Firebase
    const fakeEmail = `${formattedPhone}@phone.site`;
    const fakePassword = `${formattedPhone}_secure_pass`;

    try {
      if (isLogin) {
        // ВХОД
        await signInWithEmailAndPassword(auth, fakeEmail, fakePassword);
        router.push("/dashboard");
      } else {
        // РЕГИСТРАЦИЯ
        const userCredential = await createUserWithEmailAndPassword(auth, fakeEmail, fakePassword);
        await setDoc(doc(db, "users", userCredential.user.uid), {
          phone: formattedPhone,
          isPaid: false,
          favorites: [],
          contactViews: []
        });
        router.push("/dashboard");
      }
    } catch (err: any) {
      if (isLogin && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')) {
        setError("Этот номер не зарегистрирован. Перейдите во вкладку 'Регистрация'.");
      } else if (!isLogin && err.code === 'auth/email-already-in-use') {
        setError("Этот номер уже зарегистрирован. Перейдите во вкладку 'Вход'.");
      } else {
        setError("Ошибка: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="site-shell" style={{ minHeight: '100vh', background: '#f2f3f5' }}>
      <Header />
      
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '60px', paddingBottom: '60px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', width: '100%', maxWidth: '420px' }}>
          
          {step === 1 && (
            <div style={{ display: 'flex', marginBottom: '30px', borderBottom: '1px solid #e7e9ed' }}>
              <button onClick={() => setIsLogin(true)} style={{ flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: isLogin ? '2px solid #3883e9' : '2px solid transparent', color: isLogin ? '#3883e9' : '#788391', fontSize: '16px', fontWeight: 600, cursor: 'pointer' }}>Вход</button>
              <button onClick={() => setIsLogin(false)} style={{ flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: !isLogin ? '2px solid #3883e9' : '2px solid transparent', color: !isLogin ? '#3883e9' : '#788391', fontSize: '16px', fontWeight: 600, cursor: 'pointer' }}>Регистрация</button>
            </div>
          )}

          {error && <div style={{ background: '#ffebee', color: '#c62828', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>{error}</div>}

          {step === 1 ? (
            <form onSubmit={handleSendCode} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#788391', marginBottom: '6px' }}>Номер телефона</label>
                <input 
                  type="tel" 
                  placeholder="+7 (999) 123-45-67" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  required 
                  style={{ width: '100%', padding: '12px', border: '1px solid #e0e4e9', borderRadius: '8px', fontSize: '15px', outline: 'none' }} 
                />
              </div>

              {!isLogin && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginTop: '5px' }}>
                  <input 
                    type="checkbox" 
                    checked={agree} 
                    onChange={(e) => setAgree(e.target.checked)} 
                    required 
                    style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#3883e9' }}
                  />
                  <label style={{ fontSize: '12px', color: '#788391', lineHeight: 1.4 }}>
                    Я согласен с <Link href="/terms" style={{ color: '#3883e9' }}>Пользовательским соглашением</Link> и даю согласие на обработку персональных данных.
                  </label>
                </div>
              )}

              <button type="submit" disabled={loading || (!isLogin && !agree)} style={{ background: '#3883e9', color: 'white', padding: '14px', borderRadius: '8px', fontSize: '16px', fontWeight: 600, border: 'none', cursor: (loading || (!isLogin && !agree)) ? 'not-allowed' : 'pointer', marginTop: '10px', opacity: (loading || (!isLogin && !agree)) ? 0.7 : 1 }}>
                {loading ? "Отправка..." : "Получить код"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#788391', marginBottom: '6px' }}>Код из СМС</label>
                <input 
                  type="text" 
                  placeholder="1234" 
                  value={code} 
                  onChange={(e) => setCode(e.target.value)} 
                  required 
                  style={{ width: '100%', padding: '12px', border: '1px solid #e0e4e9', borderRadius: '8px', fontSize: '20px', letterSpacing: '5px', textAlign: 'center', outline: 'none' }} 
                />
              </div>
              <button type="submit" disabled={loading} style={{ background: '#65bd0c', color: 'white', padding: '14px', borderRadius: '8px', fontSize: '16px', fontWeight: 600, border: 'none', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '10px' }}>
                {loading ? "Проверка..." : (isLogin ? "Войти" : "Зарегистрироваться")}
              </button>
              <button type="button" onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: '#788391', fontSize: '13px', cursor: 'pointer', marginTop: '10px' }}>
                Изменить номер
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}