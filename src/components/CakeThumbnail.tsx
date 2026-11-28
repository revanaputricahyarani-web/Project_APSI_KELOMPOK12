import { useState } from 'react';
import { CakeSlice, Cookie, Croissant } from 'lucide-react';
import { CakeCategory } from '../types/bakery';
import { getCakeImageUrl } from '../utils/cakeVisuals';

interface CakeThumbnailProps {
  cakeName: string;
  category?: CakeCategory;
  srcOverride?: string;
  className?: string;
  alt?: string;
}

export function CakeThumbnail({
  cakeName,
  category,
  srcOverride,
  className = 'w-12 h-12 rounded-lg',
  alt,
}: CakeThumbnailProps) {
  const [hasError, setHasError] = useState(false);
  const src = srcOverride || getCakeImageUrl(cakeName, category);

  if (hasError) {
    const Icon =
      category === 'Kue Kering'
        ? Cookie
        : category === 'Kue Bolu'
        ? CakeSlice
        : Croissant;

    return (
      <div
        className={`${className} bg-gradient-to-br from-rose-50 to-amber-50 border border-stone-200 flex items-center justify-center text-rose-700 shrink-0`}
        aria-label={alt || cakeName}
      >
        <Icon className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || `Foto ${cakeName}`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${className} object-cover bg-stone-100 shrink-0`}
    />
  );
}
