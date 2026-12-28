
"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { auth, db } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, addDoc, collection } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Link from "next/link";
import { Eye, EyeOff, Phone, Lock, ArrowLeft } from "lucide-react";

type Mode = "login" | "register" | "reset";
type Step = 1 | 2 | 3;

type PollResponse = {
  success?: boolean;
  checkStatus?: string | number;
  checkStatusText?: string;
  error?: string;
};

function formatRussianPhone(value: string): string {
  const digits = value.replace(/\D/g, "");

  // 89235693499 -> 79235693499
  if (digits.length === 11 && digits.startsWith("8")) {
    return `7${digits.slice(1)}`;
  }

  // 79235693499 -> 79235693499
  if (digits.length === 11 && digits.startsWith("7")) {
    return digits;
  }

  // 9235693499 -> 79235693499
  if (digits.length === 10 && digits.startsWith("9")) {
    return `7${digits}`;
  }

  return digits;
}

function getFirebaseErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error
  ) {
    return String((error as { code?: unknown }).code ?? "");
  }

  return "";
}

function getFirebaseErrorMessage(error: unknown, mode: Mode): string {
  const code = getFirebaseErrorCode(error);

  switch (code) {
    case "auth/email-already-in-use":
      return "Этот номер уже зарегистрирован. Войдите в аккаунт.";

    case "auth/user-not-found":
      return "Аккаунт с этим номером не найден. Зарегистрируйтесь.";

    case "auth/invalid-credential":
    case "auth/wrong-password":
      return mode === "reset"
        ? "Не удалось войти. Возможно, аккаунта нет или введённый пароль неверный."
        : "Неверный пароль или номер не зарегистрирован.";

    case "auth/weak-password":
      return "Слишком простой пароль. Используйте минимум 6 символов.";

    case "auth/invalid-email":
      return "Не удалось обработать номер телефона. Проверьте его и попробуйте снова.";

    case "auth/too-many-requests":
      return "Слишком много попыток. Попробуйте позже.";

    case "auth/network-request-failed":
      return "Ошибка соединения с Firebase. Проверьте интернет.";

    default:
      if (error instanceof Error) {
        return `Ошибка Firebase: ${error.message}`;
      }

      return "Произошла неизвестная ошибка. Попробуйте ещё раз.";
  }
}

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
  const [callPhone2Pretty, setCallPhone2Pretty] = useState<string | null>(
    null
  );

  const [statusText, setStatusText] = useState("Ожидаем звонок...");
  const [expired, setExpired] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const formattedPhone = formatRussianPhone(phone);
  const isValidPhone = /^7\d{10}$/.test(formattedPhone);

  const clearPolling = () => {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const resetAll = (newMode?: Mode) => {
    clearPolling();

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

    setShowPass(false);
    setShowConfirm(false);

    if (newMode) {
      setMode(newMode);
    }
  };

  // ШАГ 1. Создание проверки звонком.
  const handleStartCall = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");

    if (!isValidPhone) {
      setError(
        "Введите корректный российский номер телефона, например 89235693499."
      );
      return;
    }

    if (mode === "register" && !agree) {
      setError("Необходимо согласие с условиями.");
      return;
    }

    clearPolling();

    setLoading(true);
    setExpired(false);
    setStatusText("Ожидаем звонок...");

    try {
      const res = await fetch("/api/send-sms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: formattedPhone,
        }),
      });

      const data = await res.json();

      console.log("[send-sms] data:", data);

      if (!res.ok || !data.success) {
        setError(data.error || "Ошибка создания проверки звонком.");
        return;
      }

      if (data.checkId === undefined || data.checkId === null) {
        setError("SMS.ru не вернул идентификатор проверки. Попробуйте снова.");
        return;
      }

      setCheckId(String(data.checkId));

      setCallPhone(String(data.callPhone || ""));
      setCallPhonePretty(
        String(data.callPhonePretty || data.callPhone || "")
      );

      setCallPhone2Pretty(
        data.callPhone2Pretty
          ? String(data.callPhone2Pretty)
          : null
      );

      setStep(2);
    } catch (err) {
      console.error("[send-sms] error:", err);
      setError("Ошибка соединения. Проверьте интернет и попробуйте снова.");
    } finally {
      setLoading(false);
    }
  };

  // ШАГ 2. Опрос статуса звонка.
  useEffect(() => {
    if (step !== 2 || !checkId) {
      return;
    }

    let stopped = false;
    let inFlight = false;

    const stopPoll = () => {
      stopped = true;

      if (pollRef.current !== null) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    const poll = async () => {
      // Не запускаем несколько запросов одновременно.
      if (stopped || inFlight) {
        return;
      }

      inFlight = true;

      try {
        const res = await fetch("/api/callcheck-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            checkId,
          }),
        });

        const data: PollResponse = await res.json();

        if (stopped) {
          return;
        }

        console.log("callcheck-status data:", data);

        if (!res.ok || !data.success) {
          setError(data.error || "Не удалось проверить статус звонка.");
          return;
        }

        setError("");

        // ВАЖНО: SMS.ru может вернуть 401 числом или строкой.
        const currentStatus = String(data.checkStatus ?? "");

        if (currentStatus === "401") {
          console.log("STATUS 401 -> step 3");

          setStatusText("Номер подтверждён!");
          setExpired(false);

          // Останавливаем опрос до переключения шага.
          stopPoll();

          // Переходим к вводу пароля.
          setStep(3);

          return;
        }

        if (currentStatus === "402") {
          setStatusText("Время ожидания звонка истекло.");
          setExpired(true);

          stopPoll();

          return;
        }

        if (currentStatus === "400") {
          setStatusText("Ожидаем звонок... Позвоните на номер выше.");
          return;
        }

        setStatusText(
          data.checkStatusText || "Ожидаем подтверждения номера..."
        );
      } catch (err) {
        if (!stopped) {
          console.error("[callcheck-status] poll error:", err);
        }
      } finally {
        inFlight = false;
      }
    };

    // Сначала устанавливаем интервал, затем выполняем первый запрос.
    pollRef.current = setInterval(() => {
      void poll();
    }, 2500);

    void poll();

    return () => {
      stopPoll();
    };
  }, [step, checkId]);

  // ШАГ 3. Вход, регистрация или проверка пароля.
  const handleSubmitPassword = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");

    if (!isValidPhone) {
      setError("Некорректный номер телефона. Начните проверку заново.");
      return;
    }

    if (!password) {
      setError("Введите пароль.");
      return;
    }

    if (mode !== "login") {
      if (password.length < 6) {
        setError("Пароль должен содержать не менее 6 символов.");
        return;
      }

      if (password !== confirm) {
        setError("Пароли не совпадают.");
        return;
      }
    }

    setLoading(true);

    const fakeEmail = `${formattedPhone}@phone.site`;

    console.log("SUBMIT PASSWORD:", {
      mode,
      phone: formattedPhone,
    });

    try {
      if (mode === "login") {
        // ВХОД.
        await signInWithEmailAndPassword(
          auth,
          fakeEmail,
          password
        );

        router.push("/dashboard");
        return;
      }

      if (mode === "register") {
        // РЕГИСТРАЦИЯ.
        const cred = await createUserWithEmailAndPassword(
          auth,
          fakeEmail,
          password
        );

        await setDoc(doc(db, "users", cred.user.uid), {
          phone: formattedPhone,
          isPaid: false,
          favorites: [],
          contactViews: [],
          createdAt: new Date(),
        });
        await addDoc(collection(db, "notifications"), {
          userId: cred.user.uid,
          title: "Добро пожаловать!",
          text: "Заполните профиль и подайте объявление.",
          link: "/dashboard",
          read: false,
          createdAt: new Date(),
        });

        router.push("/dashboard");
        return;
      }

            if (mode === "reset") {
        const res = await fetch("/api/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: formattedPhone, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || "Не удалось изменить пароль");
          return;
        }
        await signInWithEmailAndPassword(auth, fakeEmail, password);
        router.push("/dashboard");
        return;
      }
    } catch (err) {
      console.error("[Firebase Auth] error:", err);
      setError(getFirebaseErrorMessage(err, mode));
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
    borderBottom: active
      ? "2px solid #3883e9"
      : "2px solid transparent",
    color: active ? "#3883e9" : "#788391",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
  });

  return (
    <div
      className="site-shell"
      style={{
        minHeight: "100vh",
        background: "#f2f3f5",
      }}
    >
      <Header />

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .login-wrap {
              display: flex;
              justify-content: center;
              padding: 40px 15px;
            }

            .login-card {
              background: #fff;
              padding: 32px;
              border-radius: 16px;
              box-shadow: 0 4px 20px rgba(0,0,0,0.08);
              width: 100%;
              max-width: 440px;
            }

            .login-tabs {
              display: flex;
              margin-bottom: 24px;
              border-bottom: 1px solid #e7e9ed;
            }

            .login-row {
              display: flex;
              gap: 8px;
              align-items: center;
            }

            .login-eye {
              background: none;
              border: none;
              cursor: pointer;
              color: #6b7280;
              padding: 4px;
            }

            .login-input {
              width: 100%;
              padding: 12px;
              border: 1px solid #e0e4e9;
              border-radius: 8px;
              font-size: 15px;
              outline: none;
              box-sizing: border-box;
            }

            .login-input:focus {
              border-color: #3883e9;
            }

            .login-btn {
              background: #3883e9;
              color: #fff;
              padding: 14px;
              border-radius: 8px;
              font-size: 16px;
              font-weight: 600;
              border: none;
              cursor: pointer;
              width: 100%;
            }

            .login-btn.green {
              background: #65bd0c;
            }

            .login-btn:disabled {
              opacity: 0.6;
              cursor: not-allowed;
            }

            .login-phone-link {
              display: block;
              text-align: center;
              background: #3883e9;
              color: white;
              padding: 16px;
              border-radius: 10px;
              font-size: 22px;
              font-weight: 700;
              text-decoration: none;
            }

            .login-error {
              background: #ffebee;
              color: #c62828;
              padding: 12px;
              border-radius: 8px;
              margin-bottom: 16px;
              font-size: 14px;
            }

            .login-label {
              display: block;
              font-size: 13px;
              color: #788391;
              margin-bottom: 6px;
            }

            .login-hint {
              font-size: 12px;
              color: #9ca3af;
              margin-top: 4px;
              line-height: 1.5;
            }

            .login-password-wrap {
              position: relative;
            }

            .login-password-wrap input {
              padding-right: 42px;
            }

            .login-password-wrap button {
              position: absolute;
              right: 8px;
              top: 50%;
              transform: translateY(-50%);
            }

            .login-back {
              background: none;
              border: none;
              color: #788391;
              font-size: 13px;
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              gap: 4px;
            }

            @media (max-width: 480px) {
              .login-wrap {
                padding: 20px 12px;
              }

              .login-card {
                padding: 20px;
                border-radius: 12px;
              }

              .login-phone-link {
                font-size: 19px;
                padding: 14px;
              }
            }
          `,
        }}
      />

      <div className="login-wrap">
        <div className="login-card">
          {step === 1 && mode !== "reset" && (
            <div className="login-tabs">
              <button
                type="button"
                style={tabStyle(mode === "login")}
                onClick={() => resetAll("login")}
              >
                Вход
              </button>

              <button
                type="button"
                style={tabStyle(mode === "register")}
                onClick={() => resetAll("register")}
              >
                Регистрация
              </button>
            </div>
          )}

          {step === 1 && mode === "reset" && (
            <div style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontSize: 20,
                  margin: "0 0 8px",
                  color: "#263445",
                }}
              >
                Восстановление доступа
              </h2>

              <p
                style={{
                  fontSize: 13,
                  color: "#788391",
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                Подтвердите номер телефона звонком.
              </p>
            </div>
          )}

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          {/* ШАГ 1: ВВОД ТЕЛЕФОНА */}
          {step === 1 && (
            <form
              onSubmit={handleStartCall}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div>
                <label className="login-label">
                  Номер телефона
                </label>

                <div className="login-row">
                  <Phone size={18} color="#9ca3af" />

                  <input
                    className="login-input"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+7 (999) 123-45-67"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>

                <p className="login-hint">
                  Например: 89235693499 или 9235693499
                </p>
              </div>

              {mode === "register" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    style={{
                      marginTop: 3,
                      width: 16,
                      height: 16,
                      accentColor: "#3883e9",
                    }}
                  />

                  <label
                    style={{
                      fontSize: 12,
                      color: "#788391",
                      lineHeight: 1.4,
                    }}
                  >
                    Я согласен с{" "}
                    <Link
                      href="/terms"
                      style={{ color: "#3883e9" }}
                    >
                      Пользовательским соглашением
                    </Link>{" "}
                    и даю согласие на обработку персональных данных.
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="login-btn"
                disabled={loading}
              >
                {loading
                  ? "Подготовка звонка..."
                  : "Продолжить"}
              </button>

              {mode !== "reset" ? (
                <div style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    className="login-back"
                    onClick={() => resetAll("reset")}
                  >
                    Забыли пароль?
                  </button>
                </div>
              ) : (
                <div style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    className="login-back"
                    onClick={() => resetAll("login")}
                  >
                    <ArrowLeft size={14} />
                    Вернуться ко входу
                  </button>
                </div>
              )}
            </form>
          )}

          {/* ШАГ 2: ОЖИДАНИЕ ЗВОНКА */}
          {step === 2 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <p
                style={{
                  fontSize: 14,
                  color: "#4c5967",
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                Чтобы подтвердить номер,{" "}
                <b>позвоните</b> с телефона{" "}
                <b>{formattedPhone}</b> на номер:
              </p>

              <a
                className="login-phone-link"
                href={`tel:${callPhone || callPhonePretty}`}
              >
                {callPhonePretty}
              </a>

              {callPhone2Pretty && (
                <div
                  style={{
                    background: "#f0f7ff",
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: 13,
                    color: "#2874dc",
                  }}
                >
                  Не получается дозвониться? Запасной номер:{" "}
                  <a
                    href={`tel:${callPhone2Pretty}`}
                    style={{
                      color: "#2874dc",
                      fontWeight: 600,
                    }}
                  >
                    {callPhone2Pretty}
                  </a>
                </div>
              )}

              <div
                style={{
                  fontSize: 13,
                  color: expired ? "#c62828" : "#788391",
                  textAlign: "center",
                }}
              >
                {statusText}
              </div>

              {expired && (
                <button
                  type="button"
                  className="login-btn green"
                  onClick={() => resetAll()}
                >
                  Попробовать снова
                </button>
              )}

              <div style={{ textAlign: "center" }}>
                <button
                  type="button"
                  className="login-back"
                  onClick={() => resetAll()}
                >
                  <ArrowLeft size={14} />
                  Изменить номер
                </button>
              </div>
            </div>
          )}

          {/* ШАГ 3: ПАРОЛЬ */}
          {step === 3 && (
            <form
              onSubmit={handleSubmitPassword}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div style={{ textAlign: "center" }}>
                <Lock size={28} color="#3883e9" />

                <h2
                  style={{
                    fontSize: 18,
                    margin: "8px 0 4px",
                  }}
                >
                  {mode === "login"
                    ? "Вход"
                    : mode === "register"
                    ? "Регистрация"
                    : "Новый пароль"}

                </h2>

                <p
                  style={{
                    fontSize: 13,
                    color: "#788391",
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {mode === "login"
                    ? "Введите пароль от аккаунта"
                    : "Придумайте пароль (минимум 6 символов)"}
                </p>
              </div>

              <div>
                <label className="login-label">
                  Пароль
                </label>

                <div className="login-password-wrap">
                  <input
                    className="login-input"
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                    required
                  />

                  <button
                    type="button"
                    className="login-eye"
                    aria-label={
                      showPass ? "Скрыть пароль" : "Показать пароль"
                    }
                    onClick={() => setShowPass(!showPass)}
                  >
                    {showPass ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                {mode !== "login" && (
                  <p className="login-hint">
                    Минимум 6 символов
                  </p>
                )}

              </div>

              {mode !== "login" && (
                <div>
                  <label className="login-label">
                    Подтвердите пароль
                  </label>

                  <div className="login-password-wrap">
                    <input
                      className="login-input"
                      type={showConfirm ? "text" : "password"}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="••••••"
                      autoComplete="new-password"
                      required
                    />

                    <button
                      type="button"
                      className="login-eye"
                      aria-label={
                        showConfirm
                          ? "Скрыть подтверждение пароля"
                          : "Показать подтверждение пароля"
                      }
                      onClick={() =>
                        setShowConfirm(!showConfirm)
                      }
                    >
                      {showConfirm ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="login-btn green"
                disabled={loading}
              >
                {loading
                  ? "Подождите..."
                  : mode === "login"
                  ? "Войти"
                  : mode === "register"
                  ? "Зарегистрироваться"
                  : "Сохранить пароль и войти"}
              </button>
                  
 {mode === "login" && (
                <div style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    className="login-back"
                    onClick={() => resetAll("reset")}
                  >
                    Забыли пароль?
                  </button>
                </div>
              )}

              <div style={{ textAlign: "center" }}>
                <button
                  type="button"
                  className="login-back"
                  onClick={() => resetAll()}
                >
                  <ArrowLeft size={14} />
                  Назад
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
