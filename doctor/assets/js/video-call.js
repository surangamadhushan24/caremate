let jitsiApi = null;
let currentAppointmentId = null;
let currentVideoCallId = null;

const VIDEO_CALL_WINDOW_MS = 60 * 60 * 1000;

function isVideoCallAvailable(appointmentStart) {
    const startTime = Number(appointmentStart);
    const now = Date.now();
    return Number.isFinite(startTime) &&
        now >= startTime &&
        now <= startTime + VIDEO_CALL_WINDOW_MS;
}

function createVideoCallButton(appointmentId, appointmentDate, label) {
    const startTime = new Date(appointmentDate).getTime();
    const enabled = isVideoCallAvailable(startTime);
    return `<button class="btn btn-sm btn-primary appointment-video-call" data-appointment-start="${startTime}" onclick="startVideoCall('${appointmentId}', ${startTime})" ${enabled ? '' : 'disabled'} title="${enabled ? 'Start video call' : 'Available from the appointment time until one hour later'}">${label}</button>`;
}

function refreshVideoCallButtons() {
    document.querySelectorAll('.appointment-video-call').forEach(button => {
        const enabled = isVideoCallAvailable(button.dataset.appointmentStart);
        button.disabled = !enabled;
        button.title = enabled
            ? 'Start video call'
            : 'Available from the appointment time until one hour later';
    });
}

setInterval(refreshVideoCallButtons, 30000);

async function startVideoCall(appointmentId, appointmentStart) {
    try {
        if (!appointmentId || !Number.isFinite(Number(appointmentId))) {
            throw new Error('Invalid appointment ID');
        }
        if (!isVideoCallAvailable(appointmentStart)) {
            throw new Error('The video call is available only from the appointment start time until one hour later.');
        }
        currentAppointmentId = appointmentId;

        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found. Please log in again.');
        }

        // Check WebRTC support
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('WebRTC is not supported in this browser.');
        }

        let response = await fetch(`http://localhost:8080/api/video-calls/appointment/${appointmentId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 404) {
            response = await fetch('http://localhost:8080/api/video-calls', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ appointmentId: Number(appointmentId) })
            });
        }

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP ${response.status}: Failed to load video call`);
        }

        const result = await response.json();
        const videoCallData = result.data || result;
        if (result.success === false || !videoCallData.roomId || !videoCallData.videoCallId) {
            throw new Error('Invalid video call data received from server');
        }

        currentVideoCallId = videoCallData.videoCallId;

        // Initialize Jitsi Meet
        await initJitsiMeet(videoCallData.roomId);

        // Show video call modal
        const videoCallModal = new bootstrap.Modal(document.getElementById('videoCallModal'));
        videoCallModal.show();

    } catch (error) {
        console.error('Error starting video call:', error);
        alert(`Failed to start video call: ${error.message}`);
    }
}

async function initJitsiMeet(roomId) {
    try {
        if (!roomId) {
            throw new Error('Missing required parameter: roomId');
        }

        const container = document.querySelector("#video-call-container");
        if (!container) {
            throw new Error('Video call container not found');
        }

        container.innerHTML = '';

        const script = document.createElement('script');
        script.src = 'https://meet.jit.si/external_api.js';
        script.async = true;
        document.body.appendChild(script);

        return new Promise((resolve, reject) => {
            script.onload = () => {
                try {
                    const domain = 'meet.jit.si';
                    const options = {
                        roomName: roomId,
                        width: '100%',
                        height: 600,
                        parentNode: container,
                        configOverwrite: {
                            startWithAudioMuted: true,
                            startWithVideoMuted: true,
                        },
                        interfaceConfigOverwrite: {
                            TOOLBAR_BUTTONS: [
                                'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
                                'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
                                'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
                                'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
                                'tileview', 'download', 'help', 'mute-everyone', 'security'
                            ],
                        },
                        userInfo: {
                            displayName: currentUser ? currentUser.name : 'Doctor'
                        }
                    };

                    jitsiApi = new window.JitsiMeetExternalAPI(domain, options);

                    jitsiApi.addEventListener('participantLeft', () => {
                        endVideoCall();
                    });

                    resolve();
                } catch (error) {
                    reject(error);
                }
            };

            script.onerror = () => {
                reject(new Error('Failed to load Jitsi Meet External API'));
            };
        });
    } catch (error) {
        console.error('Jitsi Meet initialization error:', error);
        throw error;
    }
}

async function endVideoCall() {
    try {
        if (jitsiApi) {
            jitsiApi.dispose();
            jitsiApi = null;
        }
        if (currentVideoCallId) {
            const response = await fetch(`http://localhost:8080/api/video-calls/${currentVideoCallId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify('ENDED')
            });
            if (!response.ok) {
                throw new Error('Failed to update call status');
            }
        }
    } catch (error) {
        console.error('Error ending call:', error);
    } finally {
        currentAppointmentId = null;
        currentVideoCallId = null;
        const container = document.querySelector("#video-call-container");
        if (container) container.innerHTML = '';
        const scripts = document.querySelectorAll('script[src="https://meet.jit.si/external_api.js"]');
        scripts.forEach(script => script.remove());
    }
}

// Prescription Functions
