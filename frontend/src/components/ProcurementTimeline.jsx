import { CheckCircle2, Circle } from 'lucide-react';

const STAGES = [
  'REGISTERED',
  'ARRIVED',
  'VERIFICATION',
  'QUALITY_CHECK',
  'WEIGHING',
  'PROCUREMENT_APPROVED',
  'PROCUREMENT_COMPLETED',
  'PAYMENT_PROCESSING',
  'PAYMENT_COMPLETED',
];

function label(stage) {
  return stage
    .split('_')
    .map((w) => w[0] + w.slice(1).toLowerCase())
    .join(' ');
}

export default function ProcurementTimeline({ currentStage }) {
  const currentIdx = STAGES.indexOf(currentStage);
  const isRejected = currentStage === 'REJECTED';

  return (
    <div className="card">
      <h3 className="mb-4 text-base font-semibold text-earth-900">Procurement Status</h3>
      {isRejected ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          This procurement was rejected. Please contact centre staff for details.
        </p>
      ) : (
        <ol className="relative ml-3 space-y-5 border-l-2 border-field-100 pl-6">
          {STAGES.map((stage, idx) => {
            const done = idx <= currentIdx;
            const active = idx === currentIdx;
            return (
              <li key={stage} className="relative">
                <span
                  className={`absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full ${
                    done ? 'bg-field-700 text-white' : 'bg-white text-field-200'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                </span>
                <p
                  className={`text-sm ${
                    active
                      ? 'font-bold text-field-800'
                      : done
                      ? 'font-medium text-earth-900/70'
                      : 'text-earth-900/40'
                  }`}
                >
                  {label(stage)}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
