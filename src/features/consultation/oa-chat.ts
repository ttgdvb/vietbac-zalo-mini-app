import { openChat } from 'zmp-sdk';

/** The center's Zalo OA. Without it, chat entry points stay hidden. */
export const centerOaId = import.meta.env.VITE_CENTER_ZALO_OA_ID?.trim() || '';

/** Opens the Zalo conversation with the center's OA. Rejects when Zalo cannot open it. */
export async function openCenterChat() {
  if (!centerOaId) throw new Error('Center OA is not configured.');
  await openChat({ type: 'oa', id: centerOaId });
}
