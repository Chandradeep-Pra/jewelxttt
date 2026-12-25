import { useSyncExternalStore } from 'react';
const key = 'ranasaria.desk.v1';
const empty = { customers: [], enquiries: [], claims: [] };
const snapshot = () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
function listen(change) {
  window.addEventListener('storage', change);
  window.addEventListener('desk-change', change);
  return () => {
    window.removeEventListener('storage', change);
    window.removeEventListener('desk-change', change);
  };
}
function update(action) {
  try {
    const records = JSON.parse(snapshot()) ?? empty;
    localStorage.setItem(key, JSON.stringify(action(records)));
    window.dispatchEvent(new Event('desk-change'));
    return true;
  } catch {
    window.alert('Could not save this update. Check browser storage.');
    return false;
  }
}
export function useRecords() {
  const raw = useSyncExternalStore(listen, snapshot);
  try {
    return [raw ? JSON.parse(raw) : empty, update];
  } catch {
    return [empty, update];
  }
}
export function addEnquiry({ name, phone, message, productId, saved = [] }) {
  const at = Date.now();
  const id = crypto.randomUUID();
  return (records) => {
    const customer = records.customers.find((c) => c.phone === phone);
    const owner = customer
      ? { ...customer, saved: [...new Set([...customer.saved, ...saved])] }
      : { id, name, phone, saved: [...new Set(saved)], at };
    return {
      ...records,
      customers: customer
        ? records.customers.map((c) => (c.id === owner.id ? owner : c))
        : [owner, ...records.customers],
      enquiries: [
        { id, customerId: owner.id, message, productId, at, status: 'New', notes: '' },
        ...records.enquiries,
      ],
    };
  };
}
