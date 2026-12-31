import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useSocket } from './SocketContext.js';
import { useAuth } from './AuthContext.js';

interface CallContextType {
  callActive: boolean;
  incomingCall: {
    from: string;
    callerName: string;
    offer: any;
    isVideo: boolean;
  } | null;
  callPartnerName: string;
  isVideoCall: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isVideoOff: boolean;
  startCall: (targetUserId: string, targetUserName: string, isVideo: boolean) => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { socket } = useSocket();
  const { user } = useAuth();

  const [callActive, setCallActive] = useState(false);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [callPartnerName, setCallPartnerName] = useState('');
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const targetUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('incoming_call', (data) => {
      setIncomingCall(data);
      setCallPartnerName(data.callerName || 'A Student');
      setIsVideoCall(data.isVideo);
    });

    socket.on('call_accepted', async ({ answer }) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        setCallActive(true);
      }
    });

    socket.on('call_rejected', () => {
      alert('Call was declined');
      cleanupCall();
    });

    socket.on('ice_candidate', async ({ candidate }) => {
      if (peerConnectionRef.current && candidate) {
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('Error adding ICE candidate:', e);
        }
      }
    });

    socket.on('call_ended', () => {
      cleanupCall();
    });

    return () => {
      socket.off('incoming_call');
      socket.off('call_accepted');
      socket.off('call_rejected');
      socket.off('ice_candidate');
      socket.off('call_ended');
    };
  }, [socket]);

  const cleanupCall = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }
    setRemoteStream(null);
    setCallActive(false);
    setIncomingCall(null);
    targetUserIdRef.current = null;
    setIsMuted(false);
    setIsVideoOff(false);
  };

  const setupPeerConnection = (targetUserId: string) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('ice_candidate', {
          to: targetUserId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const startCall = async (targetUserId: string, targetUserName: string, isVideo: boolean) => {
    try {
      targetUserIdRef.current = targetUserId;
      setCallPartnerName(targetUserName);
      setIsVideoCall(isVideo);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: isVideo,
      });

      setLocalStream(stream);
      const pc = setupPeerConnection(targetUserId);

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket?.emit('call_user', {
        to: targetUserId,
        offer,
        isVideo,
        callerName: user?.profile?.fullName || 'A Student',
      });

      setCallActive(true);
    } catch (err: any) {
      console.error('Failed to start call:', err);
      alert('Camera/Microphone permission was denied or device not found.');
      cleanupCall();
    }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;

    try {
      const targetUserId = incomingCall.from;
      targetUserIdRef.current = targetUserId;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: incomingCall.isVideo,
      });

      setLocalStream(stream);
      const pc = setupPeerConnection(targetUserId);

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket?.emit('call_accepted', {
        to: targetUserId,
        answer,
      });

      setCallActive(true);
      setIncomingCall(null);
    } catch (err) {
      console.error('Failed to accept call:', err);
      alert('Failed to access media devices.');
      rejectCall();
    }
  };

  const rejectCall = () => {
    if (incomingCall && socket) {
      socket.emit('call_rejected', { to: incomingCall.from });
    }
    setIncomingCall(null);
  };

  const endCall = () => {
    if (targetUserIdRef.current && socket) {
      socket.emit('end_call', { to: targetUserIdRef.current });
    }
    cleanupCall();
  };

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  return (
    <CallContext.Provider
      value={{
        callActive,
        incomingCall,
        callPartnerName,
        isVideoCall,
        localStream,
        remoteStream,
        isMuted,
        isVideoOff,
        startCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleVideo,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};
