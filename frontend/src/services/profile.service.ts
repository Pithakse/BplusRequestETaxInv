const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

function getAccessToken(): string | null {
  try {
    const stored = localStorage.getItem('auth_session');
    if (!stored) return null;
    const session = JSON.parse(stored);
    return session?.accessToken ?? null;
  } catch {
    return null;
  }
}

export interface NotifySettings {
  lineEnabled: boolean;
  notifyEvents: string[];
  phone: string;
}

/** Event types that can be enabled for notifications */
export const NOTIFY_EVENT_OPTIONS: { value: string; label: string }[] = [
  { value: 'invoice_request_created', label: 'เมื่อมีคำขอใบกำกับภาษีใหม่' },
  { value: 'invoice_ready', label: 'เมื่อใบกำกับภาษีพร้อมดาวน์โหลด' },
  { value: 'invoice_status_changed', label: 'เมื่อสถานะใบกำกับภาษีเปลี่ยน' },
  { value: 'daily_summary_line', label: 'สรุปสิ้นวันทาง LINE (จำนวนขอแต่ละประเภท, บริการแล้ว, ค้างบริการ)' },
  { value: 'daily_summary_email', label: 'สรุปรายวันทาง Email ตามร้านในเดือน' },
  { value: 'daily_summary_sms', label: 'สรุปสิ้นวันทาง SMS (Web Hook)' },
  { value: 'no_activity_alert_line', label: 'แจ้งทาง LINE เมื่อไม่มีคำขอใบกำกับ/e-VAT เกิน 1 วัน' },
  { value: 'no_activity_alert_sms', label: 'แจ้งทาง SMS เมื่อไม่มีคำขอใบกำกับ/e-VAT เกิน 1 วัน' },
];

export async function getNotifySettings(): Promise<{ data: NotifySettings | null; error: any }> {
  const token = getAccessToken();
  if (!token) {
    return { data: null, error: { message: 'Not logged in' } };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/profile/notify-settings`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const err = await res.json();
      return { data: null, error: { message: err.detail || err.title || 'Failed to load' } };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (e: any) {
    return { data: null, error: { message: e.message || 'Network error' } };
  }
}

export async function updateNotifySettings(payload: {
  notifyEvents: string[];
  phone?: string;
}): Promise<{ data: NotifySettings | null; error: any }> {
  const token = getAccessToken();
  if (!token) {
    return { data: null, error: { message: 'Not logged in' } };
  }
  try {
    const body: { notifyEvents: string[]; phone?: string } = { notifyEvents: payload.notifyEvents };
    if (payload.phone !== undefined) body.phone = payload.phone === '' ? '' : payload.phone;
    const res = await fetch(`${API_BASE_URL}/api/profile/notify-settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const err = await res.json();
      return { data: null, error: { message: err.detail || err.title || 'Failed to update' } };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (e: any) {
    return { data: null, error: { message: e.message || 'Network error' } };
  }
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ data: { message: string } | null; error: any }> {
  const token = getAccessToken();
  if (!token) {
    return { data: null, error: { message: 'Not logged in' } };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/profile/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword
      })
    });
    if (!res.ok) {
      const err = await res.json();
      return { data: null, error: { message: err.detail || err.title || 'Failed to change password' } };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (e: any) {
    return { data: null, error: { message: e.message || 'Network error' } };
  }
}
