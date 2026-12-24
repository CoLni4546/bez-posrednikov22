"use client";
import { useState, useEffect, useRef } from "react";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Link from "next/link";
import { Eye, EyeOff, Phone, Lock, ArrowLeft } from "lucide-react";

type Mode = "login" | "register" | "reset";
type Step = 1 | 2 | 3;

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [step, setStep] = useState<Step>(1);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [checkId, setCheckId] = useState<string | null>(null);
  const [callPhone, setCallPhone] = useState("");
  const [callPhonePretty, setCallPhonePretty] = useState("");
  const [callPhone2Pretty, setCallPhone2Pretty] = useState<string | null>(null);
  const [statusText, setStatusText] = useState("Ожидаем звонок...");
  const [expired, setExpired] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const cleanDigits = phone.replace(/[^0-9]/g, "");
  let formattedPhone = cleanDigits;
  if (formattedPhone.startsWith("8")) formattedPhone = "7" + formattedPhone.slice(1);
  else if (formattedPhone.startsWith("9")) formattedPhone = "7" + formattedPhone;

  const resetAll = (newMode?: Mode) => {
    if (pollRef.current) clearInterval(pollRef.current);
    setStep(1);
    setCheckId(null);
    setCallPhone("");
    setCallPhonePretty("");
    setCallPhone2Pretty(null);
    setStatusText("Ожидаем звонок...");
    setExpired(false);
    setError("");
    setPassword("");
    setConfirm("");
    if (newMode) setMode(newMode);
  };

  const handleStartCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (cleanDigits.length < 10) {
      setError("Введите корректный номер");
      return;
    }
    if (mode === "register" && !agree) {
      setError("Необходимо согласие с условиями");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone }),
      });
      const data = await res.json();
      if (data.success) {
        setCheckId(data.checkId);
        setCallPhone(data.callPhone || "");
        setCallPhonePretty(data.callPhonePretty || data.callPhone || "");
        setCallPhone2Pretty(data.callPhone2Pretty || null);
        setStep(2);
      } else {
        setError(data.error || "Ошибка создания проверки");
      }
    } catch {
      setError("Ошибка соединения");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (step !== 2 || !checkId) return;

    const poll = async () => {
      try {
        const res = await fetch("/api/callcheck-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkId }),
        });
        const data = await res.json();
        console.log("callcheck-status data:", data);

        if (!data.success) return;

        if (data.checkStatus === "401") {
          console.log("STATUS 401 -> step 3");
          setStatusText("Номер подтверждён!");
          if (pollRef.current) clearInterval(pollRef.current);
          setStep(3);
        } else if (data.checkStatus === "402") {
          setStatusText("Время ожидания звонка истекло.");
          setExpired(true);
          if (pollRef.current) clearInterval(pollRef.current);
        } else {
          setStatusText("Ожидаем звонок... Позвоните на номер выше.");
        }
      } catch (e) {
        console.error("poll error", e);
      }
    };

    poll();
    pollRef.current = setInterval(poll, 2500);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [step, checkId]);

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    console.log("SUBMIT PASSWORD mode:", mode, "phone:", formattedPhone);

    if (mode === "login") {
      if (!password) return setError("Введите пароль");
    } else {
      if (password.length < 6) return setError("Пароль должен быть не менее 6 символов");
      if (password !== confirm) return setError("Пароли не совпадают");
    }

    setLoading(true);
    const fakeEmail = `${formattedPhone}@phone.site`;

    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, fakeEmail, password);
        router.push("/dashboard");
      } else if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, fakeEmail, password);
        await setDoc(doc(db, "users", cred.user.uid), {
          phone: formattedPhone,
          isPaid: false,
          favorites: [],
          contactViews: [],
          createdAt: new Date(),
        });
        router.push("/dashboard");
      } else {
        try {
          await signInWithEmailAndPassword(auth, fakeEmail, password);
          router.push("/dashboard");
        } catch (err: any) {
          if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
            setError("Аккаунт с этим номером не найден. Зарегистрируйтесь.");
          } else {
            setError("Ошибка: " + err.message);
          }
        }
      }
    } catch (err: any) {
      if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
        setError("Неверный пароль или номер не зарегистрирован.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("Этот номер уже зарегистрирован. Войдите.");
      } else if (err.code === "auth/weak-password") {
        setError("Слишком простой пароль.");
      } else {
        setError("Ошибка: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #e0e4e9",
    borderRadius: "8px",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box" as const,
  };

  const tabStyle = (active: boolean) => ({
    flex: 1,
    padding: "12px",
    background: "none",
    border: "none",
    borderBottom: active ? "2px solid #3883e9" : "2px solid transparent",
    color: active ? "#3883e9" : "#788391",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
  });

  return (
    <div className="site-shell" style={{ minHeight: "100vh", background: "#f2f3f5" }}>
      <Header />
      <style dangerouslySetInnerHTML={{ __html: `
        .login-wrap { display: flex; justify-content: center; padding: 40px 15px; }
        .login-card { background: #fff; padding: 32px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); width: 100%; max-width: 440px; }
        .login-tabs { display: flex; margin-bottom: 24px; border-bottom: 1px solid #e7e9ed; }
        .login-row { display: flex; gap: 8px; align-items: center; }
        .login-eye { background: none; border: none; cursor: pointer; color: #6b7280; padding: 4px; }
        .login-input { width: 100%; padding: 12px; border: 1px solid #e0e4e9; border-radius: 8px; font-size: 15px; outline: none; box-sizing: border-box; }
        .login-input:focus { border-color: #3883e9; }
        .login-btn { background: #3883e9; color: #fff; padding: 14px; border-radius: 8px; font-size: 16px; font-weight: 600; border: none; cursor: pointer; width: 100%; }
        .login-btn.green { background: #65bd0c; }
        .login-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .login-phone-link { display: block; text-align: center; background: #3883e9; color: white; padding: 16px; border-radius: 10px; font-size: 22px; font-weight: 700; text-decoration: none; }
        .login-error { background: #ffebee; color: #c62828; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 14px; }
        .login-label { display: block; font-size: 13px; color: #788391; margin-bottom: 6px; }
        .login-hint { font-size: 12px; color: #9ca3af; margin-top: 4px; }
        .login-password-wrap { position: relative; }
        .login-password-wrap input { padding-right: 42px; }
        .login-password-wrap button { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); }
        .login-back { background: none; border: none; color: #788391; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
        @media (max-width: 480px) {
          .login-wrap { padding: 20px 12px; }
          .login-card { padding: 20px; border-radius: 12px; }
          .login-phone-link { font-size: 19px; padding: 14px; }
        }
      `}} />

      <div className="login-wrap">
        <div className="login-card">
          {step === 1 && (
            <div className="login-tabs">
              <button style={tabStyle(mode === "login")} onClick={() => { setMode("login"); setError(""); }}>Вход</button>
              <button style={tabStyle(mode === "register")} onClick={() => { setMode("register"); setError(""); }}>Регистрация</button>
            </div>
          )}

          {error && <div className="login-error">{error}</div>}

          {step === 1 && (
            <form onSubmit={handleStartCall} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="login-label">Номер телефона</label>
                <div className="login-row">
                  <Phone size={18} color="#9ca3af" />
                  <input
                    className="login-input"
                    type="tel"
                    placeholder="+7 (999) 123-45-67"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              {mode === "register" && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    style={{ marginTop: 3, width: 16, height: 16, accentColor: "#3883e9" }}
                  />
                  <label style={{ fontSize: 12, color: "#788391", lineHeight: 1.4 }}>
                    Я согласен с <Link href="/terms" style={{ color: "#3883e9" }}>Пользовательским соглашением</Link> и даю согласие на обработку персональных данных.
                  </label>
                </div>
              )}

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? "Подготовка звонка..." : "Продолжить"}
              </button>

              <div style={{ textAlign: "center" }}>
                <button type="button" className="login-back" onClick={() => resetAll("reset")}>
                  Забыли пароль?
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <p style={{ fontSize: 14, color: "#4c5967", margin: 0 }}>
                Чтобы подтвердить номер, <b>позвоните</b> с телефона <b>{formattedPhone}</b> на номер:
              </p>

              <a className="login-phone-link" href={`tel:${callPhone || callPhonePretty}`}>
                {callPhonePretty}
              </a>

              {callPhone2Pretty && (
                <div style={{ background: "#f0f7ff", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#2874dc" }}>
                  Не получается дозвониться? Запасной номер:{" "}
                  <a href={`tel:${callPhone2Pretty}`} style={{ color: "#2874dc", fontWeight: 600 }}>{callPhone2Pretty}</a>
                </div>
              )}

              <div style={{ fontSize: 13, color: expired ? "#c62828" : "#788391", textAlign: "center" }}>
                {statusText}
              </div>

              {expired && (
                <button type="button" className="login-btn green" onClick={() => resetAll()}>
                  Попробовать снова
                </button>
              )}

              <div style={{ textAlign: "center" }}>
                <button type="button" className="login-back" onClick={() => resetAll()}>
                  <ArrowLeft size={14} /> Изменить номер
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmitPassword} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ textAlign: "center" }}>
                <Lock size={28} color="#3883e9" />
                <h2 style={{ fontSize: 18, margin: "8px 0 4px" }}>
                  {mode === "login" ? "Вход" : mode === "register" ? "Регистрация" : "Новый пароль"}
                </h2>
                <p style={{ fontSize: 13, color: "#788391", margin: 0 }}>
                  {mode === "login"
                    ? "Введите пароль от аккаунта"
                    : mode === "register"
                    ? "Придумайте пароль (минимум 6 символов)"
                    : "Придумайте новый пароль (минимум 6 символов)"}
                </p>
              </div>

              <div>
                <label className="login-label">Пароль</label>
                <div className="login-password-wrap">
                  <input
                    className="login-input"
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    required
                  />
                  <button type="button" className="login-eye" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {mode !== "login" && <p className="login-hint">Минимум 6 символов</p>}
              </div>

              {mode !== "login" && (
                <div>
                  <label className="login-label">Подтвердите пароль</label>
                  <div className="login-password-wrap">
                    <input
                      className="login-input"
                      type={showConfirm ? "text" : "password"}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="••••••"
                      required
                    />
                    <button type="button" className="login-eye" onClick={() => setShowConfirm(!showConfirm)}>
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              <button type="submit" className="login-btn green" disabled={loading}>
                {loading ? "Подождите..." : mode === "login" ? "Войти" : mode === "register" ? "Зарегистрироваться" : "Сохранить пароль"}
              </button>

              <div style={{ textAlign: "center" }}>
                <button type="button" className="login-back" onClick={() => resetAll()}>
                  <ArrowLeft size={14} /> Назад
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}