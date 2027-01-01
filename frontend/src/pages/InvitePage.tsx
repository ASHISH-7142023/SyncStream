import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

/**
 * Resolves shareable room invite links (/invite/:roomId), joins the user, and opens the room.
 */
const InvitePage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('invite');
  const navigate = useNavigate();
  const { addToast } = useToast();
  const outletContext = useOutletContext<{ fetchRooms?: () => Promise<void> } | null>();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const navigateRef = useRef(navigate);
  const addToastRef = useRef(addToast);
  const fetchRoomsRef = useRef(outletContext?.fetchRooms);

  useEffect(() => {
    navigateRef.current = navigate;
    addToastRef.current = addToast;
    fetchRoomsRef.current = outletContext?.fetchRooms;
  }, [navigate, addToast, outletContext?.fetchRooms]);

  useEffect(() => {
    if (!roomId) {
      setErrorMsg('Invalid invite link.');
      return;
    }

    let cancelled = false;

    const acceptInvite = async () => {
      try {
        await api.post(`/api/rooms/${roomId}/join`, inviteCode ? { inviteCode } : undefined);
        if (fetchRoomsRef.current) {
          await fetchRoomsRef.current();
        }
        if (!cancelled) {
          addToastRef.current('Joined room successfully!', 'success');
          navigateRef.current(`/rooms/${roomId}`, { replace: true });
        }
      } catch (err: any) {
        if (!cancelled) {
          const msg =
            err?.response?.data?.message ||
            (err?.response?.status === 404
              ? 'This room invite link is invalid or the room no longer exists.'
              : 'Unable to join this room.');
          setErrorMsg(msg);
        }
      }
    };

    acceptInvite();
    return () => {
      cancelled = true;
    };
  }, [roomId, inviteCode]);

  if (errorMsg) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0f111a] p-6 text-white">
        <div className="max-w-md w-full bg-[#151723] border border-white/10 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 mx-auto rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
            <i className="fa-solid fa-link-slash text-lg"></i>
          </div>
          <h2 className="text-xl font-bold">Invite Unavailable</h2>
          <p className="text-base text-gray-300">{errorMsg}</p>
          <button
            type="button"
            onClick={() => navigate('/rooms', { replace: true })}
            className="px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-base font-semibold text-white transition-colors cursor-pointer"
          >
            Browse Rooms
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex items-center justify-center bg-[#0f111a] text-white">
      <div className="space-y-4 text-center">
        <div className="w-10 h-10 border-4 border-[#7c3aed] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-base text-[#cbd5e1]">Joining room via invite...</p>
      </div>
    </div>
  );
};

export default InvitePage;
