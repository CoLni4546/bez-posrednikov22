"use client";

import Image from "next/image";
import {
  ArrowDownWideNarrow,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  House,
  Info,
  Menu,
  Phone,
  Search,
  X,
} from "lucide-react";
import {
  collection,
  onSnapshot,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import type { DealType, Listing, PropertyType } from "@/types/listing";

type Section = DealType | "about";
type SortMode = "recommended" | "cheap" | "expensive" | "date";

type Filters = {
  propertyTypes: PropertyType[];
  roomCounts: number[];
  coLiving: boolean;
  minPrice: string;
  maxPrice: string;
  furnished: boolean;
  appliances: boolean;
  petsAllowed: boolean;
};

const FAVORITES_KEY = "bez-posrednikov-favorites-v1";

const EMPTY_FILTERS: Filters = {
  propertyTypes: [],
  roomCounts: [],
  coLiving: false,
  minPrice: "",
  maxPrice: "",
  furnished: false,
  appliances: false,
  petsAllowed: false,
};

const NAV_ITEMS: { id: Section; label: string }[] = [
  { id: "rent", label: "Аренда" },
  { id: "daily", label: "Посуточно" },
  { id: "wanted", label: "Сниму" },
  { id: "sale", label: "Продам" },
  { id: "about", label: "О сайте" },
];

const SECTION_TITLES: Record<Section, string> = {
  rent: "Снять квартиру, комнату, дом в Барнауле",
  daily: "Посуточная аренда жилья в Барнауле",
  wanted: "Объявления «Сниму» в Барнауле",
  sale: "Продажа недвижимости в Барнауле",
  about: "О сайте «Без посредников22»",
};

const SECTION_DESCRIPTIONS: Record<Section, string> = {
  rent: "Объявления об аренде жилья. Город поиска — Барнаул.",
  daily: "Варианты жилья для краткосрочного проживания в Барнауле.",
  wanted: "Объявления от тех, кто ищет жильё в Барнауле.",
  sale: "Объявления о продаже недвижимости в Барнауле.",
  about: "Площадка для размещения объявлений о недвижимости и прямого общения пользователей.",
};

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readBoolean(value: unknown): boolean {
  return value === true;
}

function readImages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object" && "url" in entry) {
        return readString((entry as { url?: unknown }).url);
      }
      return "";
    })
    .filter((url) => /^https?:\/\//i.test(url))
    .slice(0, 12);
}

function readDealType(value: unknown): DealType {
  return value === "daily" || value === "wanted" || value === "sale"
    ? value
    : "rent";
}

function readPropertyType(value: unknown): PropertyType {
  if (value === "studio" || value === "room" || value === "house") {
    return value;
  }
  return "apartment";
}

