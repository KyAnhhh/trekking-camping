const STORAGE_KEY = 'trekcamp_interest_tour';
export const TOUR_INTEREST_EVENT = 'trekcamp:interest-changed';

export function readTourInterest() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function recordTourInterest(tour) {
  if (!tour || !tour.id) return;
  const payload = {
    id: tour.id,
    slug: tour.slug || '',
    title: tour.title || '',
    location: tour.location || '',
    difficultyLevel: tour.difficultyLevel || 1,
    durationDays: tour.durationDays || 2,
    pricePerPax: tour.pricePerPax || 0,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new CustomEvent(TOUR_INTEREST_EVENT, { detail: payload }));
}

export function clearTourInterest() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(TOUR_INTEREST_EVENT, { detail: null }));
}

export function buildDynamicHints(tour, isEn = false) {
  if (!tour || !tour.title) return [];
  const shortTitle = tour.title.split(':')[0].trim();
  const levelLabel = isEn
    ? tour.difficultyLevel === 3
      ? 'challenging summit'
      : tour.difficultyLevel === 2
        ? 'moderate trekking'
        : 'easy beginner'
    : tour.difficultyLevel === 3
      ? 'chinh phục mạo hiểm'
      : tour.difficultyLevel === 2
        ? 'trekking trung bình'
        : 'nhẹ nhàng cho người mới';

  const hints = [];
  if (tour.location) {
    hints.push(
      isEn
        ? `Trails near ${tour.location}`
        : `Cung đường gần ${tour.location}`
    );
  }
  hints.push(
    isEn
      ? `${tour.durationDays || 2}-day ${levelLabel} like ${shortTitle}`
      : `Tour ${tour.durationDays || 2} ngày ${levelLabel} như ${shortTitle}`
  );
  hints.push(
    isEn
      ? `Similar experience to ${shortTitle}`
      : `Trải nghiệm tương tự ${shortTitle}`
  );
  return hints;
}
