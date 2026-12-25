import api from '@/lib/api';

export type ConsultationRequest = {
  requestId: string;
  fullName: string;
  phone: string;
  grade: string;
  school: string;
  province: string;
  ward: string;
  subject: string;
};

const webAppUrl = import.meta.env.VITE_CONSULTATION_WEB_APP_URL?.trim();
export const hasConsultationEndpoint = Boolean(webAppUrl);

type ConsultationReceipt = { ok?: boolean; phoneSaved?: boolean };

const requestOptions = {
  // A simple CORS request avoids an OPTIONS preflight on Apps Script.
  headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
  timeout: 25000,
};

let phoneSupportConfirmed = false;

export class ConsultationEndpointVersionError extends Error {}

export async function sendConsultation(request: ConsultationRequest): Promise<void> {
  if (!webAppUrl) throw new Error('Consultation endpoint is missing.');

  if (!phoneSupportConfirmed) {
    // Empty requests cannot create a row. Updated deployments include phoneSaved in the reply.
    const { data } = await api.post<ConsultationReceipt>(webAppUrl, '{}', requestOptions);
    if (data?.ok !== false || data.phoneSaved !== false) {
      throw new ConsultationEndpointVersionError();
    }
    phoneSupportConfirmed = true;
  }

  const { data } = await api.post<ConsultationReceipt>(
    webAppUrl,
    JSON.stringify(request),
    requestOptions
  );
  if (data?.ok !== true) {
    throw new Error('Consultation receipt was not confirmed.');
  }
  if (data.phoneSaved !== true) {
    phoneSupportConfirmed = false;
    throw new Error('Consultation receipt did not confirm the phone number.');
  }
}
