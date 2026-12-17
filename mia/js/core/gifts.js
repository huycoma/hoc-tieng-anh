// Tủ quà: 4 hộp 5, 10, 20, 100 sao. Mẹ thêm hoặc xóa món trong "Góc của mẹ".
const g = (id, cost, icon, name) => ({ id, cost, icon, name });

export const DEFAULT_GIFTS = [
  g('d5-toy', 5, '🧸', 'Một món đồ chơi 50k'),
  g('d5-art', 5, '🖍️', 'Bút màu hoặc sticker 50k'),
  g('d5-icecream', 5, '🍦', 'Đi ăn kem'),
  g('d5-cartoon', 5, '📺', 'Thêm 30 phút xem hoạt hình'),
  g('d10-toy', 10, '🤖', 'Một món đồ chơi 100k'),
  g('d10-book', 10, '📚', 'Truyện tranh mới'),
  g('d10-hair', 10, '🎀', 'Bộ kẹp tóc công chúa'),
  g('d10-meal', 10, '🍕', 'Bữa ăn con được chọn'),
  g('d20-set', 20, '🏰', 'Bộ đồ chơi lớn 200k'),
  g('d20-park', 20, '🎡', 'Đi khu vui chơi'),
  g('d20-dress', 20, '👗', 'Một chiếc váy mới'),
  g('d20-movie', 20, '🎬', 'Đi xem phim cùng mẹ'),
  g('d100-toy', 100, '🦕', 'Một món đồ chơi siêu to khổng lồ 500k'),
  g('d100-trip', 100, '✈️', 'Chuyến du lịch trong nước do con chọn'),
  g('d100-play', 100, '👨‍👩‍👧', 'Bố mẹ chơi cùng con 1 tiếng'),
  g('d100-picnic', 100, '🏕️', 'Đi dã ngoại cả ngày'),
];

export const TIERS = { 5: 'Hộp Hồng', 10: 'Hộp Tím', 20: 'Hộp Vàng Kim', 100: 'Hộp Quà Siêu Xịn' };

/** Món đang bày: món có sẵn (trừ món mẹ đã xóa) và món mẹ thêm. */
export const catalogue = (state) =>
  DEFAULT_GIFTS.filter((x) => !state.hiddenGifts?.includes(x.id)).concat(state.gifts.map((x) => ({ icon: '🎁', ...x })));

export function removeGift(state, id) {
  if (DEFAULT_GIFTS.some((x) => x.id === id)) state.hiddenGifts = [...(state.hiddenGifts || []), id];
  else state.gifts = state.gifts.filter((x) => x.id !== id);
}
