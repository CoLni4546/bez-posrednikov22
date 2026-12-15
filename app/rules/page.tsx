"use client";
import Header from "@/components/Header";
import Link from "next/link";

export default function Rules() {
  return (
    <div style={{ minHeight: '100vh', background: '#f2f3f5', fontFamily: 'Roboto, sans-serif' }}>
      <Header />
      <div style={{ maxWidth: '900px', margin: '40px auto', padding: '0 20px' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <h1 style={{ fontSize: '28px', marginBottom: '20px', color: '#202b38' }}>Условия использования сайта</h1>
          <p style={{ color: '#4c5967', marginBottom: '20px' }}>
            Перед использованием сайта ознакомьтесь с: <Link href="/terms" style={{ color: '#3883e9' }}>Пользовательское соглашение</Link>, <Link href="/privacy" style={{ color: '#3883e9' }}>Соглашение на обработку персональных данных</Link>.
          </p>
          
          <h2 style={{ fontSize: '20px', marginTop: '30px', marginBottom: '15px', color: '#202b38' }}>На сайте запрещается:</h2>
          <ul style={{ color: '#4c5967', lineHeight: 1.6, paddingLeft: '20px', marginBottom: '20px' }}>
            <li>Регистрироваться посредникам и агентам по недвижимости, а также людям, которые когда-либо помогали сдавать или снимать жилье за вознаграждение.</li>
            <li>Размещать объявления, подразумевающие оплату комиссии или какую-либо другую плату за информационные услуги.</li>
            <li>Запрещено указывать номера риелторов (бывших или действующих) в объявлениях.</li>
            <li>Размещать контактную информацию в тексте объявления.</li>
            <li>Создавать несколько объявлений об одном и том же объекте недвижимости.</li>
            <li>Использовать сайт для поиска жилья для субаренды.</li>
          </ul>

          <h2 style={{ fontSize: '20px', marginTop: '30px', marginBottom: '15px', color: '#202b38' }}>Важные правила разделов:</h2>
          <p style={{ color: '#4c5967', lineHeight: 1.6, marginBottom: '20px' }}>
            Объявления из раздела <Link href="/?cat=rent" style={{ color: '#3883e9' }}>Сдам долгосрочно</Link> автоматически помещаются в архив по истечении 30 дней после добавления. Объявления из раздела <Link href="/?cat=daily" style={{ color: '#3883e9' }}>Посуточная аренда</Link> размещаются на короткий срок. В указанном разделе разрешается размещение только объявлений о долгосрочной аренде на срок от 2-х месяцев.
          </p>
        </div>
      </div>
    </div>
  );
}