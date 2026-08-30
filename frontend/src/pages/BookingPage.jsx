import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Wheat,
  ClipboardList,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { centreApi, catalogApi, bookingApi } from '../api/endpoints';
import Loader, { ErrorState } from '../components/Loader';

const STEPS = ['Centre', 'Crop', 'Quantity', 'Service', 'Slot', 'Confirm'];

const CROWD_STYLES = {
  LOW: 'border-field-300 bg-field-50 text-field-700',
  MEDIUM: 'border-wheat-300 bg-wheat-50 text-wheat-800',
  HIGH: 'border-red-300 bg-red-50 text-red-700',
};

export default function BookingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [centres, setCentres] = useState([]);
  const [crops, setCrops] = useState([]);
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [recommendedSlotId, setRecommendedSlotId] = useState(null);

  const [form, setForm] = useState({
    procurementCentre: '',
    crop: '',
    quantity: '',
    service: '',
    slotId: '',
  });

  useEffect(() => {
    Promise.all([centreApi.list(), catalogApi.crops(), catalogApi.services()])
      .then(([c, cr, sv]) => {
        setCentres(c.data.centres);
        setCrops(cr.data.crops);
        setServices(sv.data.services);
      })
      .catch(() => setError('Could not load booking options. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (step === 4 && form.procurementCentre) {
      centreApi
        .slots(form.procurementCentre)
        .then(({ data }) => {
          setSlots(data.slots);
          setRecommendedSlotId(data.recommendedSlotId);
        })
        .catch(() => setError('Could not load slots for this centre.'));
    }
  }, [step, form.procurementCentre]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const canProceed = () => {
    switch (step) {
      case 0:
        return !!form.procurementCentre;
      case 1:
        return !!form.crop;
      case 2:
        return Number(form.quantity) > 0;
      case 3:
        return !!form.service;
      case 4:
        return !!form.slotId;
      default:
        return true;
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { data } = await bookingApi.create({
        procurementCentre: form.procurementCentre,
        crop: form.crop,
        quantity: Number(form.quantity),
        service: form.service,
        slotId: form.slotId,
      });
      navigate('/dashboard', { state: { bookingCreated: data.booking.bookingId } });
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader full label="Loading booking options..." />;

  const selectedCentre = centres.find((c) => c._id === form.procurementCentre);
  const selectedCrop = crops.find((c) => c._id === form.crop);
  const selectedService = services.find((s) => s._id === form.service);
  const selectedSlot = slots.find((s) => s._id === form.slotId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <span className="label-eyebrow">Token Booking</span>
      <h1 className="mt-1 text-2xl font-semibold text-earth-900">Book your procurement token</h1>

      {/* Stepper */}
      <div className="mt-6 flex items-center gap-1 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                i < step
                  ? 'bg-field-700 text-white'
                  : i === step
                  ? 'bg-wheat-400 text-earth-900'
                  : 'bg-field-100 text-field-400'
              }`}
            >
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && <div className="mx-1 h-0.5 w-6 bg-field-100 sm:w-10" />}
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm font-medium text-field-700">{STEPS[step]}</p>

      {error && <div className="mt-4"><ErrorState message={error} /></div>}

      <div className="card mt-4">
        {step === 0 && (
          <StepGrid>
            {centres.map((c) => (
              <SelectCard
                key={c._id}
                icon={MapPin}
                title={c.name}
                subtitle={`${c.district}, ${c.state}`}
                selected={form.procurementCentre === c._id}
                onClick={() => setForm((f) => ({ ...f, procurementCentre: c._id }))}
              />
            ))}
          </StepGrid>
        )}

        {step === 1 && (
          <StepGrid>
            {(selectedCentre?.supportedCrops?.length ? selectedCentre.supportedCrops : crops).map((c) => (
              <SelectCard
                key={c._id}
                icon={Wheat}
                title={c.name}
                subtitle={`Unit: ${c.unit}`}
                selected={form.crop === c._id}
                onClick={() => setForm((f) => ({ ...f, crop: c._id }))}
              />
            ))}
          </StepGrid>
        )}

        {step === 2 && (
          <div className="max-w-xs">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-earth-900/80">
                Quantity ({selectedCrop?.unit || 'units'})
              </span>
              <input
                type="number"
                min="1"
                className="input-field text-lg"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                placeholder="e.g. 25"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <StepGrid>
            {(selectedCentre?.supportedServices?.length ? selectedCentre.supportedServices : services).map((s) => (
              <SelectCard
                key={s._id}
                icon={ClipboardList}
                title={s.name}
                subtitle={`~${s.avgDurationMinutes} min`}
                selected={form.service === s._id}
                onClick={() => setForm((f) => ({ ...f, service: s._id }))}
              />
            ))}
          </StepGrid>
        )}

        {step === 4 && (
          <div className="space-y-3">
            {recommendedSlotId && (
              <div className="flex items-center gap-2 rounded-lg bg-wheat-50 px-3 py-2 text-xs font-semibold text-wheat-800">
                <Sparkles className="h-3.5 w-3.5" /> We recommend the least crowded slot, marked below.
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {slots.map((s) => (
                <button
                  key={s._id}
                  onClick={() => setForm((f) => ({ ...f, slotId: s._id }))}
                  disabled={s.available === 0}
                  className={`relative rounded-xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    form.slotId === s._id ? 'border-field-700 ring-2 ring-field-200' : CROWD_STYLES[s.crowdLevel]
                  }`}
                >
                  {s._id === recommendedSlotId && (
                    <span className="absolute -top-2 right-3 rounded-full bg-wheat-400 px-2 py-0.5 text-[10px] font-bold text-earth-900">
                      Recommended
                    </span>
                  )}
                  <div className="flex items-center gap-2 font-semibold">
                    <CalendarClock className="h-4 w-4" /> {s.startTime}–{s.endTime}
                  </div>
                  <p className="mt-1 text-xs">
                    {s.bookedCount} / {s.capacity} booked · {s.crowdLevel} crowd
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3 text-sm">
            <SummaryRow label="Centre" value={selectedCentre?.name} />
            <SummaryRow label="Crop" value={selectedCrop?.name} />
            <SummaryRow label="Quantity" value={`${form.quantity} ${selectedCrop?.unit || ''}`} />
            <SummaryRow label="Service" value={selectedService?.name} />
            <SummaryRow label="Slot" value={selectedSlot ? `${selectedSlot.startTime}–${selectedSlot.endTime}` : ''} />
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-between">
        <button onClick={back} disabled={step === 0} className="btn-secondary disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button onClick={next} disabled={!canProceed()} className="btn-primary">
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button onClick={handleSubmit} disabled={submitting} className="btn-primary">
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        )}
      </div>
    </div>
  );
}

function StepGrid({ children }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>;
}

function SelectCard({ icon: Icon, title, subtitle, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
        selected ? 'border-field-700 bg-field-50 ring-2 ring-field-200' : 'border-field-100 hover:border-field-300'
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-field-100 text-field-700">
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block font-semibold text-earth-900">{title}</span>
        <span className="block text-xs text-earth-900/50">{subtitle}</span>
      </span>
    </button>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-field-50 pb-2">
      <span className="text-earth-900/50">{label}</span>
      <span className="font-semibold text-earth-900">{value || '—'}</span>
    </div>
  );
}
