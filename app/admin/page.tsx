"use client";
import { useEffect, useState, useMemo } from "react";
import { auth, db } from "@/lib/firebase";
import Header from "@/components/Header";
import Link from "next/link";
import { ExternalLink, User as UserIcon, Edit, X, Search, CheckCircle, XCircle, RotateCcw, Download, Archive, Phone, List, BarChart3, Flag } from "lucide-react";
import { useRouter } from "next/navigation";
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc, getDoc } from "firebase/firestore";

const ADMIN_UID = process.env.NEXT_PUBLIC_ADMIN_UID || "U7wcA6vrS7Y6oVRD2hftyfr5OcH2";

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

export default function Admin() {
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userTab, setUserTab] = useState<"active" | "blocked">("active");
  const [listingTab, setListingTab] = useState<"all" | "pending" | "active" | "archived" | "rejected">("all");
  const [userSearch, setUserSearch] = useState("");
  const [listingSearch, setListingSearch] = useState("");
  const [editingListing, setEditingListing] = useState<any>(null);
  const [rejectingListing, setRejectingListing] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [viewingUserListings, setViewingUserListings] = useState<any>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [showReports, setShowReports] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (u) => {
      if (!u) {
        router.push("/login");
        return;
      }
      try {
        const userDoc = await getDoc(doc(db, "users", u.uid));
        const role = userDoc.exists() ? userDoc.data().role : null;
        if (role === "admin" || u.uid === ADMIN_UID) {
          fetchData();
        } else {
          router.push("/");
        }
      } catch {
        router.push("/");
      }
    });
    return () => unsubscribe();
  }, [router]);

  async function fetchData() {
    setLoading(true);
    const [listingsSnap, usersSnap, logsSnap, reportsSnap] = await Promise.all([
      getDocs(collection(db, "listings")),
      getDocs(collection(db, "users")),
      getDocs(collection(db, "moderationLogs")),
      getDocs(collection(db, "reports")),
    ]);
    setListings(listingsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    setUsers(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    const logsArr = logsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    logsArr.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    setLogs(logsArr);
    const reportsArr = reportsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    reportsArr.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    setReports(reportsArr);
    setLoading(false);
  }

  const writeLog = async (action: string, target: string, details: string) => {
    await addDoc(collection(db, "moderationLogs"), {
      action, target, details, adminUid: ADMIN_UID, createdAt: new Date(),
    });
  };

  const notify = async (userId: string, title: string, text: string, link?: string) => {
    if (!userId) return;
    await addDoc(collection(db, "notifications"), {
      userId, title, text, link: link || "", read: false, createdAt: new Date(),
    });
  };

  const blockUser = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "users", id), { isBlocked: !currentStatus });
    await writeLog(currentStatus ? "unblock_user" : "block_user", id, currentStatus ? "Разблокирован" : "Заблокирован");
    await notify(id, currentStatus ? "Аккаунт разблокирован" : "Аккаунт заблокирован", currentStatus ? "Доступ восстановлен." : "Ваш аккаунт заблокирован администратором.", `/dashboard`);
    fetchData();
  };

  const resetContacts = async (id: string) => {
    if (!confirm("Сбросить лимит открытых контактов и снять блокировку?")) return;
    await updateDoc(doc(db, "users", id), { contactViews: [], isBlocked: false });
    await writeLog("reset_contacts", id, "Лимит контактов сброшен, блокировка снята");
    await notify(id, "Лимит контактов сброшен", "Лимит контактов сброшен, блокировка снята.", `/dashboard`);
    fetchData();
  };

  const togglePaid = async (id: string, current: boolean) => {
    await updateDoc(doc(db, "users", id), { isPaid: !current });
    await writeLog("toggle_paid", id, current ? "Снята отметка оплаты" : "Отмечено как оплачено");
    await notify(id, current ? "Отметка оплаты снята" : "Оплата получена", current ? "Оплата снята." : "Доступ активирован.", `/dashboard`);
    fetchData();
  };

  const deleteUser = async (id: string) => {
    if (!confirm("Удалить пользователя и все его объявления?")) return;
    const snap = await getDocs(collection(db, "listings"));
    const userListings = snap.docs.filter(d => d.data().userId === id);
    for (const docItem of userListings) await deleteDoc(doc(db, "listings", docItem.id));
    await deleteDoc(doc(db, "users", id));
    await writeLog("delete_user", id, `Удалён пользователь и ${userListings.length} объявлений`);
    fetchData();
  };

  const approveListing = async (id: string) => {
    await updateDoc(doc(db, "listings", id), { status: "active", rejectReason: "" });
    await writeLog("approve_listing", id, "Объявление одобрено");
    const l = listings.find(x => x.id === id);
    await notify(l?.userId, "Объявление одобрено", `Ваше объявление "${l?.title || ""}" опубликовано.`, `/listing/${id}`);
    fetchData();
  };

  const rejectListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingListing) return;
    await updateDoc(doc(db, "listings", rejectingListing.id), {
      status: "rejected",
      rejectReason: rejectReason.trim() || "Без указания причины",
    });
    await writeLog("reject_listing", rejectingListing.id, `Отклонено: ${rejectReason.trim() || "Без причины"}`);
    await notify(rejectingListing.userId, "Объявление отклонено", `Причина: ${rejectReason || "не указана"}`, `/dashboard`);
    setRejectingListing(null);
    setRejectReason("");
    fetchData();
  };

  const archiveListing = async (id: string) => {
    await updateDoc(doc(db, "listings", id), { status: "archived" });
    await writeLog("archive_listing", id, "Переведено в архив");
    const l = listings.find(x => x.id === id);
    await notify(l?.userId, "Объявление в архиве", `Ваше объявление "${l?.title || ""}" снято с публикации.`, `/dashboard`);
    fetchData();
  };

  const restoreListing = async (id: string) => {
    await updateDoc(doc(db, "listings", id), { status: "active" });
    await writeLog("restore_listing", id, "Возвращено из архива");
    const l = listings.find(x => x.id === id);
    await notify(l?.userId, "Объявление возвращено", `Ваше объявление "${l?.title || ""}" снова активно.`, `/listing/${id}`);
    fetchData();
  };

  const deleteListing = async (id: string) => {
    if (!confirm("Удалить объявление?")) return;
    const l = listings.find(x => x.id === id);
    await deleteDoc(doc(db, "listings", id));
    try {
      const reportsSnap = await getDocs(collection(db, "reports"));
      const related = reportsSnap.docs.filter(d => d.data().listingId === id);
      for (const r of related) await deleteDoc(doc(db, "reports", r.id));
    } catch (e) { console.error("Ошибка при удалении жалоб:", e); }
    await writeLog("delete_listing", id, "Объявление удалено (жалобы удалены)");
    await notify(l?.userId, "Объявление удалено", `Ваше объявление "${l?.title || ""}" удалено.`, `/dashboard`);
    fetchData();
  };

  const rejectReport = async (id: string) => {
    await updateDoc(doc(db, "reports", id), { status: "rejected" });
    await writeLog("reject_report", id, "Жалоба отклонена");
    fetchData();
  };

  const deleteReport = async (id: string) => {
    if (!confirm("Удалить жалобу?")) return;
    await deleteDoc(doc(db, "reports", id));
    await writeLog("delete_report", id, "Жалоба удалена");
    fetchData();
  };

  const saveEditedListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    await updateDoc(doc(db, "listings", editingListing.id), {
      title: editingListing.title,
      price: Number(editingListing.price),
      address: editingListing.address,
      description: editingListing.description,
      status: editingListing.status,
      category: editingListing.category,
      roomsType: editingListing.roomsType,
      district: editingListing.district,
      area: Number(editingListing.area),
      whoRents: editingListing.whoRents || "",
    });
    await writeLog("edit_listing", editingListing.id, "Объявление отредактировано");
    setEditingListing(null);
    fetchData();
  };

  const getUserName = (u: any) => {
    const userListing = listings.find(l => l.userId === u.id);
    if (userListing?.contactName) return userListing.contactName;
    return u.phone || "Без имени";
  };

  const getUserListings = (userId: string) => listings.filter(l => l.userId === userId);

  const statsForUser = (u: any) => {
    const now = Date.now();
    const views: number[] = u.contactViews || [];
    const last21 = views.filter(t => now - t < 21 * 24 * 60 * 60 * 1000).length;
    const created = u.createdAt?.seconds ? new Date(u.createdAt.seconds * 1000) : (u.createdAt ? new Date(u.createdAt) : null);
    return { last21, created, listingsCount: getUserListings(u.id).length };
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users
      .filter(u => userTab === "active" ? !u.isBlocked : u.isBlocked)
      .filter(u => {
        if (!q) return true;
        return (u.phone || "").toLowerCase().includes(q) || getUserName(u).toLowerCase().includes(q) || u.id.toLowerCase().includes(q);
      });
  }, [users, userTab, userSearch, listings]);

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return listings
      .filter(l => listingTab === "all" ? true : l.status === listingTab)
      .filter(l => {
        if (!q) return true;
        return (l.title || "").toLowerCase().includes(q) || (l.address || "").toLowerCase().includes(q) || (l.contactPhone || "").toLowerCase().includes(q) || (l.contactName || "").toLowerCase().includes(q);
      });
  }, [listings, listingTab, listingSearch]);

  const counts = useMemo(() => ({
    users: users.length,
    paid: users.filter(u => u.isPaid).length,
    blocked: users.filter(u => u.isBlocked).length,
    listings: listings.length,
    pending: listings.filter(l => l.status === "pending").length,
    active: listings.filter(l => l.status === "active").length,
    archived: listings.filter(l => l.status === "archived").length,
    rejected: listings.filter(l => l.status === "rejected").length,
  }), [users, listings]);

  const reportCounts = useMemo(() => ({
    total: reports.length,
    new: reports.filter(r => r.status === "new").length,
  }), [reports]);

  const exportCSV = (type: "users" | "listings") => {
    let rows: string[][] = [];
    if (type === "users") {
      rows.push(["uid", "phone", "isPaid", "isBlocked", "createdAt", "listingsCount", "contacts21d"]);
      users.forEach(u => {
        const s = statsForUser(u);
        rows.push([u.id, u.phone || "", String(!!u.isPaid), String(!!u.isBlocked), s.created ? s.created.toISOString() : "", String(s.listingsCount), String(s.last21)]);
      });
    } else {
      rows.push(["id", "userId", "title", "price", "address", "category", "status", "contactPhone", "whoRents", "createdAt"]);
      listings.forEach(l => rows.push([l.id, l.userId || "", l.title || "", String(l.price ?? ""), l.address || "", l.category || "", l.status || "", l.contactPhone || "", l.whoRents || "", l.createdAt?.seconds ? new Date(l.createdAt.seconds * 1000).toISOString() : ""]));
    }
    const csv = "\uFEFF" + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>Загрузка админки...</div>;

  const inputStyle = { width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '8px', marginBottom: '10px', boxSizing: 'border-box' as const };

  const Tab = ({ active, onClick, children }: any) => (
    <button onClick={onClick} style={{
      padding: '8px 12px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 600,
      fontSize: 13, color: active ? '#3883e9' : '#6b7280',
      borderBottom: active ? '2px solid #3883e9' : '2px solid transparent',
      whiteSpace: 'nowrap',
    }}>{children}</button>
  );

  const statusBadge = (s: string) => {
    const map: any = {
      active: { bg: '#e8f5e9', color: '#2e7d32', label: 'Активно' },
      pending: { bg: '#fff3e0', color: '#ef6c00', label: 'На модерации' },
      archived: { bg: '#e0e0e0', color: '#666', label: 'В архиве' },
      rejected: { bg: '#ffebee', color: '#c62828', label: 'Отклонено' },
    };
    const m = map[s] || { bg: '#eee', color: '#333', label: s };
    return <span style={{ background: m.bg, color: m.color, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{m.label}</span>;
  };

  return (
    <div className="admin-page">
      <Header />
      <style dangerouslySetInnerHTML={{ __html: `
        .admin-page { min-height: 100vh; background: #f2f3f5; font-family: Roboto, sans-serif; }
        .admin-main { max-width: 1240px; margin: 0 auto; padding: 20px; }
        .admin-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px; }
        .admin-title { font-size: 26px; margin: 0; color: #202b38; }
        .admin-actions { display: flex; gap: 8px; flex-wrap: wrap; }
        .admin-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-bottom: 20px; }
        .admin-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 20px; align-items: start; }
        .admin-panel { background: white; border-radius: 12px; padding: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); min-width: 0; }
        .admin-tabs { display: flex; flex-wrap: wrap; border-bottom: 1px solid #e7e9ed; margin-bottom: 12px; gap: 2px; }
        .admin-search-wrap { position: relative; margin-bottom: 12px; }
        .admin-search-input { width: 100%; padding: 9px 12px 9px 34px; border: 1px solid #e0e4e9; border-radius: 8px; font-size: 14px; box-sizing: border-box; }
        .admin-search-icon { position: absolute; left: 10px; top: 11px; color: #9ca3af; }
        .admin-list { display: flex; flex-direction: column; gap: 10px; max-height: 620px; overflow-y: auto; }
        .admin-user-card { padding: 12px; border: 1px solid #e7e9ed; border-radius: 10px; background: #f8f9fa; }
        .admin-user-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
        .admin-user-info { min-width: 0; flex: 1; }
        .admin-user-buttons { display: flex; flex-direction: column; gap: 5px; flex-shrink: 0; }
        .admin-btn-block { padding: 6px 10px; border-radius: 6px; border: none; color: white; cursor: pointer; font-size: 12px; white-space: nowrap; }
        .admin-btn-paid { padding: 6px 10px; border-radius: 6px; border: 1px solid #d1d5db; background: white; cursor: pointer; font-size: 12px; white-space: nowrap; }
        .admin-user-footer { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
        .admin-listing-card { padding: 12px; border: 1px solid #e7e9ed; border-radius: 10px; background: #f8f9fa; }
        .admin-listing-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
        .admin-listing-left { display: flex; gap: 12px; min-width: 0; flex: 1; }
        .admin-listing-img { width: 80px; height: 60px; object-fit: cover; border-radius: 6px; flex-shrink: 0; }
        .admin-listing-info { min-width: 0; flex: 1; }
        .admin-listing-title { margin: 0 0 4px 0; font-size: 15px; font-weight: 600; word-break: break-word; }
        .admin-listing-price { margin: 0 0 4px 0; font-size: 14px; color: #3883e9; font-weight: 700; }
        .admin-listing-addr { margin: 0 0 4px 0; font-size: 12px; color: #6b7280; word-break: break-word; }
        .admin-listing-links { display: flex; flex-direction: column; gap: 5px; flex-shrink: 0; }
        .admin-listing-actions { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
        .admin-listing-actions > button { flex: 1; min-width: 100px; }

        @media (max-width: 900px) {
          .admin-main { padding: 12px; }
          .admin-grid { grid-template-columns: 1fr; }
          .admin-title { font-size: 22px; }
          .admin-panel { padding: 14px; }
          .admin-list { max-height: none; }
          .admin-user-row { flex-direction: column; }
          .admin-user-buttons { flex-direction: row; flex-wrap: wrap; width: 100%; }
          .admin-listing-row { flex-direction: column; }
          .admin-listing-links { flex-direction: row; flex-wrap: wrap; width: 100%; }
          .admin-listing-left { flex-direction: column; }
          .admin-listing-img { width: 100%; height: 140px; }
        }
      ` }} />

      <main className="admin-main">
        <div className="admin-header">
          <h1 className="admin-title">Админ-панель</h1>
          <div className="admin-actions">
            <button onClick={() => exportCSV("users")} style={{ background: 'white', border: '1px solid #d1d5db', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><Download size={15} /> Экспорт пользователей</button>
            <button onClick={() => exportCSV("listings")} style={{ background: 'white', border: '1px solid #d1d5db', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><Download size={15} /> Экспорт объявлений</button>
          </div>
        </div>

        <div className="admin-stats">
          {[
            { label: 'Пользователей', value: counts.users, color: '#3883e9' },
            { label: 'Оплаченных', value: counts.paid, color: '#2e7d32' },
            { label: 'Заблокированных', value: counts.blocked, color: '#c62828' },
            { label: 'Объявлений', value: counts.listings, color: '#202b38' },
            { label: 'На модерации', value: counts.pending, color: '#ef6c00' },
            { label: 'Активных', value: counts.active, color: '#2e7d32' },
          ].map(c => (
            <div key={c.label} style={{ background: 'white', borderRadius: 12, padding: '12px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{c.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        <div className="admin-grid">
          <div className="admin-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <UserIcon size={20} color="#3883e9" />
              <h2 style={{ margin: 0, fontSize: 18 }}>Пользователи</h2>
            </div>
            <div className="admin-tabs">
              <Tab active={userTab === 'active'} onClick={() => setUserTab('active')}>Активные ({counts.users - counts.blocked})</Tab>
              <Tab active={userTab === 'blocked'} onClick={() => setUserTab('blocked')}>Заблокированные ({counts.blocked})</Tab>
            </div>
            <div className="admin-search-wrap">
              <Search size={16} className="admin-search-icon" />
              <input className="admin-search-input" placeholder="Поиск по телефону, имени или UID..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
            </div>

            <div className="admin-list">
              {filteredUsers.length === 0 ? (
                <p style={{ color: 'gray', textAlign: 'center', padding: 20 }}>Нет пользователей</p>
              ) : filteredUsers.map(u => {
                const s = statsForUser(u);
                return (
                  <div key={u.id} className="admin-user-card" style={{ background: u.isBlocked ? '#fff5f5' : '#f8f9fa' }}>
                    <div className="admin-user-row">
                      <div className="admin-user-info">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <UserIcon size={15} color="#3883e9" />
                          <button onClick={() => setViewingUserListings(u)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 15, fontWeight: 700, color: '#3883e9', textAlign: 'left', wordBreak: 'break-word' }}>
                            {getUserName(u)}
                          </button>
                        </div>
                        <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Phone size={12} /> {u.phone || '—'}</span>
                          <span>{u.isPaid ? "✅ Оплачен" : "❌ Не оплачен"}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          <span>Рег.: {s.created ? s.created.toLocaleDateString() : '—'}</span>
                          <span>Объявлений: {s.listingsCount}</span>
                          <span style={{ color: s.last21 >= 20 ? '#c62828' : '#6b7280' }}>Контактов за 21д: {s.last21}/25</span>
                        </div>
                      </div>
                      <div className="admin-user-buttons">
                        <button className="admin-btn-block" onClick={() => blockUser(u.id, u.isBlocked)} style={{ background: u.isBlocked ? '#6c757d' : '#dc3545' }}>
                          {u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                        </button>
                        <button className="admin-btn-paid" onClick={() => togglePaid(u.id, u.isPaid)}>
                          {u.isPaid ? 'Снять оплату' : 'Отметить оплату'}
                        </button>
                      </div>
                    </div>
                    <div className="admin-user-footer">
                      <button onClick={() => resetContacts(u.id)} style={{ padding: '5px 9px', borderRadius: 6, border: '1px solid #d1d5db', background: 'white', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <RotateCcw size={13} /> Сбросить лимит
                      </button>
                      <button onClick={() => deleteUser(u.id)} style={{ padding: '5px 9px', borderRadius: 6, border: 'none', color: 'white', background: '#111', cursor: 'pointer', fontSize: 12 }}>
                        Удалить
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="admin-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <List size={20} color="#3883e9" />
              <h2 style={{ margin: 0, fontSize: 18 }}>Объявления ({counts.listings})</h2>
            </div>
            <div className="admin-tabs">
              <Tab active={listingTab === 'all'} onClick={() => setListingTab('all')}>Все ({counts.listings})</Tab>
              <Tab active={listingTab === 'pending'} onClick={() => setListingTab('pending')}>
                На модерации
                <span style={{ background: counts.pending ? '#dc3545' : '#e0e0e0', color: counts.pending ? 'white' : '#666', borderRadius: 10, padding: '1px 7px', fontSize: 11, marginLeft: 6 }}>{counts.pending}</span>
              </Tab>
              <Tab active={listingTab === 'active'} onClick={() => setListingTab('active')}>Активные ({counts.active})</Tab>
              <Tab active={listingTab === 'archived'} onClick={() => setListingTab('archived')}>В архиве ({counts.archived})</Tab>
              <Tab active={listingTab === 'rejected'} onClick={() => setListingTab('rejected')}>Отклонённые ({counts.rejected})</Tab>
            </div>
            <div className="admin-search-wrap">
              <Search size={16} className="admin-search-icon" />
              <input className="admin-search-input" placeholder="Поиск по заголовку, адресу, телефону, имени..." value={listingSearch} onChange={e => setListingSearch(e.target.value)} />
            </div>

            <div className="admin-list">
              {filteredListings.length === 0 ? (
                <p style={{ color: 'gray', textAlign: 'center', padding: 20 }}>Объявлений нет</p>
              ) : filteredListings.map(l => (
                <div key={l.id} className="admin-listing-card">
                  <div className="admin-listing-row">
                    <div className="admin-listing-left">
                      <img src={l.images?.[0] || l.imageUrl} alt="" className="admin-listing-img" />
                      <div className="admin-listing-info">
                        <p className="admin-listing-title">{l.title}</p>
                        <p className="admin-listing-price">{l.price} ₽</p>
                        <p className="admin-listing-addr">{l.address}</p>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          {statusBadge(l.status)}
                          <span style={{ fontSize: 12, color: '#6b7280', wordBreak: 'break-word' }}>{l.contactName || '—'} • {l.contactPhone || '—'}</span>
                        </div>
                        {l.whoRents && (
                          <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#374151', wordBreak: 'break-word' }}>
                            Кто сдаёт: {l.whoRents}
                          </p>
                        )}
                        {l.createdAt && (
                          <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#6b7280' }}>
                            Создано: {formatDate(l.createdAt)}
                          </p>
                        )}
                        {l.status === 'rejected' && l.rejectReason && (
                          <p style={{ margin: '5px 0 0 0', fontSize: 12, color: '#c62828' }}>Причина: {l.rejectReason}</p>
                        )}
                      </div>
                    </div>
                    <div className="admin-listing-links">
                      <Link href={`/listing/${l.id}`} target="_blank" style={{ color: '#3883e9', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                        <ExternalLink size={14} /> Открыть
                      </Link>
                      <button onClick={() => setEditingListing(l)} style={{ background: 'none', border: 'none', color: '#ff9f43', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer', padding: 0, whiteSpace: 'nowrap' }}>
                        <Edit size={14} /> Редактировать
                      </button>
                    </div>
                  </div>

                  <div className="admin-listing-actions">
                    {l.status === 'pending' && (
                      <>
                        <button onClick={() => approveListing(l.id)} style={{ background: '#28a745', color: 'white', border: 'none', padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                          <CheckCircle size={15} /> Одобрить
                        </button>
                        <button onClick={() => { setRejectingListing(l); setRejectReason(""); }} style={{ background: '#ff9f43', color: 'white', border: 'none', padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                          <XCircle size={15} /> Отклонить
                        </button>
                      </>
                    )}
                    {l.status === 'active' && (
                      <button onClick={() => archiveListing(l.id)} style={{ background: 'white', border: '1px solid #d1d5db', padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                        <Archive size={15} /> В архив
                      </button>
                    )}
                    {l.status === 'archived' && (
                      <button onClick={() => restoreListing(l.id)} style={{ background: 'white', border: '1px solid #65bd0c', color: '#65bd0c', padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                        <RotateCcw size={15} /> Вернуть
                      </button>
                    )}
                    <button onClick={() => deleteListing(l.id)} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20, background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <button onClick={() => setShowReports(!showReports)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 600, padding: 0 }}>
            <Flag size={18} /> Жалобы ({reportCounts.total}) {showReports ? '▲' : '▼'}
            {reportCounts.new > 0 && (
              <span style={{ background: '#dc3545', color: 'white', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>{reportCounts.new} новых</span>
            )}
          </button>
          {showReports && (
            <div style={{ marginTop: 12, maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {reports.length === 0 ? <p style={{ color: 'gray' }}>Жалоб пока нет</p> : reports.map(r => (
                <div key={r.id} style={{ fontSize: 13, padding: '10px 12px', background: r.status === 'new' ? '#fff7f7' : '#f8f9fa', borderRadius: 8, border: '1px solid #e7e9ed' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, wordBreak: 'break-word' }}>{r.listingTitle || "Без названия"}</div>
                      <div style={{ color: '#6b7280' }}>Причина: {r.reason}</div>
                      <div style={{ color: '#9ca3af', fontSize: 12 }}>
                        {r.createdAt?.seconds ? new Date(r.createdAt.seconds * 1000).toLocaleString() : '—'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      <Link href={`/listing/${r.listingId}`} target="_blank" style={{ color: '#3883e9', fontSize: 12, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <ExternalLink size={14} /> Открыть
                      </Link>
                      <button onClick={() => deleteListing(r.listingId)} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '5px 9px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
                        Удалить объявление
                      </button>
                      {r.listingUserId && (
                        <button onClick={() => blockUser(r.listingUserId, false)} style={{ background: '#6c757d', color: 'white', border: 'none', padding: '5px 9px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
                          Заблокировать автора
                        </button>
                      )}
                      <button onClick={() => rejectReport(r.id)} style={{ background: 'white', border: '1px solid #d1d5db', padding: '5px 9px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
                        Отклонить
                      </button>
                      <button onClick={() => deleteReport(r.id)} style={{ background: 'none', border: 'none', color: '#c62828', cursor: 'pointer', fontSize: 12 }}>
                        Удалить жалобу
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ marginTop: 20, background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <button onClick={() => setShowLogs(!showLogs)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 600, padding: 0 }}>
            <BarChart3 size={18} /> Логи модерации ({logs.length}) {showLogs ? '▲' : '▼'}
          </button>
          {showLogs && (
            <div style={{ marginTop: 12, maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {logs.length === 0 ? <p style={{ color: 'gray' }}>Логов пока нет</p> : logs.map(lg => (
                <div key={lg.id} style={{ fontSize: 13, padding: '6px 10px', background: '#f8f9fa', borderRadius: 6, display: 'flex', gap: 10, flexWrap: 'wrap', wordBreak: 'break-word' }}>
                  <span style={{ color: '#6b7280' }}>{lg.createdAt?.seconds ? new Date(lg.createdAt.seconds * 1000).toLocaleString() : '—'}</span>
                  <span style={{ fontWeight: 600 }}>{lg.action}</span>
                  <span style={{ color: '#3883e9' }}>{lg.target}</span>
                  <span>{lg.details}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {editingListing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 999, padding: 15 }}>
          <div style={{ background: 'white', padding: 25, borderRadius: 12, width: '100%', maxWidth: 520, position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <button onClick={() => setEditingListing(null)} style={{ position: 'absolute', top: 15, right: 15, background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            <h2 style={{ margin: '0 0 18px 0', fontSize: 20 }}>Редактировать объявление</h2>
            <form onSubmit={saveEditedListing}>
              <label style={{ fontSize: 13, color: 'gray' }}>Заголовок</label>
              <input style={inputStyle} value={editingListing.title || ""} onChange={e => setEditingListing({ ...editingListing, title: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Цена (руб.)</label>
              <input style={inputStyle} type="number" value={editingListing.price || ""} onChange={e => setEditingListing({ ...editingListing, price: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Адрес</label>
              <input style={inputStyle} value={editingListing.address || ""} onChange={e => setEditingListing({ ...editingListing, address: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Площадь (м²)</label>
              <input style={inputStyle} type="number" value={editingListing.area || ""} onChange={e => setEditingListing({ ...editingListing, area: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Район</label>
              <input style={inputStyle} value={editingListing.district || ""} onChange={e => setEditingListing({ ...editingListing, district: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Тип комнат</label>
              <input style={inputStyle} value={editingListing.roomsType || ""} onChange={e => setEditingListing({ ...editingListing, roomsType: e.target.value })} />
              <label style={{ fontSize: 13, color: 'gray' }}>Категория</label>
              <select style={inputStyle} value={editingListing.category || "аренда"} onChange={e => setEditingListing({ ...editingListing, category: e.target.value })}>
                <option value="аренда">Аренда</option>
                <option value="посуточно">Посуточно</option>
              </select>
              <label style={{ fontSize: 13, color: 'gray' }}>Статус</label>
              <select style={inputStyle} value={editingListing.status || "pending"} onChange={e => setEditingListing({ ...editingListing, status: e.target.value })}>
                <option value="pending">На модерации</option>
                <option value="active">Активно</option>
                <option value="archived">В архиве</option>
                <option value="rejected">Отклонено</option>
              </select>
              <label style={{ fontSize: 13, color: 'gray' }}>Кто сдаёт (whoRents)</label>
              <textarea
                style={{ ...inputStyle, minHeight: 60 }}
                value={editingListing.whoRents || ""}
                onChange={e => setEditingListing({ ...editingListing, whoRents: e.target.value })}
              />
              <label style={{ fontSize: 13, color: 'gray' }}>Описание</label>
              <textarea style={{ ...inputStyle, minHeight: 100 }} value={editingListing.description || ""} onChange={e => setEditingListing({ ...editingListing, description: e.target.value })} />
              <button type="submit" style={{ width: '100%', background: '#3883e9', color: 'white', padding: 12, border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer', marginTop: 10 }}>
                Сохранить
              </button>
            </form>
          </div>
        </div>
      )}

      {rejectingListing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 999, padding: 15 }}>
          <div style={{ background: 'white', padding: 25, borderRadius: 12, width: '100%', maxWidth: 460, position: 'relative' }}>
            <button onClick={() => setRejectingListing(null)} style={{ position: 'absolute', top: 15, right: 15, background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            <h2 style={{ margin: '0 0 12px 0', fontSize: 19 }}>Отклонить объявление</h2>
            <p style={{ margin: '0 0 14px 0', fontSize: 13, color: '#6b7280' }}>{rejectingListing.title}</p>
            <form onSubmit={rejectListing}>
              <label style={{ fontSize: 13, color: 'gray' }}>Причина отклонения (увидит владелец)</label>
              <textarea
                style={{ ...inputStyle, minHeight: 90 }}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Например: нет фото, подозрение на мошенничество..."
                required
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setRejectingListing(null)} style={{ flex: 1, background: '#e7e9ed', color: '#333', padding: 11, border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                  Отмена
                </button>
                <button type="submit" style={{ flex: 1, background: '#dc3545', color: 'white', padding: 11, border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                  Отклонить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingUserListings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 999, padding: 15 }} onClick={() => setViewingUserListings(null)}>
          <div style={{ background: 'white', padding: 25, borderRadius: 12, width: '100%', maxWidth: 600, position: 'relative', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewingUserListings(null)} style={{ position: 'absolute', top: 15, right: 15, background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            <h2 style={{ margin: '0 0 4px 0', fontSize: 19 }}>Объявления пользователя</h2>
            <p style={{ margin: '0 0 16px 0', fontSize: 13, color: '#6b7280' }}>
              {getUserName(viewingUserListings)} • {viewingUserListings.phone || '—'}
            </p>
            {getUserListings(viewingUserListings.id).length === 0 ? (
              <p style={{ color: 'gray' }}>У пользователя нет объявлений.</p>
            ) : getUserListings(viewingUserListings.id).map(l => (
              <div key={l.id} style={{ display: 'flex', gap: 12, padding: 10, border: '1px solid #e7e9ed', borderRadius: 8, marginBottom: 10, alignItems: 'center' }}>
                <img src={l.images?.[0] || l.imageUrl} alt="" style={{ width: 70, height: 52, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{l.title}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{l.price} ₽ • {l.address}</div>
                  <div style={{ marginTop: 4 }}>{statusBadge(l.status)}</div>
                  {l.whoRents && <div style={{ fontSize: 12, color: '#374151', marginTop: 4 }}>Кто сдаёт: {l.whoRents}</div>}
                  {l.createdAt && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Создано: {formatDate(l.createdAt)}</div>}
                </div>
                <Link href={`/listing/${l.id}`} target="_blank" style={{ color: '#3883e9', fontSize: 12, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ExternalLink size={14} /> Открыть
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}