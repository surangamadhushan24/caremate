async function checkAuthStatus() {
  const logoutButton = document.getElementById('logout-btn');
  logoutButton.hidden = true;

  const token = localStorage.getItem('token');
  if (!token) {
    alert('Please log in to access the dashboard.');
    window.location.href = '/index.html';
    return;
  }

  try {
    const response = await fetch('http://localhost:8080/auth/me', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.ok) {
      const result = await response.json();

      const user = result.data;

      if (!user || !user.role) {
        throw new Error('Invalid user data received');
      }

      if (user.role.toUpperCase() !== 'PATIENT') {
        window.location.href = `/${user.role.toLowerCase()}/dashboard.html`;
        return;
      }

      currentUser = user;
      logoutButton.hidden = false;
      document.body.hidden = false;
      updateUIForLoggedInUser(user);
    } else {
      alert('Authentication failed. Please log in again.');
      localStorage.removeItem('token');
      window.location.href = '/index.html';
    }
  } catch (error) {
    console.error('Error checking auth status:', error);
    alert('Error verifying authentication. Please log in again.');
    localStorage.removeItem('token');
    window.location.href = '/index.html';
  }
}

function logout() {
  document.getElementById('logout-btn').hidden = true;
  localStorage.removeItem('token');
  window.location.href = '../index.html';
}

function updateUIForLoggedInUser(user) {
  document.getElementById('patient-name').textContent = user.name || 'Patient';
}