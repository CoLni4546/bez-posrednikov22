export type ServiceId = 'early_access' | 'daily_listing';

export const SERVICES = {
  early_access: {
    id: 'early_access' as ServiceId,
    title: 'Просмотр контактов долгосрочных квартир',
    price: 499,
    durationDays: 21,
  },
  daily_listing: {
    id: 'daily_listing' as ServiceId,
    title: 'Размещение объявлений в разделе «Посуточно»',
    price: 499,
    durationDays: 21,
  },
};