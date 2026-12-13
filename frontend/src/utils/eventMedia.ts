export interface EventVisual {
  photoUrl: string;
  fallbackUrl: string;
  alt: string;
}

const CATEGORY_VISUALS: Record<string, EventVisual> = {
  concert: {
    photoUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
    fallbackUrl: '/images/concert.svg',
    alt: 'Live concert stage lighting',
  },
  conference: {
    photoUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
    fallbackUrl: '/images/conference.svg',
    alt: 'Conference auditorium and speaker stage',
  },
  sports: {
    photoUrl:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80',
    fallbackUrl: '/images/sports.svg',
    alt: 'Stadium arena and track field',
  },
  theatre: {
    photoUrl:
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
    fallbackUrl: '/images/theatre.svg',
    alt: 'Theatre stage and velvet seating',
  },
};

const DEFAULT_VISUAL: EventVisual = {
  photoUrl:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
  fallbackUrl: '/images/default.svg',
  alt: 'Live event gathering',
};

export function getEventVisual(category: string): EventVisual {
  const key = category.trim().toLowerCase();
  return CATEGORY_VISUALS[key] ?? DEFAULT_VISUAL;
}
