import React, { useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { useCall } from '../../context/CallContext.js';

export const WebRTCCallModal: React.FC = () => {
  const {
    callActive,
    incomingCall,
    callPartnerName,
    isVideoCall,
    localStream,
    remoteStream,
    isMuted,
    isVideoOff,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // If there's an incoming call prompt
  if (incomingCall && !callActive) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
        <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-sm w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto animate-pulse">
            <Phone className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">{incomingCall.callerName}</h3>
            <p className="text-xs text-slate-500 mt-1">
              Incoming {incomingCall.isVideo ? 'Video' : 'Voice'} Call from Mohan Babu University peer
            </p>
          </div>
          <div className="flex items-center justify-center space-x-4 pt-2">
            <button
              onClick={rejectCall}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-200 transition"
              title="Decline Call"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
            <button
              onClick={acceptCall}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200 transition animate-bounce"
              title="Accept Call"
            >
              <Phone className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active call view
  if (!callActive) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 text-white rounded-3xl overflow-hidden shadow-2xl border border-slate-800 max-w-4xl w-full flex flex-col h-[600px]">
        {/* Call header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-200">{callPartnerName}</h3>
            <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Connected (WebRTC P2P)
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {isVideoCall ? 'Video Call' : 'Voice Call'}
          </span>
        </div>

        {/* Video streams container */}
        <div className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-hidden">
          {/* Remote video */}
          {isVideoCall ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center space-y-3">
              <div className="w-24 h-24 rounded-full bg-indigo-600/30 text-indigo-400 border border-indigo-500/50 flex items-center justify-center mx-auto text-2xl font-bold">
                {callPartnerName.charAt(0)}
              </div>
              <p className="text-sm text-slate-400">Audio call in progress...</p>
            </div>
          )}

          {/* Local picture-in-picture video */}
          {isVideoCall && (
            <div className="absolute bottom-4 right-4 w-40 h-28 bg-slate-800 rounded-2xl overflow-hidden shadow-xl border-2 border-slate-700">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Controls bar */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-center space-x-6">
          <button
            onClick={toggleMute}
            className={`p-3.5 rounded-full text-white transition ${
              isMuted ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-800 hover:bg-slate-700'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {isVideoCall && (
            <button
              onClick={toggleVideo}
              className={`p-3.5 rounded-full text-white transition ${
                isVideoOff ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-800 hover:bg-slate-700'
              }`}
              title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
          )}

          <button
            onClick={endCall}
            className="p-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/50 transition"
            title="End Call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
