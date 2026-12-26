function displayAppointments(appointments) {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));

    const todaysAppointments = appointments.filter(a => {
        const appointmentDate = new Date(a.date);
        return appointmentDate >= todayStart && appointmentDate <= todayEnd;
    });

    const upcomingAppointments = appointments.filter(a => new Date(a.date) > now);
    const pastAppointments = appointments.filter(a => new Date(a.date) <= now);

    // Update counts
    document.getElementById('todays-appointments-count').textContent = todaysAppointments.length;

    // Display today's appointments in dashboard
    const dashboardTable = document.getElementById('upcoming-appointments');
    dashboardTable.innerHTML = '';

    todaysAppointments.forEach(appointment => {
        const patientName = appointment.patient?.name || appointment.patientName || 'Unknown';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(appointment.date).toLocaleTimeString()}</td>
            <td>${patientName}</td>
            <td>${appointment.symptoms || 'Not specified'}</td>
            <td>${appointment.type || 'Regular'}</td>
            <td>
                ${createVideoCallButton(appointment.id, appointment.date, 'Start Call')}
                <button class="btn btn-sm btn-info" onclick="showPrescriptionModal('${appointment.id}', '${patientName}')">Prescribe</button>
            </td>
        `;
        dashboardTable.appendChild(row);
    });

    // Display upcoming appointments in appointments section
    const upcomingTable = document.getElementById('upcoming-appointments-list');
    upcomingTable.innerHTML = '';

    upcomingAppointments.forEach(appointment => {
        const patientName = appointment.patient?.name || appointment.patientName || 'Unknown';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(appointment.date).toLocaleString()}</td>
            <td>${patientName}</td>
            <td>${appointment.symptoms || 'Not specified'}</td>
            <td>${appointment.type || 'Regular'}</td>
            <td><span class="badge bg-success">Confirmed</span></td>
            <td>
                ${createVideoCallButton(appointment.id, appointment.date, 'Start Call')}
                <button class="btn btn-sm btn-info" onclick="showPrescriptionModal('${appointment.id}', '${patientName}')">Prescribe</button>
            </td>
        `;
        upcomingTable.appendChild(row);
    });
    if (upcomingAppointments.length === 0) {
        upcomingTable.innerHTML = '<tr><td colspan="6" class="text-center">No upcoming appointments on this page.</td></tr>';
    }

    // Display past appointments in appointments section
    const pastTable = document.getElementById('past-appointments-list');
    pastTable.innerHTML = '';

    pastAppointments.forEach(appointment => {
        const patientName = appointment.patient?.name || appointment.patientName || 'Unknown';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(appointment.date).toLocaleString()}</td>
            <td>${patientName}</td>
            <td>${appointment.symptoms || 'Not specified'}</td>
            <td>${appointment.type || 'Regular'}</td>
            <td><span class="badge bg-secondary">Completed</span></td>
            <td>
                <button class="btn btn-sm btn-info" onclick="showPrescriptionModal('${appointment.id}', '${patientName}')">Prescribe</button>
            </td>
        `;
        pastTable.appendChild(row);
    });
    if (pastAppointments.length === 0) {
        pastTable.innerHTML = '<tr><td colspan="6" class="text-center">No past appointments on this page.</td></tr>';
    }

    // Populate appointment dropdown in prescription form
    const appointmentSelect = document.getElementById('prescription-appointment');
    const existingAppointmentIds = new Set(
        Array.from(appointmentSelect.options, option => option.value)
    );
    appointments.forEach(appointment => {
        if (existingAppointmentIds.has(String(appointment.id))) {
            return;
        }
        const patientName = appointment.patient?.name || appointment.patientName || 'Unknown';
        const option = document.createElement('option');
        option.value = appointment.id;
        option.textContent = `${patientName} - ${new Date(appointment.date).toLocaleString()}`;
        appointmentSelect.appendChild(option);
        existingAppointmentIds.add(String(appointment.id));
    });
}
