import { openPhone } from 'zmp-sdk';

const phoneNumber = '0978902666';

export async function callHotline() {
  try {
    await openPhone({ phoneNumber });
  } catch {
    window.location.href = `tel:${phoneNumber}`;
  }
}