function readCreatedAt(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (
    value &&
    typeof value === "object" &&
    "toMillis" in value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function mapListing(
  snapshot: QueryDocumentSnapshot<DocumentData>,
): Listing | null {
  const data = snapshot.data();
  const isPublished = data.isPublished === true || data.status === "published" || data.status === "active";
  if (!isPublished) return null;

  const title = readString(data.title) || readString(data.name);
  const price = readNumber(data.price);
  if (!title || price === null || price < 0) return null;

  const rooms = readNumber(data.rooms);
  return {
    id: snapshot.id,
    title,
    price,
    dealType: readDealType(data.dealType),
    propertyType: readPropertyType(data.propertyType),
    rooms,
    area: readNumber(data.area),
    floor: readNumber(data.floor),
    totalFloors: readNumber(data.totalFloors),
    address: readString(data.address),
    description: readString(data.description),
    images: readImages(data.images),
    phone: readString(data.phone),
    createdAt: readCreatedAt(data.createdAt),
    furnished: readBoolean(data.furnished),
    appliances: readBoolean(data.appliances),
    petsAllowed: readBoolean(data.petsAllowed),
    coLiving: readBoolean(data.coLiving),
  };
}

function formatPrice(price: number, dealType: DealType): string {
  return `${new Intl.NumberFormat("ru-RU").format(price)} ₽${dealType === "daily" ? " / сутки" : dealType === "sale" ? "" : " / месяц"}`;
}

function formatPropertyType(type: PropertyType, rooms: number | null): string {
  if (type === "studio") return "Студия";
  if (type === "house") return "Дом";
  if (rooms === null) return "Квартира";
  return `${rooms}-к. квартира`;
}

function formatFloor(floor: number | null, total: number | null): string {
  if (floor === null) return "";
  return total === null ? `${floor} этаж` : `${floor}/${total} этаж`;
}

function ToggleChip({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className={`filter-chip${checked ? " selected" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="custom-check" aria-hidden="true">
        {checked ? <Check size={12} strokeWidth={3} /> : null}
      </span>
      {children}
    </label>
  );
}

function ListingCard({
  listing,
  favorite,
  onToggleFavorite,
}: {
  listing: Listing;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
}) {
  const [contactVisible, setContactVisible] = useState(false);
  const details = [
    listing.area !== null ? `${listing.area} м²` : "",
    formatFloor(listing.floor, listing.totalFloors),
  ].filter(Boolean);

  return (
    <article className="listing-card">
      <div className="listing-topline">
        <div className="listing-heading">
          <h2>{formatPropertyType(listing.propertyType, listing.rooms)}</h2>
          {details.length > 0 ? <span>· {details.join(" · ")}</span> : null}
        </div>
        <time className="listing-date">
          {listing.createdAt > 0
            ? new Intl.DateTimeFormat("ru-RU", {
                day: "2-digit",
                month: "short",
              }).format(new Date(listing.createdAt))
            : ""}
        </time>
        <strong className="listing-price">
          {formatPrice(listing.price, listing.dealType)}
        </strong>
      </div>

      {listing.address ? (
        <p className="listing-address">Барнаул, {listing.address}</p>
      ) : (
        <p className="listing-address">Барнаул</p>
      )}

      {listing.images.length > 0 ? (
        <div className="listing-gallery" aria-label="Фотографии объявления">
          {listing.images.map((src, index) => (
            <div className="listing-image" key={`${listing.id}-${src}-${index}`}>
              <Image
                src={src}
                alt={`${listing.title}: фото ${index + 1}`}
                width={240}
                height={170}
                unoptimized
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="no-photos">
          <Building2 size={25} />
          <span>Фотографии не добавлены</span>
        </div>
      )}

      <p className="listing-description">
        {listing.description || "Описание к объявлению пока не добавлено."}
      </p>

      <div className="listing-actions">
        {listing.phone && contactVisible ? (
          <a
            className="contact-button"
            href={`tel:${listing.phone.replace(/[^+\d]/g, "")}`}
            title="Позвонить по указанному номеру"
          >
            <Phone size={17} /> {listing.phone}
          </a>
        ) : (
          <button
            className="contact-button"
            type="button"
            onClick={() => setContactVisible(true)}
            disabled={!listing.phone}
            title={listing.phone ? "Показать контактный телефон" : "Контактный телефон не указан"}
          >
            <Phone size={17} />
            {listing.phone ? "Показать контакты" : "Контакты не указаны"}
          </button>
        )}
        <button
          className={`favorite-button${favorite ? " is-favorite" : ""}`}
          type="button"
          onClick={() => onToggleFavorite(listing.id)}
          aria-label={favorite ? "Убрать из избранного" : "Добавить в избранное"}
          aria-pressed={favorite}
          title={favorite ? "Убрать из избранного" : "В избранное"}
        >
          <Heart size={23} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}

export default function RentalsApp() {
  const [section, setSection] = useState<Section>("rent");
  const [showFavorites, setShowFavorites] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);
  const [listings, setListings] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) {
          setFavorites(parsed);
        }
      }
    } catch {
      // Избранное остаётся доступным в текущей сессии, даже если хранилище браузера недоступно.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Не блокируем работу страницы при отключённом localStorage.
    }
  }, [favorites]);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      setLoadError("Firebase не настроен. Заполните переменные NEXT_PUBLIC_FIREBASE_* в .env.local.");
      return;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "listings"),
      (snapshot) => {
        const nextListings = snapshot.docs
          .map((doc) => mapListing(doc))
          .filter((listing): listing is Listing => listing !== null);
        setListings(nextListings);
        setLoadError("");
        setLoading(false);
      },
      () => {
        setLoadError(
          "Не удалось загрузить объявления. Проверьте подключение Firebase и правила чтения коллекции listings.",
        );
        setLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id],
    );
  }, []);

  const changeSection = (nextSection: Section) => {
    setSection(nextSection);
    setShowFavorites(false);
    setMobileMenuOpen(false);
  };

  const toggleList = (key: "propertyTypes" | "roomCounts", value: PropertyType | number) => {
    setDraftFilters((current) => {
      const selected = current[key] as (PropertyType | number)[];
      const next = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value];
      return { ...current, [key]: next } as Filters;
    });
  };

  const filteredListings = useMemo(() => {
    let result = showFavorites
      ? listings.filter((listing) => favorites.includes(listing.id))
      : listings.filter((listing) => listing.dealType === section);
    if (appliedFilters.propertyTypes.length > 0) {
      result = result.filter((listing) =>
        appliedFilters.propertyTypes.includes(listing.propertyType),
      );
    }
    if (appliedFilters.roomCounts.length > 0) {
      result = result.filter((listing) =>
        listing.rooms !== null &&
        appliedFilters.roomCounts.some((count) =>
          count === 4 ? listing.rooms! >= 4 : listing.rooms === count,
        ),
      );
    }
    if (appliedFilters.coLiving) {
      result = result.filter((listing) => listing.coLiving);
    }
    if (appliedFilters.furnished) {
      result = result.filter((listing) => listing.furnished);
    }
    if (appliedFilters.appliances) {
      result = result.filter((listing) => listing.appliances);
    }
    if (appliedFilters.petsAllowed) {
      result = result.filter((listing) => listing.petsAllowed);
    }

    const minPrice = readNumber(appliedFilters.minPrice);
    const maxPrice = readNumber(appliedFilters.maxPrice);
    if (minPrice !== null) result = result.filter((listing) => listing.price >= minPrice);
    if (maxPrice !== null) result = result.filter((listing) => listing.price <= maxPrice);

    return [...result].sort((a, b) => {
      if (sortMode === "cheap") return a.price - b.price;
      if (sortMode === "expensive") return b.price - a.price;
      if (sortMode === "date") return b.createdAt - a.createdAt;
      return b.createdAt - a.createdAt;
    });
  }, [
    listings,
    section,
    showFavorites,
    favorites,
    appliedFilters,
    sortMode,
  ]);

  const pageTitle = showFavorites ? "Избранные объявления" : SECTION_TITLES[section];
  const pageDescription = showFavorites
    ? "Объявления, которые вы сохранили в избранное на этом устройстве."
    : SECTION_DESCRIPTIONS[section];

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#top" onClick={() => changeSection("rent")}>
            <span>Без<span className="brand-mark">!</span>пос<em>ред</em>ников</span>
            <small>аренда<br />без переплаты</small>
          </a>

          <button
            className="mobile-menu-button"
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Закрыть меню" : "Открыть меню"}
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          <nav className={`main-nav${mobileMenuOpen ? " nav-open" : ""}`} aria-label="Основная навигация">
            {NAV_ITEMS.map((item) => (
              <button
                className={`nav-link${section === item.id && !showFavorites ? " active" : ""}`}
                key={item.id}
                type="button"
                onClick={() => changeSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              className={`icon-link${showFavorites ? " active-heart" : ""}`}
              type="button"
              onClick={() => {
                setShowFavorites((current) => !current);
                setMobileMenuOpen(false);
              }}
              aria-label="Избранное"
              aria-pressed={showFavorites}
              title="Избранное"
            >
              <Heart size={23} fill={showFavorites ? "currentColor" : "none"} />
              {favorites.length > 0 ? <span className="favorite-count">{favorites.length}</span> : null}
            </button>
            <span className="city-label">Барнаул</span>
          </div>
        </div>
      </header>

      <main className="page-layout" id="top">
        <section className="main-column">
          {section === "about" && !showFavorites ? (
            <div className="about-panel">
              <div className="about-icon"><Info size={24} /></div>
              <h1>{SECTION_TITLES.about}</h1>
              <p>
                «Без посредников22» — площадка для объявлений о недвижимости в Барнауле.
                Здесь пользователи смогут размещать предложения и находить подходящие варианты.
              </p>
              <p>
                Объявления и контакты появляются на сайте только после публикации пользователями.
                Мы не размещаем демонстрационные предложения и не публикуем вымышленные отзывы.
              </p>
              <button className="primary-inline-button" type="button" onClick={() => changeSection("rent")}>
                Перейти к аренде <ChevronRight size={17} />
              </button>
            </div>
          ) : (
            <>
              <div className="intro-panel">
                <div className="intro-copy">
                  <span className="eyebrow">Недвижимость · Барнаул</span>
                  <h1>{pageTitle}</h1>
                  <p>{pageDescription}</p>
                </div>
                <div className="intro-note">
                  <House size={25} strokeWidth={1.7} />
                  <span>Объявления от пользователей</span>
                </div>
              </div>

              <div className="results-toolbar">
                <div className="results-view-label">
                  <span className="view-pill"><Building2 size={16} /> Список</span>
                  <span className="results-count">
                    {loading ? "Загрузка…" : `${filteredListings.length} объявлений`}
                  </span>
                </div>
                <label className="sort-control">
                  <ArrowDownWideNarrow size={17} />
                  <span>{({ recommended: "Рекомендуемые", cheap: "Дешевле", expensive: "Дороже", date: "По дате" })[sortMode]}</span>
                  <select
                    value={sortMode}
                    onChange={(event) => setSortMode(event.target.value as SortMode)}
                    aria-label="Сортировка объявлений"
                  >
                    <option value="recommended">Рекомендуемые</option>
                    <option value="cheap">Дешевле</option>
                    <option value="expensive">Дороже</option>
                    <option value="date">По дате</option>
                  </select>
                  <ChevronDown size={15} className="sort-chevron" />
                </label>
              </div>

              {loadError ? (
                <div className="state-panel error-state">
                  <Info size={23} />
                  <div>
                    <strong>Объявления пока недоступны</strong>
                    <p>{loadError}</p>
                  </div>
                </div>
              ) : loading ? (
                <div className="state-panel">
                  <span className="spinner" />
                  <p>Загружаем объявления…</p>
                </div>
              ) : filteredListings.length > 0 ? (
                <div className="listing-list">
                  {filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      favorite={favorites.includes(listing.id)}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              ) : (
                <div className="state-panel empty-state">
                  <div className="empty-icon"><Search size={27} /></div>
                  <h2>
                    {showFavorites
                      ? "В избранном пока пусто"
                      : listings.length === 0
                        ? "Пока нет опубликованных объявлений"
                        : "По выбранным параметрам ничего не найдено"}
                  </h2>
                  <p>
                    {showFavorites
                      ? "Нажимайте на сердечко в карточке объявления, чтобы сохранить его здесь."
                      : listings.length === 0
                        ? "Когда пользователи добавят объявления в базу сайта, они появятся здесь."
                        : "Измените параметры поиска или сбросьте фильтры."}
                  </p>
                  {showFavorites ? (
                    <button className="primary-inline-button" type="button" onClick={() => setShowFavorites(false)}>
                      Вернуться к объявлениям <ChevronRight size={17} />
                    </button>
                  ) : (
                    <button
                      className="secondary-inline-button"
                      type="button"
                      onClick={() => {
                        setDraftFilters(EMPTY_FILTERS);
                        setAppliedFilters(EMPTY_FILTERS);
                      }}
                    >
                      Сбросить фильтры
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {section !== "about" || showFavorites ? (
          <aside className="sidebar">
            <section className="search-panel">
              <div className="search-panel-heading">
                <div>
                  <span className="panel-kicker">Подбор жилья</span>
                  <h2>Поиск</h2>
                </div>
                <span className="fixed-city">Барнаул <ChevronDown size={14} /></span>
              </div>

              <div className="filter-section">
                <span className="filter-label">Тип недвижимости</span>
                <div className="chip-grid property-grid">
                  <ToggleChip
                    checked={draftFilters.propertyTypes.includes("studio")}
                    onChange={() => toggleList("propertyTypes", "studio")}
                  >Студия</ToggleChip>
                  <ToggleChip
                    checked={draftFilters.propertyTypes.includes("room")}
                    onChange={() => toggleList("propertyTypes", "room")}
                  >Комната</ToggleChip>
                  <ToggleChip
                    checked={draftFilters.propertyTypes.includes("house")}
                    onChange={() => toggleList("propertyTypes", "house")}
                  >Дом</ToggleChip>
                  <ToggleChip
                    checked={draftFilters.propertyTypes.includes("apartment")}
                    onChange={() => toggleList("propertyTypes", "apartment")}
                  >Квартира</ToggleChip>
                </div>
              </div>

              <div className="filter-section">
                <span className="filter-label">Количество комнат</span>
                <div className="chip-grid room-grid">
                  {[1, 2, 3, 4].map((count) => (
                    <ToggleChip
                      checked={draftFilters.roomCounts.includes(count)}
                      onChange={() => toggleList("roomCounts", count)}
                      key={count}
                    >{count === 4 ? "4+" : count}</ToggleChip>
                  ))}
                  <ToggleChip
                    checked={draftFilters.coLiving}
                    onChange={(checked) => setDraftFilters((current) => ({ ...current, coLiving: checked }))}
                  >Подселение</ToggleChip>
                </div>
              </div>

              <div className="filter-section">
                <label className="filter-label" htmlFor="min-price">Цена {section === "sale" ? "(руб.)" : section === "daily" ? "за сутки (руб.)" : "за месяц (руб.)"}</label>
                <div className="price-inputs">
                  <input
                    id="min-price"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="Цена от, руб."
                    value={draftFilters.minPrice}
                    onChange={(event) => setDraftFilters((current) => ({ ...current, minPrice: event.target.value }))}
                  />
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="до"
                    aria-label="Максимальная цена"
                    value={draftFilters.maxPrice}
                    onChange={(event) => setDraftFilters((current) => ({ ...current, maxPrice: event.target.value }))}
                  />
                </div>
              </div>

              <button
                className={`advanced-toggle${advancedOpen ? " open" : ""}`}
                type="button"
                onClick={() => setAdvancedOpen((open) => !open)}
                aria-expanded={advancedOpen}
              >
                <ChevronRight size={16} /> Расширенный поиск
              </button>

              {advancedOpen ? (
                <div className="advanced-options">
                  <ToggleChip
                    checked={draftFilters.furnished}
                    onChange={(checked) => setDraftFilters((current) => ({ ...current, furnished: checked }))}
                  >С мебелью</ToggleChip>
                  <ToggleChip
                    checked={draftFilters.appliances}
                    onChange={(checked) => setDraftFilters((current) => ({ ...current, appliances: checked }))}
                  >С бытовой техникой</ToggleChip>
                  <ToggleChip
                    checked={draftFilters.petsAllowed}
                    onChange={(checked) => setDraftFilters((current) => ({ ...current, petsAllowed: checked }))}
                  >Можно с животными</ToggleChip>
                </div>
              ) : null}

              <button
                className="search-submit"
                type="button"
                onClick={() => {
                  setAppliedFilters(draftFilters);
                  setShowFavorites(false);
                }}
              >
                <Search size={17} /> Показать списком
              </button>
              <button
                className="reset-filters"
                type="button"
                onClick={() => {
                  setDraftFilters(EMPTY_FILTERS);
                  setAppliedFilters(EMPTY_FILTERS);
                  setSortMode("recommended");
                }}
              >
                Сбросить параметры
              </button>
            </section>

            <section className="sidebar-info-card">
              <div className="sidebar-info-icon"><Heart size={19} /></div>
              <div>
                <h3>Избранные объявления</h3>
                <p>Сохраняйте понравившиеся варианты нажатием на сердечко. Список хранится в этом браузере.</p>
                <button
                  type="button"
                  onClick={() => setShowFavorites(true)}
                  className="sidebar-text-link"
                >Открыть избранное <ChevronRight size={14} /></button>
              </div>
            </section>
          </aside>
        ) : null}
      </main>

      <footer className="site-footer">
        <span>Без! посредников22</span>
        <span>Барнаул · Объявления публикуют пользователи</span>
      </footer>
    </div>
  );
}
