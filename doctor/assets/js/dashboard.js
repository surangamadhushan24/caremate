// Global variables
let currentUser = null;
const appointmentsPageSize = 10;
let appointmentsPageRequestId = 0;
// DOM Ready
document.addEventListener('DOMContentLoaded', function () {
    // Check authentication
    checkAuthStatus();

    // Load dashboard data
    loadDashboardData();

    // Event listeners
    document.getElementById('logout-btn').addEventListener('click', function (e) {
        e.preventDefault();
        logout();
    });

    document.getElementById('change-password-btn').addEventListener('click', function () {
        const changePasswordModal = new bootstrap.Modal(document.getElementById('changePasswordModal'));
        changePasswordModal.show();
    });

    // Form submissions
    document.getElementById('profile-form').addEventListener('submit', function (e) {
        e.preventDefault();
        updateProfile();
    });

    document.getElementById('new-prescription-form').addEventListener('submit', function (e) {
        e.preventDefault();
        createPrescription();
    });

    document.getElementById('prescription-form').addEventListener('submit', function (e) {
        e.preventDefault();
        createPrescriptionFromModal();
    });

    document.getElementById('availability-form').addEventListener('submit', function (e) {
        e.preventDefault();
        updateAvailability();
    });

    document.getElementById('change-password-form').addEventListener('submit', function (e) {
        e.preventDefault();
        changePassword();
    });

    // Toggle weekend availability inputs
    document.getElementById('saturday-check').addEventListener('change', function () {
        document.getElementById('saturday-start').disabled = !this.checked;
        document.getElementById('saturday-end').disabled = !this.checked;
    });

    document.getElementById('sunday-check').addEventListener('change', function () {
        document.getElementById('sunday-start').disabled = !this.checked;
        document.getElementById('sunday-end').disabled = !this.checked;
    });

    // Handle video call modal close
    document.getElementById('videoCallModal').addEventListener('hidden.bs.modal', function () {
        endVideoCall();
    });
});

// API Functions

function getApiResponseData(responseData) {
    return responseData &&
        typeof responseData === 'object' &&
        'data' in responseData
        ? responseData.data
        : responseData;
}

function getApiResponseList(responseData, resourceName) {

    const data = getApiResponseData(responseData);

    if (!Array.isArray(data)) {
        throw new TypeError(
            `Expected ${resourceName} data to be an array`
        );
    }

    return data;
}


async function loadDashboardData() {
    try {
        const [appointmentsRes, patientsRes, prescriptionsRes, profileRes] = await Promise.all([
            fetch(`http://localhost:8080/appointments/doctor?page=0&size=${appointmentsPageSize}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            }),
            fetch('http://localhost:8080/patients', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            }),
            fetch('http://localhost:8080/prescriptions/doctor', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            }),
            fetch('http://localhost:8080/doctors/me', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            })
        ]);

        if (appointmentsRes.ok) {
            const paginatedAppointments = readPaginatedResponse(await appointmentsRes.json(), 'appointment');
            displayAppointments(paginatedAppointments.items);
            renderPaginationControls(
                document.getElementById('appointments-pagination'),
                0,
                paginatedAppointments.totalPages,
                loadAppointmentsPage
            );
        } else {
            console.error('Failed to load appointments:', await appointmentsRes.text());
        }

        if (patientsRes.ok) {
            const patients = getApiResponseList(await patientsRes.json(), 'patient');
            displayPatients(patients);
        } else {
            console.error('Failed to load patients:', await patientsRes.text());
        }

        if (prescriptionsRes.ok) {
            const prescriptions = getApiResponseList(await prescriptionsRes.json(), 'prescription');
            displayPrescriptions(prescriptions);
        } else {
            console.error('Failed to load prescriptions:', await prescriptionsRes.text());
        }

        if (profileRes.ok) {
            const profile = getApiResponseData(await profileRes.json());
            if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
                throw new TypeError('Expected doctor profile data to be an object');
            }
            displayProfile(profile);
        } else {
            console.error('Failed to load profile:', await profileRes.text());
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        alert('Failed to load dashboard data. Please try again.');
    }
}

async function loadAppointmentsPage(page) {
    const requestId = ++appointmentsPageRequestId;
    try {
        const response = await fetch(
            `http://localhost:8080/appointments/doctor?page=${page}&size=${appointmentsPageSize}`,
            { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }
        );
        if (!response.ok) {
            throw new Error(`Failed to load appointments: ${response.status}`);
        }

        const paginatedAppointments = readPaginatedResponse(await response.json(), 'appointment');
        if (requestId !== appointmentsPageRequestId) return;

        displayAppointments(paginatedAppointments.items);
        renderPaginationControls(
            document.getElementById('appointments-pagination'),
            page,
            paginatedAppointments.totalPages,
            loadAppointmentsPage
        );
    } catch (error) {
        if (requestId !== appointmentsPageRequestId) return;
        console.error('Error loading appointments page:', error);
        document.getElementById('upcoming-appointments-list').innerHTML =
            '<tr><td colspan="6" class="text-center">Error loading appointments.</td></tr>';
        document.getElementById('past-appointments-list').innerHTML =
            '<tr><td colspan="6" class="text-center">Error loading appointments.</td></tr>';
    }
}
