import React, { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';
import { FaPhoneSlash, FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash } from 'react-icons/fa';

const VideoCall = ({ socket, chatId, isInitiator, onEndCall }) => {
  const [stream, setStream] = useState(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [callerSignal, setCallerSignal] = useState(null);
  
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const myVideo = useRef();
  const userVideo = useRef();
  const connectionRef = useRef();

  useEffect(() => {
    // 1. Get User Media
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((currentStream) => {
        setStream(currentStream);
        if (myVideo.current) {
          myVideo.current.srcObject = currentStream;
        }

        // If I am the initiator, send a call request
        if (isInitiator) {
          initiateCall(currentStream);
        }
      });

    // 2. Listen for incoming signaling data
    socket.on('call_user', (data) => {
      // Receiver gets this
      setCallerSignal(data.signal);
    });

    socket.on('call_accepted', (signal) => {
      // Initiator gets this when receiver answers
      setCallAccepted(true);
      connectionRef.current.signal(signal);
    });

    socket.on('end_call', () => {
       leaveCall(false);
    });

    return () => {
      socket.off('call_user');
      socket.off('call_accepted');
      socket.off('end_call');
      // Cleanup streams
      if (stream) {
         stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const initiateCall = (currentStream) => {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream: currentStream,
    });

    peer.on('signal', (data) => {
      socket.emit('call_user', {
        room: chatId,
        signalData: data
      });
    });

    peer.on('stream', (currentStream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    connectionRef.current = peer;
  };

  const answerCall = () => {
    setCallAccepted(true);
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream: stream,
    });

    peer.on('signal', (data) => {
      socket.emit('answer_call', { signal: data, room: chatId });
    });

    peer.on('stream', (currentStream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    peer.signal(callerSignal);
    connectionRef.current = peer;
  };

  const leaveCall = (emitEvent = true) => {
    if(emitEvent) socket.emit('end_call', { room: chatId });
    if (connectionRef.current) connectionRef.current.destroy();
    if (stream) stream.getTracks().forEach(track => track.stop());
    onEndCall();
  };

  const toggleMute = () => {
    if (stream) {
      stream.getAudioTracks()[0].enabled = isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks()[0].enabled = isVideoOff;
      setIsVideoOff(!isVideoOff);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col items-center justify-center animate-fadeIn">
      
      {/* HEADER */}
      <div className="absolute top-6 text-white text-center w-full">
        <h2 className="text-2xl font-bold">Teleconsultation Room</h2>
        {isInitiator && !callAccepted && <p className="text-gray-400 animate-pulse">Waiting for the other person to join...</p>}
      </div>

      {/* VIDEO GRID */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-center p-8 w-full max-w-6xl h-3/4">
        {/* Local Video */}
        <div className="relative bg-gray-800 rounded-xl overflow-hidden shadow-xl border border-gray-700 w-full md:w-1/2 aspect-video flex-shrink-0 flex items-center justify-center">
          {stream ? (
            <video playsInline muted ref={myVideo} autoPlay className="w-full h-full object-cover transform scale-x-[-1]" />
          ) : (
            <div className="text-white flex flex-col items-center"><FaVideoSlash className="text-4xl mb-4" /> <p>Camera Loading...</p></div>
          )}
          <span className="absolute bottom-4 left-4 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm font-semibold">You</span>
        </div>

        {/* Remote Video OR Incoming Call Prompt */}
        <div className="relative bg-gray-800 rounded-xl overflow-hidden shadow-xl border border-gray-700 w-full md:w-1/2 aspect-video flex-shrink-0 flex items-center justify-center">
          {callAccepted ? (
             <video playsInline ref={userVideo} autoPlay className="w-full h-full object-cover" />
          ) : (
            callerSignal && !isInitiator ? (
              <div className="text-white text-center flex flex-col items-center p-6 bg-gray-900 bg-opacity-50 rounded-lg">
                <FaVideo className="text-blue-500 text-5xl mb-4 animate-bounce" />
                <h3 className="text-xl font-bold mb-6">Incoming Video Call</h3>
                <button onClick={answerCall} className="bg-green-600 text-white px-8 py-3 rounded-full font-bold hover:bg-green-700 transition shadow-lg w-full">
                  Answer
                </button>
              </div>
            ) : (
              <div className="text-gray-500 font-medium">Waiting for remote connection...</div>
            )
          )}
           {callAccepted && <span className="absolute bottom-4 left-4 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm font-semibold">Other Person</span>}
        </div>
      </div>

      {/* CONTROLS */}
      <div className="absolute bottom-10 flex space-x-6">
         <button onClick={toggleMute} className={`p-4 rounded-full flex items-center justify-center shadow-lg transition ${isMuted ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-gray-700 text-white hover:bg-gray-600'}`}>
            {isMuted ? <FaMicrophoneSlash className="text-xl" /> : <FaMicrophone className="text-xl" />}
         </button>
         
         <button onClick={leaveCall} className="bg-red-600 p-4 rounded-full flex items-center justify-center shadow-red-500/50 shadow-lg text-white hover:bg-red-700 transition w-16 h-16">
            <FaPhoneSlash className="text-2xl" />
         </button>

         <button onClick={toggleVideo} className={`p-4 rounded-full flex items-center justify-center shadow-lg transition ${isVideoOff ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-gray-700 text-white hover:bg-gray-600'}`}>
             {isVideoOff ? <FaVideoSlash className="text-xl" /> : <FaVideo className="text-xl" />}
         </button>
      </div>

    </div>
  );
};

export default VideoCall;
