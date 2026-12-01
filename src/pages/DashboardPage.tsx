import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  CarFront,
  CheckCircle2,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGarageCars } from '../hooks/useGarageCars';
import { AppHeader } from '../components/AppHeader';
import { FirebaseSetupBanner } from '../components/FirebaseSetupBanner';
import { CarCard } from '../components/CarCard';
import { CarCardSkeleton } from '../components/CarCardSkeleton';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Car, CarSortOption, CarStatusFilter } from '../types/car';
import {
  computeGarageStats,
  filterAndSortCars,
  getUserFirstName,
} from '../utils/garage';

const STATUS_CHIPS: { value: CarStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'dream', label: 'Dream' },
];

export function DashboardPage() {
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();
  const { cars, loading, error, deleteCar } = useGarageCars();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CarStatusFilter>('all');
  const [sortBy, setSortBy] = useState<CarSortOption>('newest');
  const [carPendingDelete, setCarPendingDelete] = useState<Car | null>(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => computeGarageStats(cars), [cars]);
  const visibleCars = useMemo(
    () => filterAndSortCars(cars, searchQuery, statusFilter, sortBy),
    [cars, searchQuery, statusFilter, sortBy],
  );

  const firstName = getUserFirstName(user?.displayName, user?.email);

  const handleConfirmDelete = async () => {
    if (!carPendingDelete) return;
    setDeleting(true);
    const label = `${carPendingDelete.year} ${carPendingDelete.make} ${carPendingDelete.model}`;
    try {
      await deleteCar(carPendingDelete.id);
      showToast(`${label} removed from your garage.`, 'success');
      setCarPendingDelete(null);
    } catch {
      showToast('Failed to delete vehicle. Please try again.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all';

  return (
    <div className="min-h-[100svh] bg-[#0B0B0D] text-white">
      {!isConfigured && <FirebaseSetupBanner />}
      <AppHeader />

      <main className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
        {/* Page Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="headline-tight text-3xl font-black text-white sm:text-4xl">
              Your garage
            </h1>
            <p className="mt-1.5 text-sm text-[#8A8A8A]">
              Welcome back, {firstName}. Here&apos;s what&apos;s in your collection today.
            </p>
          </div>
          <Link
            to="/add-car"
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap rounded-full bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.4)] sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add car</span>
          </Link>
        </div>

        {/* Summary Row: 4 Metric Cards */}
        <section
          aria-label="Collection summary"
          className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-[#262629] bg-[#161618] p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8A8A8A]">
              <CarFront className="h-4 w-4 text-[#E63946]" aria-hidden="true" />
              <span>Total</span>
            </div>
            <p
              data-testid="stat-total"
              className="mt-3 text-3xl font-extrabold tabular-nums tracking-[-0.03em] text-white"
            >
              {loading ? '—' : stats.total}
            </p>
            <p className="mt-1 text-xs text-[#6E6E73]">vehicles</p>
          </div>

          <div className="rounded-2xl border border-[#262629] bg-[#161618] p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8A8A8A]">
              <CheckCircle2 className="h-4 w-4 text-[#E63946]" aria-hidden="true" />
              <span>Owned</span>
            </div>
            <p
              data-testid="stat-owned"
              className="mt-3 text-3xl font-extrabold tabular-nums tracking-[-0.03em] text-white"
            >
              {loading ? '—' : stats.owned}
            </p>
            <p className="mt-1 text-xs text-[#6E6E73]">in your bay</p>
          </div>

          <div className="rounded-2xl border border-[#262629] bg-[#161618] p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8A8A8A]">
              <Bookmark className="h-4 w-4 text-[#E63946]" aria-hidden="true" />
              <span>Wishlist</span>
            </div>
            <p
              data-testid="stat-wishlist"
              className="mt-3 text-3xl font-extrabold tabular-nums tracking-[-0.03em] text-white"
            >
              {loading ? '—' : stats.wishlist}
            </p>
            <p className="mt-1 text-xs text-[#6E6E73]">shortlisted</p>
          </div>

          <div className="rounded-2xl border border-[#262629] bg-[#161618] p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8A8A8A]">
              <Star className="h-4 w-4 text-[#E63946]" aria-hidden="true" />
              <span>Dream</span>
            </div>
            <p
              data-testid="stat-dream"
              className="mt-3 text-3xl font-extrabold tabular-nums tracking-[-0.03em] text-white"
            >
              {loading ? '—' : stats.dream}
            </p>
            <p className="mt-1 text-xs text-[#6E6E73]">aspirations</p>
          </div>
        </section>

        {/* Toolbar: Search, Status Filter Chips, Sort Dropdown */}
        <section
          aria-label="Filter and sort vehicles"
          className="mt-10 flex flex-col gap-4 border-b border-[#262629] pb-6 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Search Input */}
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="garage-search" className="sr-only">
              Search cars by make or model
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]"
              aria-hidden="true"
            />
            <input
              id="garage-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search make or model…"
              className="block w-full rounded-full border border-[#262629] bg-[#161618] py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#6E6E73] transition-colors focus:border-[#E63946] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8A8A8A] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filter Chips & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start lg:justify-end">
            <div
              role="group"
              aria-label="Filter by vehicle status"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STATUS_CHIPS.map((chip) => {
                const active = statusFilter === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(chip.value)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#E63946] text-white'
                        : 'border border-[#262629] bg-[#161618] text-[#8A8A8A] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="garage-sort" className="text-xs font-medium text-[#8A8A8A]">
                Sort
              </label>
              <select
                id="garage-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CarSortOption)}
                className="rounded-full border border-[#262629] bg-[#161618] px-4 py-2 text-xs font-semibold text-white transition-colors focus:border-[#E63946] focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="year">Year</option>
                <option value="make">Make A–Z</option>
              </select>
            </div>
          </div>
        </section>

        {/* Main Content Grid / States */}
        <section aria-label="Vehicles" className="mt-8">
          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E63946]/35 bg-[#E63946]/10 p-5 text-sm text-[#ff9aa2]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#E63946]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Couldn&apos;t sync your garage</p>
                <p className="mt-1 text-xs leading-relaxed text-[#ff9aa2]">{error}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <CarCardSkeleton />
              <CarCardSkeleton />
              <CarCardSkeleton />
            </div>
          ) : cars.length === 0 ? (
            /* Empty Garage State matching screenshot */
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#262629]/70 bg-[#111111]/40 px-6 py-20 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#262629] bg-[#161618] text-[#8A8A8A]">
                <CarFront className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-lg font-bold tracking-[-0.02em] text-white">
                Your garage is empty
              </h2>
              <p className="mt-2 max-w-xs text-sm text-[#8A8A8A]">
                Add your first car to start building your collection.
              </p>
              <Link
                to="/add-car"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.4)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add your first car</span>
              </Link>
            </div>
          ) : visibleCars.length === 0 ? (
            /* Filtered Empty State */
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#262629] bg-[#161618]/50 px-6 py-16 text-center">
              <p className="text-base font-bold text-white">No matching vehicles</p>
              <p className="mt-1.5 text-sm text-[#8A8A8A]">
                No cars match your current search or status filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="mt-5 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/10"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCars.map((car) => (
                <CarCard key={car.id} car={car} onDeleteRequest={setCarPendingDelete} />
              ))}
            </div>
          )}
        </section>
      </main>

      <ConfirmDialog
        open={Boolean(carPendingDelete)}
        title={
          carPendingDelete
            ? `Delete ${carPendingDelete.year} ${carPendingDelete.make} ${carPendingDelete.model}?`
            : 'Delete vehicle?'
        }
        description="This permanently removes the vehicle from your garage collection. This action cannot be undone."
        confirmLabel="Delete vehicle"
        cancelLabel="Keep vehicle"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setCarPendingDelete(null);
        }}
      />
    </div>
  );
}
