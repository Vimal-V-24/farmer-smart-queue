import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Radio } from 'lucide-react';
import { queueApi } from '../api/endpoints';
import { useSocket } from '../context/SocketContext';
import TokenTicket from '../components/TokenTicket';
import Loader, { ErrorState } from '../components/Loader';

export default function TokenConfirmation() {
  const { tokenId } = useParams();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    queueApi
      .tokenStatus(tokenId)
      .then(({ data }) => setData(data))
      .catch(() => setError('Could not load this token.'))
      .finally(() => setLoading(false));
  }, [tokenId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket || !data?.token?.procurementCentre?._id) return;
    const centreId = data.token.procurementCentre._id;
    socket.emit('joinCentre', centreId);
    const onUpdate = () => load();
    socket.on('queueUpdated', onUpdate);
    socket.on('etaUpdated', onUpdate);
    socket.on('tokenCalled', onUpdate);
    return () => {
      socket.off('queueUpdated', onUpdate);
      socket.off('etaUpdated', onUpdate);
      socket.off('tokenCalled', onUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, data?.token?.procurementCentre?._id]);

  if (loading) return <Loader full label="Loading your token..." />;
  if (error) return <div className="mx-auto max-w-lg px-4 py-10"><ErrorState message={error} onRetry={load} /></div>;

  const { token, farmersAhead } = data;

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6">
      <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-field-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-field-600">
        <Radio className="h-3.5 w-3.5 animate-pulse" /> Live tracking - updates automatically
      </div>

      <TokenTicket token={token} farmersAhead={farmersAhead} centreName={token.procurementCentre?.name} />

      <div className="card mt-4 text-sm text-earth-900/70">
        <p>
          Farmer: <span className="font-semibold text-earth-900">{token.farmer?.fullName}</span> ({token.farmer?.farmerId})
        </p>
        <p className="mt-1">
          Quantity: <span className="font-semibold text-earth-900">{token.quantity}</span>
        </p>
        <p className="mt-1">
          Joined queue: <span className="font-semibold text-earth-900">{new Date(token.joinedAt).toLocaleTimeString()}</span>
        </p>
      </div>
    </div>
  );
}
