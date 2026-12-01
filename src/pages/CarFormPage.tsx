import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGarageCars } from '../hooks/useGarageCars';
import { AppHeader } from '../components/AppHeader';
import { FirebaseSetupBanner } from '../components/FirebaseSetupBanner';
import type { CarFormValues, CarStatus, CarValidationErrors } from '../types/car';
import {
  CAR_CONSTRAINTS,
  EMPTY_CAR_FORM,
  carToFormValues,
  hasValidationErrors,
  sanitizeCarPayload,
  validateCarForm,
} from '../utils/garage';

export function CarFormPage() {
  const { carId } = useParams<{ carId: string }>();
  const isEditing = Boolean(carId);
  const navigate = useNavigate();
  const { isConfigured } = useAuth();
  const { showToast } = useToast();
  const { addCar, updateCar, fetchCarById } = useGarageCars();

  const [values, setValues] = useState<CarFormValues>(EMPTY_CAR_FORM);
  const [errors, setErrors] = useState<CarValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loadingCar, setLoadingCar] = useState<boolean>(isEditing);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [previewFailed, setPreviewFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!isEditing || !carId) {
      setLoadingCar(false);
      return;
    }

    let cancelled = false;
    setLoadingCar(true);
    setNotFound(false);

    fetchCarById(carId)
      .then((car) => {
        if (cancelled) return;
        if (!car) {
          setNotFound(true);
        } else {
          setValues(carToFormValues(car));
          setPreviewFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSubmitError('Unable to load this vehicle right now. Please return to your dashboard.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCar(false);
      });

    return () => {
      cancelled = true;
    };
  }, [carId, isEditing, fetchCarById]);

  const updateField = <K extends keyof CarFormValues>(field: K, value: CarFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (field === 'imageUrl') {
      setPreviewFailed(false);
    }
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validateCarForm(values);
    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    const payload = sanitizeCarPayload(values);
    setSubmitting(true);
    try {
      if (isEditing && carId) {
        await updateCar(carId, payload);
        showToast(`${payload.year} ${payload.make} ${payload.model} updated.`, 'success');
      } else {
        await addCar(payload);
        showToast(`${payload.year} ${payload.make} ${payload.model} added to your garage.`, 'success');
      }
      navigate('/dashboard', { replace: true });
    } catch {
      setSubmitError('Could not save this vehicle. Check your details and try again.');
      showToast('Failed to save vehicle.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const trimmedImageUrl = values.imageUrl.trim();
  const canShowPreview =
    trimmedImageUrl !== '' &&
    CAR_CONSTRAINTS.IMAGE_URL_PATTERN.test(trimmedImageUrl) &&
    !previewFailed;

  return (
    <div className="min-h-[100svh] bg-[#0B0B0D] text-white">
      {!isConfigured && <FirebaseSetupBanner />}
      <AppHeader />

      <main className="mx-auto max-w-[680px] px-5 py-10 sm:px-8 sm:py-12">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A8A8A] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mt-6">
          <h1 className="headline-tight text-3xl font-black text-white sm:text-4xl">
            {isEditing ? 'Edit Car' : 'Add a Car'}
          </h1>
          <p className="mt-1.5 text-sm text-[#8A8A8A]">
            {isEditing
              ? 'Update vehicle specifications, status, photo URL, or notes.'
              : 'Add a new vehicle to your garage collection.'}
          </p>
        </div>

        {loadingCar ? (
          <div className="mt-8 space-y-5">
            <div className="aspect-[16/10] w-full animate-pulse rounded-2xl border border-[#262629] bg-[#161618]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-12 animate-pulse rounded-xl bg-[#161618]" />
              <div className="h-12 animate-pulse rounded-xl bg-[#161618]" />
            </div>
          </div>
        ) : notFound ? (
          <div className="mt-8 rounded-2xl border border-[#262629] bg-[#161618] p-8 text-center">
            <h2 className="text-lg font-bold text-white">Vehicle not found</h2>
            <p className="mt-2 text-sm text-[#8A8A8A]">
              This vehicle may have been deleted or does not belong to your account.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-[#E63946] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#D62F3C]"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#E63946]/35 bg-[#E63946]/10 px-4 py-3 text-sm text-[#ff9aa2]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946]" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Photo Preview & Image URL */}
            <div>
              <span className="block text-xs font-semibold text-zinc-200">Photo</span>
              <div className="mt-2 overflow-hidden rounded-2xl border border-dashed border-[#262629] bg-[#161618]/70">
                {canShowPreview ? (
                  <div className="aspect-[16/10] w-full bg-[#0F0F12]">
                    <img
                      src={trimmedImageUrl}
                      alt="Vehicle preview"
                      referrerPolicy="no-referrer"
                      onError={() => setPreviewFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                    <ImageIcon className="h-7 w-7 text-[#6E6E73]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-white">
                      {previewFailed ? 'Preview unavailable for this URL' : 'Add a photo URL below'}
                    </p>
                    <p className="mt-1 text-xs text-[#8A8A8A]">
                      Paste a direct HTTPS image link · File uploads arrive in Step 2
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3">
                <label htmlFor="car-image-url" className="block text-xs font-semibold text-zinc-300">
                  Image URL
                </label>
                <input
                  id="car-image-url"
                  type="url"
                  value={values.imageUrl}
                  onChange={(e) => updateField('imageUrl', e.target.value)}
                  placeholder="https://example.com/porsche-911.jpg"
                  aria-invalid={Boolean(errors.imageUrl)}
                  aria-describedby={errors.imageUrl ? 'car-image-url-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.imageUrl
                      ? 'border-[#E63946]'
                      : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.imageUrl && (
                  <p id="car-image-url-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.imageUrl}
                  </p>
                )}
              </div>
            </div>

            {/* Make & Model */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="car-make" className="block text-xs font-semibold text-zinc-200">
                  Make <span className="text-[#E63946]">*</span>
                </label>
                <input
                  id="car-make"
                  type="text"
                  required
                  maxLength={CAR_CONSTRAINTS.MAKE_MAX}
                  value={values.make}
                  onChange={(e) => updateField('make', e.target.value)}
                  placeholder="e.g. Porsche, BMW, Ferrari..."
                  aria-invalid={Boolean(errors.make)}
                  aria-describedby={errors.make ? 'car-make-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.make ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.make && (
                  <p id="car-make-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.make}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="car-model" className="block text-xs font-semibold text-zinc-200">
                  Model <span className="text-[#E63946]">*</span>
                </label>
                <input
                  id="car-model"
                  type="text"
                  required
                  maxLength={CAR_CONSTRAINTS.MODEL_MAX}
                  value={values.model}
                  onChange={(e) => updateField('model', e.target.value)}
                  placeholder="e.g. 911 GT3, M3 Competition..."
                  aria-invalid={Boolean(errors.model)}
                  aria-describedby={errors.model ? 'car-model-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.model ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.model && (
                  <p id="car-model-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.model}
                  </p>
                )}
              </div>
            </div>

            {/* Year & Color */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="car-year" className="block text-xs font-semibold text-zinc-200">
                  Year <span className="text-[#E63946]">*</span>
                </label>
                <input
                  id="car-year"
                  type="number"
                  inputMode="numeric"
                  required
                  min={CAR_CONSTRAINTS.YEAR_MIN}
                  max={CAR_CONSTRAINTS.YEAR_MAX}
                  value={values.year}
                  onChange={(e) => updateField('year', e.target.value)}
                  placeholder="e.g. 2024"
                  aria-invalid={Boolean(errors.year)}
                  aria-describedby={errors.year ? 'car-year-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm tabular-nums text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.year ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.year && (
                  <p id="car-year-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.year}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="car-color" className="block text-xs font-semibold text-zinc-200">
                  Color
                </label>
                <input
                  id="car-color"
                  type="text"
                  maxLength={CAR_CONSTRAINTS.COLOR_MAX}
                  value={values.color}
                  onChange={(e) => updateField('color', e.target.value)}
                  placeholder="e.g. Gentian Blue Metallic"
                  aria-invalid={Boolean(errors.color)}
                  aria-describedby={errors.color ? 'car-color-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.color ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.color && (
                  <p id="car-color-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.color}
                  </p>
                )}
              </div>
            </div>

            {/* Mileage & Status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="car-mileage" className="block text-xs font-semibold text-zinc-200">
                  Mileage (km)
                </label>
                <input
                  id="car-mileage"
                  type="number"
                  inputMode="numeric"
                  min={CAR_CONSTRAINTS.MILEAGE_MIN}
                  max={CAR_CONSTRAINTS.MILEAGE_MAX}
                  value={values.mileage}
                  onChange={(e) => updateField('mileage', e.target.value)}
                  placeholder="e.g. 12400"
                  aria-invalid={Boolean(errors.mileage)}
                  aria-describedby={errors.mileage ? 'car-mileage-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm tabular-nums text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                    errors.mileage ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                />
                {errors.mileage && (
                  <p id="car-mileage-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.mileage}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="car-status" className="block text-xs font-semibold text-zinc-200">
                  Status <span className="text-[#E63946]">*</span>
                </label>
                <select
                  id="car-status"
                  required
                  value={values.status}
                  onChange={(e) => updateField('status', e.target.value as CarStatus)}
                  aria-invalid={Boolean(errors.status)}
                  aria-describedby={errors.status ? 'car-status-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white transition-colors focus:outline-none ${
                    errors.status ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                  }`}
                >
                  <option value="owned">Owned</option>
                  <option value="wishlist">Wishlist</option>
                  <option value="dream">Dream</option>
                </select>
                {errors.status && (
                  <p id="car-status-error" className="mt-1.5 text-xs text-[#ff7580]">
                    {errors.status}
                  </p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="car-notes" className="block text-xs font-semibold text-zinc-200">
                  Notes
                </label>
                <span className="text-[11px] tabular-nums text-[#6E6E73]">
                  {values.notes.length} / {CAR_CONSTRAINTS.NOTES_MAX}
                </span>
              </div>
              <textarea
                id="car-notes"
                rows={4}
                maxLength={CAR_CONSTRAINTS.NOTES_MAX}
                value={values.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Add notes about modifications, provenance, condition, or dream spec..."
                aria-invalid={Boolean(errors.notes)}
                aria-describedby={errors.notes ? 'car-notes-error' : undefined}
                className={`mt-1.5 block w-full resize-y rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
                  errors.notes ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
                }`}
              />
              {errors.notes && (
                <p id="car-notes-error" className="mt-1.5 text-xs text-[#ff7580]">
                  {errors.notes}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_28px_rgba(230,57,70,0.45)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>
                  {submitting
                    ? isEditing
                      ? 'Saving changes…'
                      : 'Adding to garage…'
                    : isEditing
                      ? 'Save Changes'
                      : 'Add to Garage'}
                </span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
