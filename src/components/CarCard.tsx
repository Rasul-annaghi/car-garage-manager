import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CarFront, Gauge, Palette, Pencil, Trash2 } from 'lucide-react';
import type { Car, CarStatus } from '../types/car';
import { formatMileage, getStatusLabel } from '../utils/garage';

interface CarCardProps {
  car: Car;
  onDeleteRequest: (car: Car) => void;
}

const STATUS_STYLES: Record<CarStatus, { dot: string; text: string; bg: string }> = {
  owned: {
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    bg: 'border-emerald-500/25 bg-emerald-500/10',
  },
  wishlist: {
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    bg: 'border-amber-500/25 bg-amber-500/10',
  },
  dream: {
    dot: 'bg-[#E63946]',
    text: 'text-[#ff7580]',
    bg: 'border-[#E63946]/30 bg-[#E63946]/15',
  },
};

export function CarCard({ car, onDeleteRequest }: CarCardProps) {
  const [imageError, setImageError] = useState(false);
  const statusStyle = STATUS_STYLES[car.status];
  const vehicleTitle = `${car.year} ${car.make} ${car.model}`;
  const showImage = Boolean(car.imageUrl && !imageError);

  return (
    <article
      data-testid="car-card"
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#262629] bg-[#161618] transition-colors duration-200 hover:border-white/20"
    >
      {/* 16:10 Image Container with Graceful Placeholder */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#262629] bg-[#0F0F12]">
        {showImage ? (
          <img
            src={car.imageUrl}
            alt={vehicleTitle}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center"
            style={{
              backgroundImage:
                'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.04), transparent 70%)',
            }}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#262629] bg-[#161618] text-[#8A8A8A]">
              <CarFront className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-[#8A8A8A]">
              {car.make} {car.model}
            </span>
          </div>
        )}

        {/* Status badge top-right with explicit text label */}
        <span
          className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${statusStyle.bg} ${statusStyle.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} aria-hidden="true" />
          {getStatusLabel(car.status)}
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8A8A8A]">
              {car.make}
            </p>
            <h3 className="mt-1 truncate text-lg font-extrabold tracking-[-0.02em] text-white">
              {car.model}
            </h3>
          </div>
          <span className="shrink-0 text-sm font-bold tabular-nums text-zinc-300">
            {car.year}
          </span>
        </div>

        {/* Specs Row */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#8A8A8A]">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Gauge className="h-3.5 w-3.5 text-[#E63946]" aria-hidden="true" />
            {formatMileage(car.mileage)}
          </span>
          {car.color && (
            <span className="inline-flex items-center gap-1.5 truncate">
              <Palette className="h-3.5 w-3.5 text-[#8A8A8A]" aria-hidden="true" />
              <span className="truncate">{car.color}</span>
            </span>
          )}
        </div>

        {car.notes && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#8A8A8A]">
            {car.notes}
          </p>
        )}

        {/* Actions */}
        <div className="mt-auto grid w-full grid-cols-2 gap-2.5 border-t border-[#262629] pt-4">
          <Link
            to={`/edit-car/${car.id}`}
            aria-label={`Edit ${vehicleTitle}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#262629] bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Link>
          <button
            type="button"
            onClick={() => onDeleteRequest(car)}
            aria-label={`Delete ${vehicleTitle}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#262629] bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-[#E63946]/40 hover:bg-[#E63946]/15 hover:text-[#ff7580]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}
