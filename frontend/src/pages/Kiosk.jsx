import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  IdCard,
  QrCode,
  Wheat,
  ClipboardList,
  Loader2,
  Printer,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { centreApi, catalogApi, kioskApi } from '../api/endpoints';

const STAGES = ['WELCOME', 'IDENTIFY', 'SERVICE', 'PROCESSING', 'TOKEN'];

export default function Kiosk() {
  const [stage, setStage] = useState('WELCOME');
  const [centres, setCentres] = useState([]);
  const [crops, setCrops] = useState([]);
  const [services, setServices] = useState([]);

  const [identifier, setIdentifier] = useState('');
  const [farmer, setFarmer] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const [selection, setSelection] = useState({ procurementCentre: '', crop: '', quantity: '', service: '' });
  const [result, setResult] = useState(null);
  const [genError, setGenError] = useState('');

  useEffect(() => {
    Promise.all([centreApi.list(), catalogApi.crops(), catalogApi.services()]).then(([c, cr, sv]) => {
      setCentres(c.data.centres);
      setCrops(cr.data.crops);
      setServices(sv.data.services);
      setSelection((s) => ({ ...s, procurementCentre: c.data.centres[0]?._id || '' }));
    });
  }, []);

  const reset = () => {
    setStage('WELCOME');
    setIdentifier('');
    setFarmer(null);
    setVerifyError('');
    setSelection((s) => ({ ...s, crop: '', quantity: '', service: '' }));
    setResult(null);
    setGenError('');
  };

  const handleVerify = async () => {
    setVerifyError('');
    try {
      const { data } = await kioskApi.verify(identifier.trim());
      setFarmer(data.farmer);
      setStage('SERVICE');
    } catch (err) {
      setVerifyError(err.response?.data?.message || 'Farmer not found');
    }
  };

  const handleGenerate = async () => {
    setGenError('');
    setStage('PROCESSING');
    try {
      const { data } = await kioskApi.generateToken({
        farmerId: farmer.farmerId,
        procurementCentre: selection.procurementCentre,
        crop: selection.crop,
        quantity: Number(selection.quantity),
        service: selection.service,
      });
      setResult(data);
      setStage('TOKEN');
    } catch (err) {
      setGenError(err.response?.data?.message || 'Could not generate token');
      setStage('SERVICE');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-field-900 text-white">
      <header className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-wheat-400 text-earth-900">
            <Sprout className="h-6 w-6" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold">Smart Token Kiosk</p>
            <p className="text-xs text-white/50">Farmer Procurement Centre</p>
          </div>
        </div>
        <Link to="/" className="flex items-center gap-1 text-sm text-white/60 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Exit Kiosk
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
        {stage === 'WELCOME' && (
          <div className="text-center">
            <Sprout className="mx-auto h-16 w-16 text-wheat-300" />
            <h1 className="mt-6 font-display text-5xl font-semibold">Welcome, Farmer</h1>
            <p className="mt-3 text-lg text-white/60">Touch below to generate your queue token</p>
            <button onClick={() => setStage('IDENTIFY')} className="btn-wheat mt-10 !px-10 !py-5 text-xl">
              <IdCard className="h-6 w-6" /> Start
            </button>
          </div>
        )}

        {stage === 'IDENTIFY' && (
          <div className="w-full max-w-md">
            <h2 className="text-center font-display text-3xl font-semibold">Enter Farmer ID</h2>
            <p className="mt-2 text-center text-white/50">Or your registered mobile number</p>
            <input
              autoFocus
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="F100001"
              className="mt-6 w-full rounded-xl border-2 border-white/20 bg-white/5 px-5 py-5 text-center text-2xl font-bold tracking-wider text-white placeholder:text-white/30 focus:border-wheat-400 focus:outline-none"
            />
            <button className="mt-4 flex w-full items-center justify-center gap-2 text-sm text-white/50 hover:text-white">
              <QrCode className="h-4 w-4" /> Scan QR instead
            </button>
            {verifyError && <p className="mt-4 rounded-lg bg-red-500/20 px-4 py-2 text-center text-sm text-red-200">{verifyError}</p>}
            <button onClick={handleVerify} disabled={!identifier.trim()} className="btn-wheat mt-8 w-full !py-5 text-xl">
              Verify Farmer
            </button>
          </div>
        )}

        {stage === 'SERVICE' && farmer && (
          <div className="w-full max-w-2xl">
            <div className="mb-6 rounded-xl bg-white/10 px-5 py-4 text-center">
              <p className="text-sm text-white/50">Verified Farmer</p>
              <p className="font-display text-2xl font-semibold">{farmer.fullName}</p>
              <p className="text-sm text-wheat-300">{farmer.farmerId}</p>
            </div>

            <KioskSection title="Select Centre" icon={Sprout}>
              <KioskGrid>
                {centres.map((c) => (
                  <KioskOption
                    key={c._id}
                    selected={selection.procurementCentre === c._id}
                    onClick={() => setSelection((s) => ({ ...s, procurementCentre: c._id }))}
                  >
                    {c.name}
                  </KioskOption>
                ))}
              </KioskGrid>
            </KioskSection>

            <KioskSection title="Select Crop" icon={Wheat}>
              <KioskGrid>
                {crops.map((c) => (
                  <KioskOption
                    key={c._id}
                    selected={selection.crop === c._id}
                    onClick={() => setSelection((s) => ({ ...s, crop: c._id }))}
                  >
                    {c.name}
                  </KioskOption>
                ))}
              </KioskGrid>
            </KioskSection>

            <KioskSection title="Quantity">
              <input
                type="number"
                min="1"
                value={selection.quantity}
                onChange={(e) => setSelection((s) => ({ ...s, quantity: e.target.value }))}
                placeholder="Enter quantity"
                className="w-full rounded-xl border-2 border-white/20 bg-white/5 px-5 py-4 text-xl text-white placeholder:text-white/30 focus:border-wheat-400 focus:outline-none"
              />
            </KioskSection>

            <KioskSection title="Select Service" icon={ClipboardList}>
              <KioskGrid>
                {services.map((s) => (
                  <KioskOption
                    key={s._id}
                    selected={selection.service === s._id}
                    onClick={() => setSelection((sel) => ({ ...sel, service: s._id }))}
                  >
                    {s.name}
                  </KioskOption>
                ))}
              </KioskGrid>
            </KioskSection>

            {genError && <p className="mt-4 rounded-lg bg-red-500/20 px-4 py-2 text-center text-sm text-red-200">{genError}</p>}

            <button
              onClick={handleGenerate}
              disabled={!selection.procurementCentre || !selection.crop || !selection.quantity || !selection.service}
              className="btn-wheat mt-6 w-full !py-5 text-xl"
            >
              Generate Token
            </button>
          </div>
        )}

        {stage === 'PROCESSING' && (
          <div className="text-center">
            <Loader2 className="mx-auto h-14 w-14 animate-spin text-wheat-300" />
            <p className="mt-6 text-xl text-white/70">Calculating your position and estimated wait...</p>
          </div>
        )}

        {stage === 'TOKEN' && result && (
          <div className="w-full max-w-md text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-wheat-300" />
            <p className="mt-4 text-white/60">FARMER PROCUREMENT CENTRE</p>
            <div className="ticket mt-4 bg-white text-earth-900">
              <div className="px-6 py-6">
                <p className="text-sm text-earth-900/50">Farmer: {result.farmer.fullName}</p>
                <p className="text-sm text-earth-900/50">Farmer ID: {result.farmer.farmerId}</p>
                <p className="mt-4 font-token text-6xl font-bold text-field-900">{result.token.tokenNumber}</p>
                <div className="mt-5 grid grid-cols-2 gap-3 text-left text-sm">
                  <div className="rounded-lg bg-field-50 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase text-field-600">Farmers Ahead</p>
                    <p className="font-bold">{result.farmersAhead}</p>
                  </div>
                  <div className="rounded-lg bg-field-50 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase text-field-600">Est. Wait</p>
                    <p className="font-bold">{result.token.estimatedWaitMinutes ?? '—'} min</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-earth-900/50">Counter: To Be Assigned</p>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button onClick={() => window.print()} className="btn-secondary flex-1 !border-white !text-white hover:!bg-white/10">
                <Printer className="h-5 w-5" /> Print Token
              </button>
              <button onClick={reset} className="btn-wheat flex-1">
                <RotateCcw className="h-5 w-5" /> Done
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function KioskSection({ title, icon: Icon, children }) {
  return (
    <div className="mt-6">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/50">
        {Icon && <Icon className="h-4 w-4" />} {title}
      </p>
      {children}
    </div>
  );
}

function KioskGrid({ children }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>;
}

function KioskOption({ selected, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border-2 px-4 py-4 text-base font-semibold transition ${
        selected ? 'border-wheat-400 bg-wheat-400/20 text-wheat-200' : 'border-white/15 bg-white/5 text-white/80 hover:border-white/30'
      }`}
    >
      {children}
    </button>
  );
}
